import { readLimits, resolveLimits, cappedLimits, tierBudget } from "./model-limits.js";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { modelPrice, completeModelList, redactModelRecord } from "./metadata.js";
import { detectEndpoint } from "../shared/endpoints.js";
export { detectEndpoint } from "../shared/endpoints.js";
import { CancelledError, SafeError, containsSecret } from "./secure.js";
const MODELS_DEV_URL = "https://models.dev/api.json";
const CACHE_TTL = 6 * 60 * 60 * 1000;
const ENDPOINT_TIMEOUT = 20_000;
const CATALOG_TIMEOUT = 15_000;
const MAX_REDIRECTS = 3;
const MAX_BODY = 8 * 1024 * 1024;
const REASONING_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
function isTransientHttpStatus(status) {
    return status === 408 || status === 429 || status === 502 || status === 503 || status === 504;
}
function sleepWithSignal(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new CancelledError());
            return;
        }
        const onAbort = () => {
            clearTimeout(timer);
            reject(new CancelledError());
        };
        const timer = setTimeout(() => {
            signal?.removeEventListener("abort", onAbort);
            resolve();
        }, ms);
        signal?.addEventListener("abort", onAbort, { once: true });
    });
}
const STATUS_TEXT = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    405: "Method Not Allowed",
    408: "Request Timeout",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
    504: "Gateway Timeout",
};
function cacheRoot() {
    return process.env.XDG_CACHE_HOME || path.join(os.homedir() || os.tmpdir(), ".cache");
}
function cacheFile() {
    return path.join(cacheRoot(), "opencode-model-studio", "models-dev.json");
}
function legacyCacheFile() {
    return path.join(cacheRoot(), "opencode-dynamic-providers-v2", "models-dev.json");
}
let lookup = null;
let registryLinks;
// Registry links belong to the exact provider and full route ID, unlike the shared pricing lookup.
export function cachedRegistryLinks() {
    const file = cacheFile();
    let stat;
    try {
        stat = fs.statSync(file, { throwIfNoEntry: false });
    }
    catch {
        return;
    }
    if (!stat?.isFile())
        return;
    if (registryLinks?.file === file && registryLinks.mtime === stat.mtimeMs)
        return registryLinks.links;
    const data = readCacheFile(file)?.data;
    if (!data)
        return;
    const links = new Map();
    for (const provider of ["kilo", "openrouter", "requesty", "google", "nvidia", "zai"]) {
        for (const [id, model] of Object.entries(data[provider]?.models ?? {})) {
            const linked = model?.canonical_model_id;
            if (model?.id === id && typeof linked === "string" && linked !== id && linked.trim() && linked.length <= 256) {
                links.set(`${provider}/${id}`, linked);
            }
        }
    }
    registryLinks = { file, mtime: stat.mtimeMs, links };
    return links;
}
export function clearModelsDevCache() {
    lookup = null;
    registryLinks = undefined;
    diskIndex = undefined;
    for (const file of [cacheFile(), legacyCacheFile()]) {
        try {
            fs.rmSync(file, { force: true });
        }
        catch {
            // ignore
        }
    }
}
export function normalizeModelId(id) {
    let normalized = id.toLowerCase();
    if (normalized.startsWith("models/"))
        normalized = normalized.slice(7);
    const slash = normalized.lastIndexOf("/");
    if (slash !== -1)
        normalized = normalized.slice(slash + 1);
    return normalized.replaceAll(":", "-");
}
export function sanitizeModelId(id) {
    return id.trim().replaceAll(/[^a-zA-Z0-9/_\-:.]/g, "_");
}
function readCacheFile(file) {
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    }
    catch {
        return null;
    }
}
function writeCache(data) {
    try {
        const file = cacheFile();
        fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
        fs.writeFileSync(file, JSON.stringify({ timestamp: Date.now(), data }), { mode: 0o600 });
    }
    catch {
        // ignore
    }
}
async function loadCatalog(signal) {
    const entry = readCacheFile(cacheFile()) ?? readCacheFile(legacyCacheFile());
    if (entry && Date.now() - entry.timestamp <= CACHE_TTL)
        return entry.data;
    try {
        const timeout = AbortSignal.timeout(CATALOG_TIMEOUT);
        const res = await fetch(MODELS_DEV_URL, {
            headers: { "User-Agent": "opencode-local-model-info" },
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        if (res.ok) {
            const data = (await res.json());
            writeCache(data);
            return data;
        }
    }
    catch {
        // fall back to stale cache
    }
    return entry?.data ?? {};
}
function indexCatalog(catalog) {
    const map = new Map();
    // A generic match is useful only if unique, never whichever host came first.
    const add = (key, model) => map.set(key, map.has(key) ? null : model);
    for (const [providerID, provider] of Object.entries(catalog)) {
        const api = provider?.api;
        for (const [route, model] of Object.entries(provider?.models ?? {})) {
            if (!model || typeof model !== "object")
                continue;
            const id = model.id ?? route;
            if (typeof id !== "string")
                continue;
            for (const key of new Set([id, route])) {
                add(JSON.stringify(["provider", providerID, key]), model);
                if (typeof api === "string")
                    add(JSON.stringify(["api", api.replace(/\/+$/, ""), key]), model);
            }
            add(JSON.stringify(["exact", id]), model);
            add(JSON.stringify(["generic", normalizeModelId(id)]), model);
        }
    }
    return map;
}
let diskIndex;
// Transforms are synchronous. Reuse the disk registry even when a provider has explicit models.
export function cachedModelRegistry() {
    for (const file of [cacheFile(), legacyCacheFile()]) {
        let stat;
        try {
            stat = fs.statSync(file, { throwIfNoEntry: false });
        }
        catch {
            continue;
        }
        if (!stat?.isFile())
            continue;
        if (diskIndex?.file === file && diskIndex.mtime === stat.mtimeMs)
            return diskIndex.table;
        const data = readCacheFile(file)?.data;
        if (!data)
            continue;
        const table = indexCatalog(data);
        diskIndex = { file, mtime: stat.mtimeMs, table };
        return table;
    }
}
let lookupUntil = 0;
export function getLookup(signal) {
    if (Date.now() >= lookupUntil)
        lookup = null;
    if (!lookup) {
        const pending = loadCatalog(signal).then((catalog) => {
            return indexCatalog(catalog);
        });
        lookupUntil = Date.now() + CACHE_TTL;
        lookup = pending;
        pending.then((map) => {
            // Never pin an empty lookup map forever after a transient offline/network failure.
            if (map.size === 0 && lookup === pending)
                lookup = null;
        }, () => {
            if (lookup === pending)
                lookup = null;
        });
    }
    return lookup;
}
export function modelsURL(baseURL) {
    const url = new URL(baseURL);
    const target = new URL(url.href);
    target.username = "";
    target.password = "";
    target.hash = "";
    const clean = url.pathname.replace(/\/+$/, "");
    target.pathname = clean.endsWith("/models") ? clean : `${clean}/models`;
    if (target.origin !== url.origin)
        throw new SafeError("models URL does not match the base URL origin", "invalid");
    return target;
}
function networkMessage(error) {
    const err = error;
    const code = typeof err?.cause?.code === "string" ? err.cause.code : typeof err?.code === "string" ? err.code : "";
    if (code === "ECONNREFUSED")
        return "connection refused";
    if (code === "ENOTFOUND" || code === "EAI_AGAIN")
        return "host not found";
    if (code === "ECONNRESET" || code === "UND_ERR_SOCKET")
        return "connection reset";
    if (code.startsWith("ERR_TLS") || code.includes("CERT"))
        return "TLS error";
    return "network error";
}
/**
 * Single-fetch `<baseURL>/models`. Same-origin redirects up to 3 hops; cross-origin
 * redirects are rejected without forwarding credentials. Captures both model
 * inventory and rate-limit/quota metadata in one HTTP request.
 */
export async function fetchEndpointModelsAndMeta(baseURL, options = {}) {
    const maxAttempts = 3;
    let lastError;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await fetchEndpointModelsAndMetaOnce(baseURL, options);
        }
        catch (error) {
            if (error instanceof CancelledError || options.signal?.aborted)
                throw error;
            lastError = error;
            const retryable = error instanceof SafeError &&
                (error.code === "timeout" ||
                    error.code === "network" ||
                    (error.code === "http" && /\b(?:408|429|502|503|504)\b/.test(error.message)));
            if (!retryable || attempt + 1 >= maxAttempts)
                throw error;
            await sleepWithSignal(800 * (attempt + 1), options.signal);
        }
    }
    throw lastError;
}
async function fetchEndpointModelsAndMetaOnce(baseURL, options = {}) {
    const startedAt = Date.now();
    const start = modelsURL(baseURL);
    const timeout = AbortSignal.timeout(ENDPOINT_TIMEOUT);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
    const headers = { Accept: "application/json", ...(options.headers ?? {}) };
    if (options.apiKey)
        headers.Authorization = `Bearer ${options.apiKey}`;
    let target = start;
    let res;
    for (let hop = 0;; hop++) {
        if (options.signal?.aborted)
            throw new CancelledError();
        try {
            res = await fetch(target, { headers, signal, redirect: "manual" });
        }
        catch (error) {
            if (options.signal?.aborted)
                throw new CancelledError();
            if (timeout.aborted)
                throw new SafeError("request timed out", "timeout");
            throw new SafeError(networkMessage(error), "network");
        }
        if (res.status < 300 || res.status >= 400 || res.status === 304)
            break;
        await res.body?.cancel().catch(() => undefined);
        const location = res.headers.get("location");
        if (!location)
            throw new SafeError(`HTTP ${res.status} redirect without a location`, "redirect");
        let next;
        try {
            next = new URL(location, target);
        }
        catch {
            throw new SafeError(`HTTP ${res.status} redirect to an invalid location`, "redirect");
        }
        if (next.origin !== start.origin) {
            throw new SafeError(`HTTP ${res.status} redirect to a different origin was not followed (credentials are only sent to ${start.origin}).`, "redirect");
        }
        if (hop + 1 >= MAX_REDIRECTS)
            throw new SafeError("too many redirects", "redirect");
        target = next;
    }
    if (!res.ok) {
        await res.body?.cancel().catch(() => undefined);
        const phrase = STATUS_TEXT[res.status];
        throw new SafeError(`HTTP ${res.status}${phrase ? ` ${phrase}` : ""}`, "http");
    }
    let raw;
    try {
        const reader = res.body?.getReader();
        if (!reader)
            throw new SafeError("empty response from /models", "format");
        const chunks = [];
        let size = 0;
        try {
            for (;;) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                size += value.byteLength;
                if (size > MAX_BODY)
                    throw new SafeError("response too large", "format");
                chunks.push(Buffer.from(value));
            }
        }
        catch (error) {
            await reader.cancel().catch(() => { });
            throw error;
        }
        raw = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
    catch (error) {
        if (error instanceof SafeError)
            throw error;
        if (options.signal?.aborted)
            throw new CancelledError();
        if (timeout.aborted)
            throw new SafeError("request timed out", "timeout");
        throw new SafeError("endpoint did not return valid JSON", "format");
    }
    const data = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(raw?.models)
                ? raw.models
                : null;
    if (!data)
        throw new SafeError("unexpected response format from /models", "format");
    const extra = !Array.isArray(raw)
        ? Object.fromEntries(Object.entries(raw).filter(([key]) => !["data", "models"].includes(key)))
        : {};
    const respHeaders = Object.fromEntries([...res.headers].filter(([key]) => /^(?:x-)?(?:rate-?limit|quota)|^retry-after$/i.test(key)));
    const items = data
        .slice(0, 15_000)
        .filter((item) => Boolean(item && typeof item.id === "string"));
    return { items, complete: completeModelList(raw, data, res, target), headers: respHeaders, extra, latencyMs: Date.now() - startedAt };
}
function remoteCapabilities(item) {
    let toolCall = false;
    let reasoning = false;
    let temperature = false;
    const caps = item.capabilities;
    if (caps && typeof caps === "object") {
        if (caps.function_calling || caps.tool_choice || caps.tools)
            toolCall = true;
        if (caps.reasoning)
            reasoning = true;
        if (caps.temperature)
            temperature = true;
    }
    if (Array.isArray(item.supported_parameters)) {
        if (item.supported_parameters.includes("tools") || item.supported_parameters.includes("tool_choice"))
            toolCall = true;
        if (item.supported_parameters.includes("reasoning"))
            reasoning = true;
        if (item.supported_parameters.includes("temperature"))
            temperature = true;
    }
    if (item.tool_call === true)
        toolCall = true;
    if (item.reasoning === true)
        reasoning = true;
    return { toolCall, reasoning, temperature };
}
const STATUSES = new Set(["alpha", "beta", "deprecated", "active"]);
function finiteNonNegative(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}
function normalizeModalities(value, fallback) {
    if (!Array.isArray(value))
        return [...fallback];
    const result = [...new Set(value.filter((item) => typeof item === "string" && item.length > 0))];
    return result.length > 0 ? result : [...fallback];
}
// Exact publisher entries are useful for popular bare IDs found on many relays.
// Never choose an arbitrary reseller, nor charge the paid base price for a free variant.
const publishers = ["openai", "anthropic", "google", "xai", "deepseek", "mistral", "zai", "moonshotai", "minimax", "alibaba", "cohere"];
function registryModel(table, providerID, baseURL, route) {
    if (!table)
        return;
    const byProvider = (provider, id) => table.get(JSON.stringify(["provider", provider, id]));
    const local = table.get(JSON.stringify(["api", baseURL.replace(/\/+$/, ""), route])) ?? byProvider(providerID, route);
    if (local)
        return local;
    const slash = route.indexOf("/");
    if (slash > 0) {
        const qualified = byProvider(route.slice(0, slash), route.slice(slash + 1));
        if (qualified)
            return qualified;
    }
    else {
        const matches = publishers.map(provider => byProvider(provider, route)).filter(Boolean);
        if (matches.length === 1)
            return matches[0];
    }
    return table.get(JSON.stringify(["exact", route])) ?? table.get(JSON.stringify(["generic", normalizeModelId(route)])) ?? undefined;
}
export function resolveMetadata(table, providerID, baseURL, item) {
    const find = (route) => registryModel(table, providerID, baseURL, route);
    const meta = find(item.id);
    const canonicalID = item.canonical_model_id ?? meta?.canonical_model_id;
    const canonical = typeof canonicalID === "string" ? find(canonicalID) : undefined;
    const free = item.id.endsWith(":free");
    const baseID = free ? item.id.slice(0, -5) : providerID === "literouter" ? item.id.replace(/(?::metered)?:(?:32k-context|64k-context|128k-context|256k-context|full-context|payg|metered)$/, "") : item.id;
    const base = baseID === item.id ? undefined : find(baseID);
    const limits = { ...readLimits(base), ...readLimits(canonical), ...readLimits(meta), ...readLimits(item) };
    const price = modelPrice({}, item);
    const reported = price.currency === "USD" && price.input !== null && price.output !== null;
    const cost = [];
    const fallback = meta?.cost ?? (free ? undefined : canonical?.cost);
    if (reported) {
        cost.push({ input: price.input, output: price.output, cache: {
                read: finiteNonNegative(item.pricing?.cache_read_usd_per_1m) ?? 0,
                write: finiteNonNegative(item.pricing?.cache_write_usd_per_1m) ?? 0,
            } });
    }
    else if (price.source === "Not reported" && fallback) {
        const input = finiteNonNegative(fallback.input), output = finiteNonNegative(fallback.output);
        if (input !== undefined && output !== undefined)
            cost.push({ input, output, cache: {
                    read: finiteNonNegative(fallback.cache_read) ?? 0, write: finiteNonNegative(fallback.cache_write) ?? 0,
                } });
    }
    return { meta, limits, cost, reported };
}
export async function discoverAndEnrich(baseURL, options = {}) {
    const { items, complete, headers, extra, latencyMs } = await fetchEndpointModelsAndMeta(baseURL, options);
    if (options.signal?.aborted)
        throw new CancelledError();
    const table = await getLookup(options.signal);
    if (options.signal?.aborted)
        throw new CancelledError();
    const secrets = [options.apiKey, ...(options.secrets ?? [])].filter((value) => typeof value === "string" && value.length >= 4);
    const nativeModels = [];
    const rawById = new Map();
    const seen = new Set();
    for (const item of items) {
        const id = sanitizeModelId(item.id);
        if (!id || id.includes("#") || id.trim() !== id)
            continue;
        if (seen.has(id))
            continue;
        if (secrets.length > 0 && (containsSecret(item.id, secrets) || containsSecret(id, secrets)))
            continue;
        seen.add(id);
        // rawById is persisted as-is downstream, so bound each record at intake by
        // redacting secrets and truncating long fields; records stay objects with ids.
        const stored = redactModelRecord(item, secrets);
        rawById.set(id, stored);
        if (item.id !== id)
            rawById.set(item.id, stored);
        const { meta, limits, cost } = resolveMetadata(table, options.providerID, baseURL, item);
        const caps = remoteCapabilities(item);
        const remoteName = typeof item.name === "string" && item.name !== item.id && !containsSecret(item.name, secrets)
            ? item.name
            : undefined;
        const limit = cappedLimits(tierBudget(item.id, options.providerID, baseURL), limits);
        const released = meta?.release_date ? Date.parse(meta.release_date) : Number.NaN;
        const rawStatus = meta?.status;
        const status = typeof rawStatus === "string" && STATUSES.has(rawStatus) ? rawStatus : "active";
        const endpoint = detectEndpoint(item);
        nativeModels.push({
            id,
            // Keep local refs stable for saved selections, but route with the provider's exact ID.
            ...(item.id !== id && /^[\p{L}\p{N}/_:.@~\[\]-]{1,1024}$/u.test(item.id) ? { upstreamID: item.id } : {}),
            ...(endpoint ? { endpoint } : {}),
            name: options.displayStyle === "name" ? remoteName ?? meta?.name ?? id : id,
            ...(typeof meta?.family === "string" && meta.family.length > 0 ? { family: meta.family } : {}),
            capabilities: {
                tools: caps.toolCall || meta?.tool_call === true,
                input: normalizeModalities(meta?.modalities?.input, ["text"]),
                output: normalizeModalities(meta?.modalities?.output, ["text"]),
            },
            limit,
            cost,
            released: Number.isFinite(released) ? released : 0,
            status,
        });
    }
    return { nativeModels, complete: complete && nativeModels.length === items.length, rawById, headers, extra, latencyMs, fetchedAt: Date.now() };
}
export function applyNativeModel(draft, model) {
    draft.modelID = model.upstreamID ?? model.id;
    const { output } = model.capabilities;
    if (!output.includes("text")) {
        const media = output.find(type => type === "image" || type === "video" || type === "audio");
        if (media)
            draft.type = media === "audio" ? "speech" : media;
    }
    draft.name = model.name;
    if (model.family === undefined)
        delete draft.family;
    else
        draft.family = model.family;
    draft.capabilities = {
        tools: model.capabilities.tools,
        input: [...model.capabilities.input],
        output: [...model.capabilities.output],
    };
    draft.limit = resolveLimits(readLimits({ limit: draft.limit }), model.limit);
    if (!Array.isArray(draft.cost) || !draft.cost.length)
        draft.cost = model.cost.map((cost) => ({
            input: cost.input,
            output: cost.output,
            cache: { read: cost.cache.read, write: cost.cache.write },
        }));
    draft.time = { released: model.released };
    draft.status = model.status;
    draft.enabled = true;
}
export function applyUniversalVariants(draft, providerPackage) {
    const existing = draft.variants ?? [];
    const openrouter = (draft.package ?? providerPackage) === "@opencode/ai/providers/openrouter";
    draft.variants = REASONING_EFFORTS.map((id) => existing.find((variant) => variant.id === id) ?? {
        id,
        settings: openrouter ? { reasoning: { effort: id } } : { reasoningEffort: id },
    }).concat(existing.filter((variant) => !REASONING_EFFORTS.includes(variant.id)));
}
