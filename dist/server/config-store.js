import * as fs from "node:fs/promises";
import { existsSync, readFileSync, readlinkSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomBytes } from "node:crypto";
import { applyEdits, modify, parse, printParseErrorCode } from "./jsonc.js";
import { SafeError } from "./secure.js";
export const CONFIG_NAMES = ["opencode.jsonc", "opencode.json"];
const DEFAULT_CONFIG_NAME = "opencode.jsonc";
const FORMAT = { formattingOptions: { tabSize: 2, insertSpaces: true, eol: "\n" } };
const MAX_ATTEMPTS = 5;
const LOCK_TIMEOUT = 10_000;
export class ConfigError extends SafeError {
    constructor(message, code) {
        super(message, code);
        this.name = "ConfigError";
    }
}
export function globalConfigDir() {
    return process.env.XDG_CONFIG_HOME
        ? path.join(process.env.XDG_CONFIG_HOME, "opencode")
        : path.join(os.homedir(), ".config", "opencode");
}
function directoryForTarget(target) {
    if (target.scope === "global")
        return globalConfigDir();
    if (!path.isAbsolute(target.directory)) {
        throw new ConfigError("Location directory must be absolute", "invalid");
    }
    return target.directory;
}
const locks = new Map();
async function withLock(key, run) {
    const previous = locks.get(key) ?? Promise.resolve();
    const next = previous.then(run, run);
    const settled = next.then(() => undefined, () => undefined);
    locks.set(key, settled);
    try {
        return await next;
    }
    finally {
        if (locks.get(key) === settled)
            locks.delete(key);
    }
}
function lockPath(file) {
    return path.join(path.dirname(file), `.${path.basename(file)}.lock`);
}
function throwIfAborted(signal) {
    if (signal?.aborted)
        throw new ConfigError("Cancelled before the config was written", "cancelled");
}
function readOptional(read) {
    try {
        return read().trim() || undefined;
    }
    catch {
        return undefined;
    }
}
const BOOT_ID = readOptional(() => readFileSync("/proc/sys/kernel/random/boot_id", "utf8"));
const PID_NS = readOptional(() => readlinkSync("/proc/self/ns/pid"));
function processStart(pid) {
    try {
        const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
        return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19];
    }
    catch {
        return undefined;
    }
}
function ownerIsDead(owner) {
    if (typeof owner.pid !== "number" || typeof owner.token !== "string")
        return false;
    if (owner.host !== os.hostname())
        return false;
    if (typeof owner.boot === "string" && BOOT_ID !== undefined && owner.boot !== BOOT_ID)
        return true;
    if (owner.pidns !== PID_NS)
        return false;
    try {
        process.kill(owner.pid, 0);
    }
    catch (error) {
        return error.code === "ESRCH";
    }
    const start = processStart(owner.pid);
    return typeof owner.start === "string" && start !== undefined && start !== owner.start;
}
async function createLock(lock, content) {
    const staged = `${lock}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
    await fs.mkdir(path.dirname(lock), { recursive: true });
    await fs.writeFile(staged, content, { mode: 0o600, flag: "wx" });
    try {
        await fs.link(staged, lock);
        return true;
    }
    catch (error) {
        const code = error.code;
        if (code === "EEXIST")
            return false;
        if (code !== "EPERM" && code !== "ENOTSUP" && code !== "ENOSYS" && code !== "EOPNOTSUPP")
            throw error;
        try {
            await fs.writeFile(lock, content, { mode: 0o600, flag: "wx" });
            return true;
        }
        catch (inner) {
            if (inner.code === "EEXIST")
                return false;
            throw inner;
        }
    }
    finally {
        await fs.unlink(staged).catch(() => undefined);
    }
}
async function breakDeadLock(lock, observed) {
    const marker = `${lock}.break`;
    try {
        await (await fs.open(marker, "wx", 0o600)).close();
    }
    catch (error) {
        if (error.code === "EEXIST")
            return false;
        throw error;
    }
    try {
        if ((await fs.readFile(lock, "utf8").catch(() => undefined)) === observed) {
            await fs.unlink(lock).catch(() => undefined);
        }
    }
    finally {
        await fs.unlink(marker).catch(() => undefined);
    }
    return true;
}
async function withFileLock(file, signal, timeout, run) {
    const lock = lockPath(file);
    const token = `${process.pid}:${randomBytes(8).toString("hex")}`;
    const start = processStart(process.pid);
    const content = JSON.stringify({
        pid: process.pid,
        host: os.hostname(),
        ...(BOOT_ID ? { boot: BOOT_ID } : {}),
        ...(PID_NS ? { pidns: PID_NS } : {}),
        ...(start ? { start } : {}),
        token,
        time: Date.now(),
    });
    const deadline = Date.now() + timeout;
    for (;;) {
        throwIfAborted(signal);
        if (await createLock(lock, content))
            break;
        const observed = await fs.readFile(lock, "utf8").catch(() => undefined);
        let owner;
        try {
            owner = observed === undefined ? undefined : JSON.parse(observed);
        }
        catch {
            owner = undefined;
        }
        const dead = observed !== undefined && owner !== undefined && ownerIsDead(owner);
        if (dead && (await breakDeadLock(lock, observed)))
            continue;
        if (Date.now() > deadline) {
            throw new ConfigError(dead
                ? `Config ${file} is locked by a writer that is no longer running (${lock}); try again.`
                : `Config ${file} is locked by another writer (${lock}); try again.`, "busy");
        }
        await new Promise((resolve) => setTimeout(resolve, 20 + Math.floor(Math.random() * 30)));
    }
    const ours = (current) => {
        try {
            return current !== undefined && JSON.parse(current).token === token;
        }
        catch {
            return false;
        }
    };
    const verify = async () => {
        if (!ours(await fs.readFile(lock, "utf8").catch(() => undefined))) {
            throw new ConfigError(`Lost the lock on ${file} to another writer; nothing was written.`, "busy");
        }
    };
    try {
        return await run({ verify });
    }
    finally {
        if (ours(await fs.readFile(lock, "utf8").catch(() => undefined))) {
            await fs.unlink(lock).catch(() => undefined);
        }
    }
}
async function fileExists(file) {
    try {
        return (await fs.stat(file)).isFile();
    }
    catch {
        return false;
    }
}
export async function resolveConfigPath(target) {
    const dir = directoryForTarget(target);
    for (const name of CONFIG_NAMES) {
        const candidate = path.join(dir, name);
        if (await fileExists(candidate))
            return { path: candidate, exists: true };
    }
    return { path: path.join(dir, DEFAULT_CONFIG_NAME), exists: false };
}
async function canonicalTarget(target, providerID, removing = false) {
    const resolved = await resolveConfigPath(target);
    const dir = directoryForTarget(target);
    try {
        if (resolved.exists) {
            const files = await configFiles(target);
            if (removing && files.some(({ config }) => typeof config.model === "string" && config.model.startsWith(`${providerID}/`))) {
                throw new ConfigError(`Change the default model before removing '${providerID}'.`, "default_model");
            }
            const owner = files.find(({ providers }) => Object.hasOwn(providers, providerID));
            const file = owner?.file ?? resolved.path;
            return { path: file, exists: true, canonical: await fs.realpath(file) };
        }
        await fs.mkdir(dir, { recursive: true });
        return { ...resolved, canonical: path.join(await fs.realpath(dir), path.basename(resolved.path)) };
    }
    catch (error) {
        if (error instanceof ConfigError)
            throw error;
        throw new ConfigError(`Config directory ${dir} is not accessible`, "invalid");
    }
}
export function parseConfig(text, file) {
    const errors = [];
    const value = parse(text, errors, { allowTrailingComma: true, disallowComments: false });
    if (errors.length > 0) {
        const first = errors[0];
        throw new ConfigError(`Refusing to modify malformed config ${file}: ${printParseErrorCode(first.error)} at offset ${first.offset}`, "malformed");
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new ConfigError(`Refusing to modify ${file}: root must be a JSON object`, "malformed");
    }
    return value;
}
async function configFiles(target) {
    const files = [];
    for (const name of CONFIG_NAMES) {
        const file = path.join(directoryForTarget(target), name);
        if (!(await fileExists(file)))
            continue;
        const config = parseConfig(await fs.readFile(file, "utf8"), file);
        const providers = config.providers;
        if (providers !== undefined && (!providers || typeof providers !== "object" || Array.isArray(providers))) {
            throw new ConfigError(`Refusing to modify ${file}: "providers" must be an object`, "malformed");
        }
        files.push({ file, config, providers: (providers ?? {}) });
    }
    return files;
}
export async function readConfigInfo(target) {
    const files = await configFiles(target);
    const model = files.find(({ config }) => typeof config.model === "string")?.config.model;
    return {
        path: files[0]?.file ?? null,
        providers: { ...files[1]?.providers, ...files[0]?.providers },
        defaultModel: typeof model === "string" ? model : null,
    };
}
export async function readProviders(target) {
    return (await readConfigInfo(target)).providers;
}
class Conflict extends Error {
}
async function renameWithRetry(src, dst) {
    for (let i = 0; i < 4; i++) {
        try {
            await fs.rename(src, dst);
            return;
        }
        catch (error) {
            const code = error.code;
            if ((code === "EPERM" || code === "EBUSY") && i < 3) {
                await new Promise((resolve) => setTimeout(resolve, 25 * (i + 1)));
                continue;
            }
            throw error;
        }
    }
}
async function atomicWrite(file, text, expected, signal, beforeReplace, precommit) {
    const stat = await fs.stat(file).catch(() => undefined);
    const mode = stat ? stat.mode & 0o777 : 0o644;
    const temp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`);
    let created = false;
    try {
        const handle = await fs.open(temp, "wx", mode);
        created = true;
        try {
            await handle.writeFile(text, "utf8");
            if (stat)
                await handle.chown(stat.uid, stat.gid).catch(() => undefined);
            await handle.chmod(mode).catch(() => undefined);
            await handle.sync();
        }
        finally {
            await handle.close();
        }
        await beforeReplace?.();
        throwIfAborted(signal);
        await precommit();
        if (expected === undefined) {
            try {
                await fs.link(temp, file);
            }
            catch (error) {
                const code = error.code;
                if (code === "EEXIST")
                    throw new Conflict();
                if (code !== "EPERM" && code !== "ENOTSUP" && code !== "ENOSYS" && code !== "EOPNOTSUPP")
                    throw error;
                if (await fs.lstat(file).then(() => true, () => false))
                    throw new Conflict();
                await renameWithRetry(temp, file);
                created = false;
            }
            return;
        }
        const current = await fs.readFile(file, "utf8").catch(() => undefined);
        if (current !== expected)
            throw new Conflict();
        throwIfAborted(signal);
        // Keep one rolling backup instead of accumulating .bak-pre-* clutter.
        if (existsSync(file)) {
            await fs.copyFile(file, `${file}.bak-studio`).catch(() => undefined);
        }
        await renameWithRetry(temp, file);
        created = false;
    }
    finally {
        if (created)
            await fs.unlink(temp).catch(() => undefined);
    }
}
function editUpsert(text, file, providerID, provider, overwrite, expect) {
    const config = parseConfig(text, file);
    const providers = config.providers;
    if (providers !== undefined && (typeof providers !== "object" || providers === null || Array.isArray(providers))) {
        throw new ConfigError(`Refusing to modify ${file}: "providers" must be an object`, "malformed");
    }
    const existing = providers?.[providerID];
    if (existing !== undefined && !overwrite) {
        throw new ConfigError(`Provider '${providerID}' already exists in ${file}`, "duplicate");
    }
    if (expect && JSON.stringify(existing) !== JSON.stringify(expect.entry)) {
        throw new ConfigError(`Provider '${providerID}' was ${existing === undefined ? "removed from" : expect.entry === undefined ? "created in" : "changed in"} ${file} while it was being checked; nothing was written`, "changed");
    }
    let next = text;
    const apply = (jsonPath, value) => {
        next = applyEdits(next, modify(next, jsonPath, value, FORMAT));
    };
    if (existing === undefined) {
        apply(["providers", providerID], {
            ...(provider.name ? { name: provider.name } : {}),
            package: provider.package,
            settings: { baseURL: provider.baseURL },
        });
    }
    else {
        if (typeof existing !== "object" || existing === null || Array.isArray(existing)) {
            throw new ConfigError(`Refusing to modify ${file}: providers.${providerID} must be an object`, "malformed");
        }
        const current = existing;
        if (provider.name)
            apply(["providers", providerID, "name"], provider.name);
        if (typeof current.package !== "string")
            apply(["providers", providerID, "package"], provider.package);
        const settings = current.settings;
        if (settings !== undefined && (typeof settings !== "object" || settings === null || Array.isArray(settings))) {
            throw new ConfigError(`Refusing to modify ${file}: providers.${providerID}.settings must be an object`, "malformed");
        }
        apply(["providers", providerID, "settings", "baseURL"], provider.baseURL);
    }
    parseConfig(next, file);
    return { text: next.endsWith("\n") ? next : `${next}\n`, replaced: existing !== undefined };
}
function editRemove(text, file, providerID) {
    const root = parseConfig(text, file);
    const providers = root.providers;
    if (!providers || typeof providers !== "object" || Array.isArray(providers) || !(providerID in providers)) {
        throw new ConfigError(`Provider '${providerID}' is not in ${file}.`, "not_found");
    }
    if (typeof root.model === "string" && root.model.startsWith(`${providerID}/`)) {
        throw new ConfigError(`'${providerID}' is the default model provider (${root.model}). Change the default model first, then remove it.`, "default_model");
    }
    let next = applyEdits(text, modify(text, ["providers", providerID], undefined, FORMAT));
    let parsed = parseConfig(next, file);
    if (parsed.providers && typeof parsed.providers === "object" && Object.keys(parsed.providers).length === 0) {
        next = applyEdits(next, modify(next, ["providers"], undefined, FORMAT));
        parsed = parseConfig(next, file);
    }
    let cleanedDiscover = false;
    if (Array.isArray(parsed.plugins)) {
        for (let idx = 0; idx < parsed.plugins.length; idx++) {
            const item = parsed.plugins[idx];
            if (typeof item?.package === "string" &&
                (item.package.includes("local-model-info") || item.package.startsWith("opencode-dynamic-custom-providers-v2")) &&
                item.options?.providers &&
                typeof item.options.providers === "object" &&
                providerID in item.options.providers) {
                next = applyEdits(next, modify(next, ["plugins", idx, "options", "providers", providerID], undefined, FORMAT));
                cleanedDiscover = true;
            }
        }
    }
    parseConfig(next, file);
    return { text: next.endsWith("\n") ? next : `${next}\n`, cleanedDiscover };
}
export async function persistProvider(targetSpec, providerID, provider, options = {}) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        throwIfAborted(options.signal);
        const target = await canonicalTarget(targetSpec, providerID);
        const sameTarget = async () => {
            const again = await canonicalTarget(targetSpec, providerID);
            return again.path === target.path && again.canonical === target.canonical && again.exists === target.exists;
        };
        const outcome = await withLock(target.canonical, () => withFileLock(target.canonical, options.signal, options.lockTimeout ?? LOCK_TIMEOUT, async (held) => {
            if (!(await sameTarget()))
                return undefined;
            const original = target.exists ? await fs.readFile(target.canonical, "utf8") : undefined;
            const next = editUpsert(original ?? "{}\n", target.path, providerID, provider, options.overwrite === true, options.expect);
            const precommit = async () => {
                await held.verify();
                if (!(await sameTarget()))
                    throw new Conflict();
            };
            try {
                await atomicWrite(target.canonical, next.text, original, options.signal, options.beforeReplace, precommit);
            }
            catch (error) {
                if (error instanceof Conflict)
                    return undefined;
                throw error;
            }
            return { path: target.path, created: !target.exists, replaced: next.replaced };
        }));
        if (outcome)
            return outcome;
    }
    throw new ConfigError("Config kept changing while saving; nothing was overwritten. Try again.", "conflict");
}
export async function removeProviderFromConfig(targetSpec, providerID, options = {}) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        throwIfAborted(options.signal);
        const target = await canonicalTarget(targetSpec, providerID, true);
        if (!target.exists) {
            throw new ConfigError(`No config file found at ${target.path}.`, "not_found");
        }
        const sameTarget = async () => {
            const again = await canonicalTarget(targetSpec, providerID, true);
            return again.path === target.path && again.canonical === target.canonical && again.exists === target.exists;
        };
        const outcome = await withLock(target.canonical, () => withFileLock(target.canonical, options.signal, options.lockTimeout ?? LOCK_TIMEOUT, async (held) => {
            if (!(await sameTarget()))
                return undefined;
            const original = await fs.readFile(target.canonical, "utf8");
            const next = editRemove(original, target.path, providerID);
            const precommit = async () => {
                await held.verify();
                if (!(await sameTarget()))
                    throw new Conflict();
            };
            try {
                await atomicWrite(target.canonical, next.text, original, options.signal, undefined, precommit);
            }
            catch (error) {
                if (error instanceof Conflict)
                    return undefined;
                throw error;
            }
            return { path: target.path, cleanedDiscover: next.cleanedDiscover };
        }));
        if (outcome)
            return outcome;
    }
    throw new ConfigError("Config kept changing while removing provider; try again.", "conflict");
}
export function scopeTarget(scope, directory) {
    if (scope === "project" && directory)
        return { scope: "project", directory };
    return { scope: "global" };
}
