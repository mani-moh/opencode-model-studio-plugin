import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";
import { randomUUID } from "node:crypto";
import * as acp from "@agentclientprotocol/sdk/unstable";
import { executable, makeRoute, stopCliTree } from "./cli-provider.js";
const DEFAULT_TIMEOUT = 10 * 60_000;
const MAX_PROMPT_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const EMPTY_USAGE = {
    inputTokens: { total: undefined, noCache: undefined, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: undefined, text: undefined, reasoning: undefined },
};
function tokenUsage(meta) {
    const count = meta?.quota?.token_count;
    if (!count)
        return EMPTY_USAGE;
    const get = (k) => Number.isSafeInteger(count[k]) && count[k] >= 0 ? count[k] : undefined;
    const input = get("inputTokens"), read = get("cachedInputTokens"), write = get("cacheWriteInputTokens");
    const output = get("outputTokens"), reasoning = get("reasoningOutputTokens");
    return {
        inputTokens: { total: input === undefined ? undefined : input + (read ?? 0) + (write ?? 0), noCache: input, cacheRead: read, cacheWrite: write },
        outputTokens: { total: output, text: output === undefined ? undefined : Math.max(0, output - (reasoning ?? 0)), reasoning },
    };
}
function inlineImage(data, mediaType) {
    const normalized = mediaType.toLowerCase();
    if (normalized !== "image/png" && normalized !== "image/jpeg" && normalized !== "image/gif" && normalized !== "image/webp") {
        throw new Error("Codex ACP image attachments must be PNG, JPEG, GIF, or WebP.");
    }
    let buffer;
    if (data instanceof Uint8Array)
        buffer = Buffer.from(data);
    else if (data instanceof URL) {
        if (data.protocol !== "data:")
            throw new Error("Codex ACP image attachments must be supplied inline.");
        const comma = data.href.indexOf(",");
        if (comma < 0)
            throw new Error("Codex ACP image attachment data is invalid.");
        buffer = /;base64/i.test(data.href.slice(0, comma))
            ? Buffer.from(data.href.slice(comma + 1), "base64")
            : Buffer.from(decodeURIComponent(data.href.slice(comma + 1)));
    }
    else {
        buffer = Buffer.from(data, "base64");
    }
    if (!buffer.length || buffer.length > MAX_IMAGE_BYTES)
        throw new Error("Codex ACP image attachment is empty or exceeds 20 MiB.");
    return { data: buffer.toString("base64"), mimeType: normalized };
}
function decodeText(data) {
    if (data instanceof URL) {
        if (data.protocol !== "data:")
            return undefined;
        const comma = data.href.indexOf(",");
        if (comma < 0)
            return undefined;
        return /;base64/i.test(data.href.slice(0, comma))
            ? Buffer.from(data.href.slice(comma + 1), "base64").toString("utf8")
            : decodeURIComponent(data.href.slice(comma + 1));
    }
    return data instanceof Uint8Array ? Buffer.from(data).toString("utf8") : Buffer.from(data, "base64").toString("utf8");
}
function promptBlocks(options) {
    const blocks = [];
    let textBytes = 0;
    const addText = (text) => { textBytes += Buffer.byteLength(text); blocks.push({ type: "text", text }); };
    for (const message of options.prompt) {
        if (message.role === "system") {
            addText(`[system]\n${message.content}`);
            continue;
        }
        addText(`[${message.role}]`);
        for (const part of message.content) {
            if (part.type === "text")
                addText(part.text);
            else if (part.type === "file") {
                if (part.mediaType.toLowerCase().startsWith("image/")) {
                    blocks.push({ type: "image", ...inlineImage(part.data, part.mediaType) });
                }
                else if (/^text\//i.test(part.mediaType) || /json|xml|javascript|typescript/i.test(part.mediaType)) {
                    const text = decodeText(part.data);
                    if (text === undefined)
                        throw new Error("Codex ACP text attachments must be supplied inline.");
                    const label = part.filename ? ` (${part.filename})` : "";
                    addText(`[attached text${label}]\n${text}`);
                }
                else {
                    throw new Error("Codex ACP supports text files and PNG, JPEG, GIF, or WebP attachments.");
                }
            }
            else if (part.type === "tool-call") {
                addText(`[OpenCode tool call ${part.toolName} ${part.toolCallId}]\n${JSON.stringify(part.input)}`);
            }
            else if (part.type === "tool-result") {
                if (part.output.type === "content") {
                    const content = part.output.value.flatMap(item => item.type === "text" ? [item.text] : []);
                    addText(`[OpenCode tool result ${part.toolName} ${part.toolCallId}]\n${content.join("\n")}`);
                }
                else {
                    addText(`[OpenCode tool result ${part.toolName} ${part.toolCallId}]\n${JSON.stringify(part.output)}`);
                }
            }
            else {
                addText(JSON.stringify(part));
            }
        }
    }
    if (textBytes > MAX_PROMPT_BYTES)
        throw new Error("Codex ACP prompt is too large.");
    return { blocks, textBytes };
}
function toolSpecs(options) {
    if (options.toolChoice?.type === "none")
        return [];
    const selected = options.toolChoice?.type === "tool" ? options.toolChoice.toolName : undefined;
    return (options.tools ?? []).flatMap(tool => {
        if (selected && tool.name !== selected)
            return [];
        if (tool.type !== "function")
            return [];
        if (!/^[A-Za-z0-9_.-]{1,128}$/.test(tool.name))
            throw new Error("OpenCode tool name is not supported by Codex ACP.");
        const schema = tool.inputSchema;
        if (!schema || typeof schema !== "object" || Array.isArray(schema))
            throw new Error(`OpenCode tool '${tool.name}' has an invalid input schema.`);
        return [{ name: tool.name, ...(tool.description ? { description: tool.description } : {}), inputSchema: schema }];
    });
}
function privateEnvironment(cwd, codexPath) {
    const common = /^(PATH|HOME|USERPROFILE|APPDATA|LOCALAPPDATA|XDG_CONFIG_HOME|XDG_DATA_HOME|XDG_CACHE_HOME|TMP|TEMP|TMPDIR|SYSTEMROOT|WINDIR|LANG|LC_.*|SSL_CERT_FILE|SSL_CERT_DIR|NODE_EXTRA_CA_CERTS)$/i;
    const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => common.test(name)));
    return {
        ...inherited,
        HOME: cwd,
        USERPROFILE: cwd,
        XDG_CONFIG_HOME: join(cwd, "xdg-config"),
        XDG_DATA_HOME: join(cwd, "xdg-data"),
        XDG_CACHE_HOME: join(cwd, "xdg-cache"),
        CODEX_HOME: join(cwd, "codex-home"),
        CODEX_PATH: codexPath,
        NO_BROWSER: "1",
        INITIAL_AGENT_MODE: "read-only",
    };
}
function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((accept, fail) => { resolve = accept; reject = fail; });
    return { promise, resolve, reject };
}
export function createCodexAcpLanguageModel(modelId, lifetime, upstream, timeoutMs = DEFAULT_TIMEOUT, launchOverride) {
    const languageModel = {
        specificationVersion: "v3",
        provider: "codex-acp",
        modelId,
        supportedUrls: {},
        async doStream(options) {
            if (!/^[a-z0-9][a-z0-9._:/@+-]{0,255}$/i.test(modelId))
                throw new Error("The Codex ACP model ID is invalid.");
            const signal = lifetime && options.abortSignal ? AbortSignal.any([lifetime, options.abortSignal]) : lifetime ?? options.abortSignal;
            if (signal?.aborted)
                throw new DOMException("Codex ACP request aborted.", "AbortError");
            const selected = typeof upstream === "function" ? await upstream() : upstream;
            if (!selected)
                throw new Error("Codex ACP requires the selected Responses provider URL and API key.");
            if (signal?.aborted)
                throw new DOMException("Codex ACP request aborted.", "AbortError");
            const target = makeRoute(selected.baseURL, selected.apiKey, selected.headers);
            const codexPath = executable("codex-acp");
            if (!launchOverride && !codexPath)
                throw new Error("Codex CLI is not installed on the OpenCode host PATH.");
            const prompt = promptBlocks(options);
            const tools = toolSpecs(options);
            if (!prompt.blocks.length)
                throw new Error("Codex ACP prompt is empty.");
            if (options.responseFormat?.type === "json")
                throw new Error("Codex ACP does not support OpenCode structured output.");
            const warnings = [];
            for (const feature of ["maxOutputTokens", "temperature", "topP", "topK", "stopSequences", "frequencyPenalty", "presencePenalty", "seed", "toolChoice"]) {
                if (options[feature] !== undefined)
                    warnings.push({ type: "unsupported", feature });
            }
            let cancel = () => { };
            const stream = new ReadableStream({
                start(controller) {
                    controller.enqueue({ type: "stream-start", warnings });
                    const cwd = mkdtempSync(join(tmpdir(), "studio-codex-acp-"));
                    const finish = (reason, usage = EMPTY_USAGE) => {
                        controller.enqueue({ type: "finish", finishReason: { unified: reason, raw: reason }, usage });
                        controller.close();
                    };
                    let proc;
                    let stopped = false;
                    let settled = false;
                    let timer;
                    const cleanup = () => {
                        if (timer)
                            clearTimeout(timer);
                        signal?.removeEventListener("abort", abort);
                        const remove = () => { try {
                            rmSync(cwd, { recursive: true, force: true, maxRetries: 3 });
                        }
                        catch { /* best effort */ } };
                        if (proc?.pid && proc.exitCode === null && proc.signalCode === null)
                            proc.once("close", remove);
                        else
                            remove();
                    };
                    const stopChild = () => { if (proc)
                        stopCliTree(proc); };
                    const terminate = () => {
                        if (stopped)
                            return;
                        stopped = true;
                        stopChild();
                        cleanup();
                    };
                    const abort = () => {
                        if (settled)
                            return;
                        terminate();
                        controller.error(new DOMException("Codex ACP request aborted.", "AbortError"));
                    };
                    cancel = terminate;
                    const run = async () => {
                        try {
                            for (const directory of ["xdg-config", "xdg-data", "xdg-cache", "codex-home"])
                                mkdirSync(join(cwd, directory), { mode: 0o700 });
                            // OpenCode's standalone executable cannot run a Node script via process.execPath.
                            const command = launchOverride?.command ?? ("bun" in process.versions ? executable("node") : process.execPath);
                            if (!command)
                                throw new Error("Node unavailable");
                            const argv = launchOverride?.args ? [...launchOverride.args] : [fileURLToPath(new URL("./codex-acp.mjs", import.meta.url))];
                            proc = spawn(command, argv, {
                                cwd,
                                env: {
                                    ...privateEnvironment(cwd, codexPath ?? ""),
                                    CODEX_CONFIG: JSON.stringify({ model: modelId, web_search: "disabled",
                                        features: { shell_tool: false, plugins: false, hooks: false, multi_agent: false, multi_agent_v2: false, view_image: false } }),
                                },
                                stdio: ["pipe", "pipe", "pipe"],
                                windowsHide: true,
                                detached: process.platform !== "win32",
                            });
                            const child = proc;
                            child.once("error", () => {
                                if (stopped || settled)
                                    return;
                                terminate();
                                controller.error(new Error("Codex ACP could not start."));
                            });
                            child.stdin.on("error", () => { });
                            child.stderr.resume(); // Never forward adapter diagnostics to the UI or protocol stream.
                            const stream = acp.ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout));
                            const app = acp.client({ name: "model-studio-codex" });
                            const activeTools = tools;
                            const bridgeCalls = new Set();
                            // This permission only allows delivery to the in-memory bridge. The host still
                            // validates arguments and authorizes execution of the returned function call.
                            app.onRequest(acp.methods.client.session.requestPermission, async ({ params }) => {
                                const allow = params.options.find(o => o.kind === "allow_once");
                                if (allow && params._meta?.is_mcp_tool_approval === true && bridgeCalls.delete(params.toolCall.toolCallId)) {
                                    return { outcome: { outcome: "selected", optionId: allow.optionId } };
                                }
                                return { outcome: { outcome: "cancelled" } };
                            });
                            let mcpId = "";
                            const calls = new Map();
                            const events = [];
                            const eventWaiters = [];
                            const publish = (event) => {
                                const waiter = eventWaiters.shift();
                                if (waiter)
                                    waiter(event);
                                else
                                    events.push(event);
                            };
                            const nextEvent = () => events.length
                                ? Promise.resolve(events.shift())
                                : new Promise(resolve => eventWaiters.push(resolve));
                            app.onRequest(acp.methods.client.mcp.message, async ({ params }) => {
                                if (params.serverId !== mcpId)
                                    return { error: { code: -32002, message: "Unknown Model Studio tool server." } };
                                if (params.method === "server/discover") {
                                    return { result: {
                                            resultType: "complete",
                                            supportedVersions: ["2026-07-28"],
                                            capabilities: { tools: {} },
                                            _meta: { "io.modelcontextprotocol/serverInfo": { name: "Model Studio OpenCode tools", version: "1.0.0" } },
                                            ttlMs: 0,
                                            cacheScope: "private",
                                        } };
                                }
                                if (params.method === "tools/list") {
                                    return { result: {
                                            resultType: "complete",
                                            tools: activeTools.map(tool => ({ name: tool.name, ...(tool.description ? { description: tool.description } : {}), inputSchema: tool.inputSchema })),
                                            ttlMs: 0,
                                            cacheScope: "private",
                                        } };
                                }
                                if (params.method !== "tools/call")
                                    return { error: { code: -32601, message: "Unsupported Model Studio MCP method." } };
                                const name = params.params?.name;
                                const spec = typeof name === "string" ? activeTools.find(tool => tool.name === name) : undefined;
                                if (!spec)
                                    return { result: { resultType: "complete", isError: true, content: [{ type: "text", text: "The requested OpenCode tool is unavailable." }] } };
                                const id = typeof params.toolCallId === "string" ? params.toolCallId : randomUUID();
                                const input = params.params?.arguments ?? {};
                                const waiting = deferred();
                                calls.set(id, waiting);
                                publish({ type: "tool", name: spec.name, args: input, id });
                                return waiting.promise;
                            });
                            const finishConnection = await app.connectWith(stream, async (context) => {
                                const initialized = await context.request(acp.methods.agent.initialize, {
                                    protocolVersion: acp.PROTOCOL_VERSION,
                                    clientCapabilities: { auth: { _meta: { gateway: true } } },
                                });
                                const gateway = initialized.authMethods?.find(method => method.id === "gateway");
                                if (!gateway)
                                    throw new Error("Codex ACP does not support client-provided Responses gateways.");
                                await context.request(acp.methods.agent.authenticate, {
                                    methodId: "gateway",
                                    _meta: { gateway: { baseUrl: target.baseURL, headers: { ...target.headers, Authorization: `Bearer ${target.apiKey}` }, providerName: "OpenCode selected Responses provider" } },
                                });
                                if (tools.length && !initialized.agentCapabilities?.mcpCapabilities?.acp)
                                    throw new Error("MCP unavailable");
                                mcpId = `model-studio:${randomUUID()}`;
                                const session = await context.buildSession({
                                    cwd,
                                    mcpServers: tools.length ? [{ type: "acp", name: "opencode_tools", serverId: mcpId }] : [],
                                    configOptions: [{ configId: "model", value: modelId }],
                                    _meta: { codex: { ephemeral: true } },
                                }).start();
                                const actual = session.newSessionResponse.models?.currentModelId;
                                if (actual && actual.replace(/\[[^\]]+\]$/, "") !== modelId)
                                    throw new Error("Model mismatch");
                                if (session.modes && session.modes.currentModeId !== "read-only")
                                    throw new Error("Mode mismatch");
                                session.prompt(prompt.blocks).catch(error => publish({ type: "error", error }));
                                let textId;
                                let reasoningId;
                                const flushEnd = () => {
                                    if (textId)
                                        controller.enqueue({ type: "text-end", id: textId });
                                    if (reasoningId)
                                        controller.enqueue({ type: "reasoning-end", id: reasoningId });
                                    textId = undefined;
                                    reasoningId = undefined;
                                };
                                const pump = async () => {
                                    for (;;) {
                                        const update = await session.nextUpdate();
                                        if (update.kind === "stop") {
                                            if (update.response.stopReason !== "end_turn")
                                                throw new Error(update.response.stopReason);
                                            publish({ type: "stop", usage: tokenUsage(update.response._meta) });
                                            return;
                                        }
                                        const item = update.update;
                                        if (item.sessionUpdate === "tool_call" && item._meta?.is_mcp_tool_call === true) {
                                            const raw = item.rawInput;
                                            if (raw?.server === "opencode_tools" && tools.some(t => t.name === raw.tool))
                                                bridgeCalls.add(item.toolCallId);
                                        }
                                        if (item.sessionUpdate === "agent_message_chunk" && item.content.type === "text") {
                                            if (!textId) {
                                                flushEnd();
                                                textId = `text-${randomUUID()}`;
                                                controller.enqueue({ type: "text-start", id: textId });
                                            }
                                            controller.enqueue({ type: "text-delta", id: textId, delta: item.content.text });
                                        }
                                        else if (item.sessionUpdate === "agent_thought_chunk" && item.content.type === "text") {
                                            if (!reasoningId) {
                                                flushEnd();
                                                reasoningId = `reasoning-${randomUUID()}`;
                                                controller.enqueue({ type: "reasoning-start", id: reasoningId });
                                            }
                                            controller.enqueue({ type: "reasoning-delta", id: reasoningId, delta: item.content.text });
                                        }
                                    }
                                };
                                void pump().catch(error => publish({ type: "error", error }));
                                for (;;) {
                                    const event = await nextEvent();
                                    if (event.type === "error")
                                        throw event.error;
                                    if (event.type === "stop") {
                                        flushEnd();
                                        return { reason: "stop", usage: event.usage };
                                    }
                                    flushEnd();
                                    const encoded = JSON.stringify(event.args ?? {});
                                    controller.enqueue({ type: "tool-input-start", id: event.id, toolName: event.name, providerExecuted: false });
                                    controller.enqueue({ type: "tool-input-delta", id: event.id, delta: encoded });
                                    controller.enqueue({ type: "tool-input-end", id: event.id });
                                    controller.enqueue({ type: "tool-call", toolCallId: event.id, toolName: event.name, input: encoded, providerExecuted: false });
                                    session.dispose();
                                    for (const waiting of calls.values())
                                        waiting.reject(new Error("OpenCode will run this tool."));
                                    calls.clear();
                                    return { reason: "tool-calls", usage: EMPTY_USAGE };
                                }
                            });
                            settled = true;
                            stopChild();
                            cleanup();
                            if (stopped)
                                return;
                            finish(finishConnection.reason, finishConnection.usage);
                        }
                        catch (error) {
                            settled = true;
                            stopChild();
                            cleanup();
                            if (stopped)
                                return;
                            const message = error instanceof Error ? error.message : "Codex ACP request failed.";
                            controller.error(new Error(/turn.{0,24}limit|session_turn_limit_exceeded/i.test(message)
                                ? "The selected provider reached its conversation turn cap. Codex ACP starts a fresh ephemeral provider session for each OpenCode model call; check the provider’s session policy."
                                : "Codex ACP could not complete the selected Responses provider request."));
                        }
                    };
                    timer = setTimeout(() => {
                        if (settled)
                            return;
                        terminate();
                        controller.error(new Error("Codex ACP request timed out."));
                    }, timeoutMs);
                    signal?.addEventListener("abort", abort, { once: true });
                    void run();
                },
                cancel() { cancel(); },
            });
            return { stream };
        },
        async doGenerate(options) {
            const reader = (await languageModel.doStream(options)).stream.getReader();
            const content = [];
            let activeText;
            let activeReasoning;
            let finish;
            let warnings = [];
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done)
                        break;
                    if (value.type === "stream-start")
                        warnings = value.warnings;
                    else if (value.type === "text-start") {
                        content.push({ type: "text", text: "" });
                        activeText = content.length - 1;
                        activeReasoning = undefined;
                    }
                    else if (value.type === "reasoning-start") {
                        content.push({ type: "reasoning", text: "" });
                        activeReasoning = content.length - 1;
                        activeText = undefined;
                    }
                    else if (value.type === "text-delta" && activeText !== undefined)
                        content[activeText].text += value.delta;
                    else if (value.type === "reasoning-delta" && activeReasoning !== undefined)
                        content[activeReasoning].text += value.delta;
                    else if (value.type === "tool-call")
                        content.push(value);
                    else if (value.type === "finish")
                        finish = value;
                }
            }
            finally {
                reader.releaseLock();
            }
            if (!finish)
                throw new Error("Codex ACP returned no completion result.");
            return { content, finishReason: finish.finishReason, usage: finish.usage, warnings };
        },
    };
    return languageModel;
}
