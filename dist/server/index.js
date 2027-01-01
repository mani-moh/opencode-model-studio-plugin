import { StudioRpc, rpc } from "../shared/rpc.js";
import { createWebTasks } from "./web-tasks.js";
import { receiverForLocation } from "./web-task-mcp.js";
import { classifyVerificationMismatch } from "../shared/verification.js";
import { ERROR_LABELS } from "../shared/quick-test.js";
import { analysisIntegration, createAnalysis } from "./artificial-analysis.js";
import { createProviderService } from "./provider-service.js";
import { createCliLanguageModel, resolveProviderSecret } from "./cli-provider.js";
import { createCodexAcpLanguageModel } from "./codex-acp-provider.js";
import { packageCliMode } from "../shared/endpoints.js";
import { createHistoryHooks, limitSocketHistory } from "./long-history.js";
import { legacyEnvName } from "./secure.js";
import { StudioStore, parseOptions } from "./storage.js";
import { verificationTransport } from './verification-transport.js';
import { publicEvidence } from './provider-evidence.js';
export { rpc, StudioRpc };
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function optionalString(value) {
    return typeof value === "string" ? value : undefined;
}
function parseJsonErrorMessage(raw) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("{"))
        return undefined;
    try {
        const parsed = JSON.parse(trimmed);
        const msg = parsed?.error?.message ??
            parsed?.error?.detail ??
            (typeof parsed?.error === "string" ? parsed.error : undefined) ??
            parsed?.message ??
            parsed?.detail;
        return typeof msg === "string" && msg.trim() ? msg.trim() : undefined;
    }
    catch {
        return undefined;
    }
}
// Upstream text is private classifier input, never RPC output, even after pattern-based redaction.
function extractUpstreamErrorMessage(error) {
    const bodies = [
        error?.reason?.body,
        error?.body,
        error?.responseBody,
        error?.rawBody,
        error?.cause?.body,
        error?.cause?.responseBody,
        error?.cause?.rawBody,
    ];
    for (const body of bodies) {
        if (typeof body === "string" && body.trim()) {
            const bounded = body.slice(0, 8192);
            return parseJsonErrorMessage(bounded) ?? bounded;
        }
    }
    const messages = [
        error?.reason?.message,
        error?.data?.error?.message,
        error?.message,
        error?.cause?.message,
    ];
    for (const msg of messages) {
        if (typeof msg === "string" && msg.trim()) {
            const bounded = msg.slice(0, 8192);
            return parseJsonErrorMessage(bounded) ?? bounded;
        }
    }
    return undefined;
}
const ERROR_DETAILS = {
    responses_api_required: "Endpoint requires /v1/responses instead of /v1/chat/completions. Check the provider protocol.",
    reasoning_unsupported: "Provider rejected the reasoning settings. Choose a supported reasoning effort.",
    instructions_required: "Endpoint requires system instructions; the instructions retry did not complete.",
    stream_required: "Endpoint requires streaming responses. This generation route could not complete the request.",
    tools_required: "Model requires tools. Use a model that supports plain text probes.",
    billing_required: "Provider billing or quota is exhausted. Check the provider account.",
    rate_limited: "Provider rate limit reached. Wait before retrying.",
    timeout: "Provider request timed out or was cancelled. Retry when the provider is available.",
    auth_failed: "Provider authentication failed. Check its local credentials.",
    not_found: "Model not found on the provider. Refresh models and check the selection.",
    server_error: "Upstream provider server error. Retry later.",
    unsupported_parameter: "Unsupported parameter in the generation request. Check the provider's supported settings.",
};
const SAFE_ERROR_LABELS = new Set(ERROR_LABELS);
function httpStatus(value) {
    if (typeof value !== "number" && !(typeof value === "string" && /^\d{3}$/.test(value)))
        return undefined;
    const status = Number(value);
    return Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined;
}
function classifyErrorHint(error, detail) {
    const classification = error?.reason?.classification ?? error?.classification;
    if (classification === "invalid-reasoning")
        return "reasoning_unsupported";
    const combined = [
        detail,
        error?.message,
        error?.reason?.message,
        error?.reason?.parameter,
        error?.parameter,
        error?.cause?.message,
    ]
        .filter((v) => typeof v === "string" && v.trim())
        .map((v) => v.slice(0, 8192))
        .join(" ");
    if (/\/v1\/responses|responses api|does not support.*chat\/completions|不支持.*chat\/completions/i.test(combined)) {
        return "responses_api_required";
    }
    if (/reasoning.*mandatory|cannot be disabled|unsupported.*effort|reasoning_effort|reasoningEffort|invalid.*reasoning/i.test(combined)) {
        return "reasoning_unsupported";
    }
    if (/instructions.*(required|missing|empty)|missing.*instructions/i.test(combined)) {
        return "instructions_required";
    }
    if (/stream.*must be.*true|streaming.*(required|only)|only.*stream/i.test(combined)) {
        return "stream_required";
    }
    if (/requires.*tools|non-empty 'tools'|tool choice/i.test(combined))
        return "tools_required";
    if (/insufficient.*(balance|credit|fund|quota)|payment required|billing|余额不足/i.test(combined)) {
        return "billing_required";
    }
    if (/rate[- ]?limit|too many requests|quota/i.test(combined))
        return "rate_limited";
    if (/timeout|timed out|abort/i.test(combined))
        return "timeout";
    if (/unauthoriz|invalid.*key|authentication|forbidden/i.test(combined))
        return "auth_failed";
    if (/not found|does not exist|unknown model/i.test(combined))
        return "not_found";
    if (/unsupported.*parameter|unknown.*parameter|unrecognized.*parameter|parameter.*not supported/i.test(combined)) {
        return "unsupported_parameter";
    }
    const status = httpStatus(error?.status ??
        error?.statusCode ??
        error?.http?.status ??
        error?.reason?.http?.status ??
        error?.response?.status ??
        error?.cause?.status ??
        error?.cause?.statusCode ??
        error?.cause?.http?.status ??
        error?.cause?.response?.status);
    if ((status !== undefined && status >= 500) || /bad gateway|service unavailable|overloaded/i.test(combined)) {
        return "server_error";
    }
    return undefined;
}
function parseAddProviderInput(raw, allowApiKey) {
    if (!isRecord(raw))
        return "Invalid input: expected an object.";
    const providerID = optionalString(raw.providerID)?.trim();
    const baseURL = optionalString(raw.baseURL)?.trim();
    if (!providerID)
        return "Invalid input: providerID is required.";
    if (!baseURL)
        return "Invalid input: baseURL is required.";
    const apiKey = allowApiKey ? optionalString(raw.apiKey) : undefined;
    const scope = raw.scope === "global" || raw.scope === "project" ? raw.scope : undefined;
    const apiMode = raw.apiMode === "responses" || raw.apiMode === "chat-completions" || raw.apiMode === "anthropic-messages" || raw.apiMode === "auto"
        ? raw.apiMode
        : undefined;
    return {
        providerID,
        baseURL,
        name: optionalString(raw.name),
        ...(apiKey ? { apiKey } : {}),
        ...(scope ? { scope } : {}),
        ...(apiMode ? { apiMode } : {}),
        overwrite: raw.overwrite === true,
        ...(typeof raw.discover === "boolean" ? { discover: raw.discover } : {}),
    };
}
function formatRefresh(result) {
    if (result.cancelled)
        return result.errors.join("\n");
    if (result.providerCount === 0 && result.errors.length === 0) {
        return "No dynamic providers configured. Add an OpenAI-compatible provider with settings.baseURL and no explicit models first.";
    }
    const lines = [
        result.failures === 0
            ? `Reloaded ${result.totalModels} model(s) from ${result.updatedProviderIds.length} provider(s).`
            : `Reloaded ${result.totalModels} model(s) with ${result.failures} failure(s).`,
    ];
    for (const warning of result.warnings)
        lines.push(`Warning: ${warning}`);
    for (const error of result.errors)
        lines.push(`Error: ${error}`);
    return lines.join("\n");
}
const plugin = {
    id: "local-model-info",
    async setup(ctx) {
        const lifetime = new AbortController();
        const checks = verificationTransport(ctx, lifetime.signal);
        const options = parseOptions(ctx.options);
        const store = new StudioStore(ctx.storage, options);
        const directory = ctx.location?.directory ?? ctx.directory;
        const webTasks = createWebTasks(ctx.storage, directory, ctx.location?.workspaceID);
        let webTaskMcp;
        const analysis = createAnalysis(ctx);
        let emitRpcEvent;
        const aisdk = ctx.aisdk;
        const cliHook = await aisdk?.hook("sdk", (event) => {
            const mode = packageCliMode(event.model.package) ?? packageCliMode(event.package);
            if (!mode)
                return;
            const directCodexRoute = mode === "codex-cli" || mode === "codex-acp" ? async () => {
                const options = event.options ?? {};
                const optionBaseURL = typeof options.baseURL === "string" ? options.baseURL : undefined;
                const optionApiKey = resolveProviderSecret(options.apiKey);
                if (optionBaseURL && optionApiKey) {
                    return { baseURL: optionBaseURL, apiKey: optionApiKey, headers: options.headers };
                }
                try {
                    const listed = await ctx.provider?.list?.();
                    const provider = listed?.data?.find((item) => item?.id === event.model.providerID);
                    const settings = provider?.settings ?? provider?.options ?? {};
                    const baseURL = typeof settings.baseURL === "string" ? settings.baseURL : optionBaseURL;
                    const connection = await ctx.integration?.connection?.active?.(provider?.integrationID ?? event.model.providerID);
                    const resolved = connection ? await ctx.integration?.connection?.resolve?.(connection) : undefined;
                    const apiKey = resolveProviderSecret(resolved?.type === "key" ? resolved.key : settings.apiKey ?? options.apiKey);
                    if (!baseURL || !apiKey)
                        return undefined;
                    return { baseURL, apiKey, headers: settings.headers ?? options.headers };
                }
                catch {
                    return undefined;
                }
            } : undefined;
            const languageModel = (id) => {
                const providerID = event.model.providerID;
                const modelID = id ?? event.model.modelID ?? event.model.id;
                const routeID = mode !== "claude-cli" || modelID.startsWith(`${providerID}/`) ? modelID : `${providerID}/${modelID}`;
                return mode === "codex-acp"
                    ? createCodexAcpLanguageModel(routeID, lifetime.signal, directCodexRoute)
                    : createCliLanguageModel(mode, routeID, lifetime.signal, undefined, directCodexRoute);
            };
            event.sdk = Object.assign(languageModel, { languageModel });
        });
        const service = createProviderService(ctx, options, store, (name, data) => {
            emitRpcEvent?.(name, data);
        }, Boolean(aisdk));
        const [initialSettings] = await Promise.all([store.getSettings(), service.loadConfiguredLimits()]);
        service.syncSettingsCache(initialSettings);
        service.syncModelEndpoints(await store.getModelEndpoints());
        await ctx.integration?.transform?.((editor) => {
            editor.update(analysisIntegration, (integration) => {
                integration.name = "Artificial Analysis";
            });
            editor.method.update({
                integrationID: analysisIntegration,
                method: { type: "key", label: "Artificial Analysis API key" },
            });
            service.transformIntegrations(editor);
        });
        await ctx.provider?.transform?.((editor) => service.transformProviders(editor));
        await ctx.model?.transform?.((editor) => service.transformModels(editor));
        const history = createHistoryHooks();
        await ctx.session?.hook?.("http.request", history.http);
        await ctx.session?.hook?.("experimental.ws.handshake", history.handshake);
        await ctx.session?.hook?.("experimental.ws.send", limitSocketHistory);
        await ctx.tool?.transform?.((tools) => {
            tools.add(webTasks.tool);
            tools.add({
                name: "refresh-models",
                description: "Re-discover models from every dynamic OpenAI-compatible provider and update the live model list. " +
                    "Clears the models.dev metadata cache. Providers that fail or return no models keep their previous models.",
                input: {
                    type: "object",
                    properties: {
                        providerID: { type: "string", description: "Refresh only this provider (optional)" },
                    },
                    additionalProperties: false,
                },
                async execute(input, context) {
                    const providerID = isRecord(input) ? optionalString(input.providerID) : undefined;
                    const result = await service.refresh({ providerID, clearCache: true }, { caller: "agent", signal: context?.signal });
                    return { content: formatRefresh(result) };
                },
            });
            tools.add({
                name: "add-provider",
                description: "Add an OpenAI-compatible provider with dynamic model discovery to this project's opencode.json(c). " +
                    "Validates the endpoint and discovers models before saving. Does not accept API keys. A new provider is " +
                    "added credential-free, and only on an origin that is already configured for a dynamic provider (or listed " +
                    "in the plugin option agentOrigins); updating an existing provider on its same approved origin uses that " +
                    "provider's active credential. For authenticated or new-origin endpoints ask the user to run /add-provider.",
                input: {
                    type: "object",
                    properties: {
                        providerID: { type: "string", description: "Unique provider ID (alphanumeric, hyphens, underscores only)" },
                        baseURL: { type: "string", description: "Base URL of the OpenAI-compatible API (e.g. https://api.example.com/v1)" },
                        name: { type: "string", description: "Display name (optional)" },
                        overwrite: { type: "boolean", description: "Update the base URL (same origin only) if the provider already exists (default: false)" },
                    },
                    required: ["providerID", "baseURL"],
                    additionalProperties: false,
                },
                async execute(input, context) {
                    const parsed = parseAddProviderInput(input, false);
                    if (typeof parsed === "string")
                        return { content: parsed };
                    const result = await service.addProvider(parsed, { caller: "agent", signal: context?.signal });
                    if (!result.ok) {
                        const hint = result.code === "discovery_failed" && !/run \/add-provider/.test(result.message)
                            ? ` If the endpoint requires authentication, ask the user to run /add-provider (or set ${legacyEnvName(parsed.providerID)}).`
                            : "";
                        return { content: `${result.message}${hint}` };
                    }
                    return { content: [result.message, ...(result.warnings ?? [])].join("\n") };
                },
            });
        });
        await ctx.command?.transform?.((editor) => {
            const command = {
                description: "Refresh provider models directly (optional provider ID)",
                async execute({ prompt }) {
                    const providerID = prompt.text.trim();
                    const result = await service.refresh({ ...(providerID ? { providerID } : {}), clearCache: true }, { caller: "user" });
                    if (result.errors.length) {
                        throw new Error(`Reloaded ${result.totalModels} models. ${result.errors.join(" ")}`);
                    }
                },
            };
            editor.add({ name: "reload-models", ...command });
            editor.add({ name: "refresh-models", ...command });
        });
        const rpcRegistration = await ctx.rpc.register(StudioRpc, {
            catalog(input, context) {
                return service.getCatalog(input, context?.signal ? AbortSignal.any([lifetime.signal, context.signal]) : lifetime.signal);
            },
            analysis(input, context) {
                return analysis.get(input, context?.signal ? AbortSignal.any([lifetime.signal, context.signal]) : lifetime.signal);
            },
            async connectAnalysis(input) {
                try {
                    return await analysis.connect(input.key);
                }
                catch {
                    return { connected: false, status: "Could not save AA key. Check the key and try again." };
                }
            },
            verificationRoute: checks.route,
            verificationCancel: ({ requestID }) => checks.cancel(requestID),
            publicEvidence: (input) => publicEvidence(input, lifetime.signal),
            async generateText(input, context) {
                const signal = context?.signal ? AbortSignal.any([lifetime.signal, context.signal]) : lifetime.signal;
                if (input.verification || input.maxOutputTokens != null)
                    return checks.generate(input, signal);
                try {
                    const generate = ctx.experimental?.generate?.text ?? ctx.generate?.text;
                    if (typeof generate !== "function") {
                        throw Object.assign(new Error("Generation unavailable"), { _tag: "UnsupportedModelError" });
                    }
                    const runGenerate = async (withSystem) => {
                        const req = withSystem
                            ? { prompt: input.prompt, system: "Follow the user's request directly.", model: input.model }
                            : { prompt: input.prompt, model: input.model };
                        const result = await generate(req, { signal });
                        const text = result?.data?.text ?? result?.text;
                        return { ok: true, text: typeof text === "string" ? text : null };
                    };
                    try {
                        return await runGenerate(false);
                    }
                    catch (firstError) {
                        const firstDetail = extractUpstreamErrorMessage(firstError);
                        if (classifyErrorHint(firstError, firstDetail) === "instructions_required") {
                            return await runGenerate(true);
                        }
                        throw firstError;
                    }
                }
                catch (error) {
                    const failure = {};
                    for (const [key, value] of [
                        ["tag", error?._tag],
                        ["name", error?.name],
                        ["reason", typeof error?.reason === "string" ? error.reason : error?.reason?._tag],
                        ["causeName", error?.cause?.name],
                    ]) {
                        if (typeof value === "string" && SAFE_ERROR_LABELS.has(value))
                            failure[key] = value;
                    }
                    const status = httpStatus(error?.status ??
                        error?.statusCode ??
                        error?.http?.status ??
                        error?.reason?.http?.status ??
                        error?.response?.status);
                    if (status !== undefined)
                        failure.status = status;
                    const causeStatus = httpStatus(error?.cause?.status ??
                        error?.cause?.statusCode ??
                        error?.cause?.http?.status ??
                        error?.cause?.response?.status);
                    if (causeStatus !== undefined)
                        failure.causeStatus = causeStatus;
                    const hint = classifyErrorHint(error, extractUpstreamErrorMessage(error));
                    if (hint)
                        failure.hint = hint;
                    failure.detail = (hint && ERROR_DETAILS[hint]) || "Provider request failed. Check the provider settings and retry.";
                    return { ok: false, error: failure };
                }
            },
            providersList(input) {
                return service.listManagedProviders(input?.refresh === true);
            },
            providerTest(input, context) {
                return service.testProvider(input, context?.signal);
            },
            providerKeyAdd(input) {
                return service.addProviderKey(input);
            },
            providerKeySelect(input) {
                return service.selectProviderKey(input);
            },
            providerKeyRemove(input) {
                return service.removeProviderKey(input);
            },
            providerKeysImport(input) {
                return service.importProviderKeys(input);
            },
            providerKeysTestAll(input, context) {
                return service.testAllProviderKeys(input, context?.signal);
            },
            providerKeyRotate(input) {
                return service.rotateProviderKey(input);
            },
            providerKeyPolicySet(input) {
                return service.setProviderKeyPolicy(input);
            },
            bridgeHealth(_input, context) {
                return service.bridgeHealth(context?.signal);
            },
            providerSave(input, context) {
                const parsed = parseAddProviderInput(input, true);
                if (typeof parsed === "string")
                    return Promise.resolve({ ok: false, code: "invalid", message: parsed });
                return service.addProvider(parsed, { caller: "user", signal: context?.signal });
            },
            providerRemove(input, context) {
                return service.removeProvider(input, { signal: context?.signal });
            },
            providerRefresh(input, context) {
                return service.refresh(input, { caller: "user", signal: context?.signal });
            },
            async endpointResolve(input) {
                return service.resolveModelEndpoint(input);
            },
            async modelEndpointSet(input) {
                const result = await service.setModelEndpoint(input);
                if (result.ok)
                    emitRpcEvent?.("modelEndpointUpdated", { providerID: input.providerID, modelID: input.modelID });
                return result;
            },
            async verificationList() {
                return { records: await checks.reviewRoutes(await store.listVerifications()) };
            },
            async verificationSave(input) {
                const entry = { ...input.entry };
                const routeFingerprint = entry.provenance?.routeFingerprint ?? entry.provenance?.route;
                if (entry.provenance?.host === 'opencode' && routeFingerprint && !entry.evidence?.rescored) {
                    const route = await checks.route({ providerID: entry.providerID, modelID: entry.modelID, variant: entry.variant });
                    if (!route.ok || route.routeFingerprint !== routeFingerprint || input.ref !== JSON.stringify([entry.providerID, entry.modelID])) {
                        return { ok: false, message: 'Verification route changed before save. Run a new check.' };
                    }
                }
                if (!entry.mismatch && entry.modelID) {
                    entry.mismatch = classifyVerificationMismatch({ id: entry.modelID }, entry.matches?.[0] ?? null, entry.decision ?? null);
                }
                const record = await store.saveVerification(input.ref, entry);
                emitRpcEvent?.("verificationUpdated", { ref: input.ref, checkedAt: record.checkedAt });
                return { ok: true, record };
            },
            async verificationImport(input) {
                const result = await store.importVerifications(input.records);
                if (result.imported > 0) {
                    emitRpcEvent?.("verificationUpdated", { ref: "*", checkedAt: Date.now() });
                }
                return result;
            },
            async verificationClear(input) {
                await store.clearVerifications(input.ref);
                emitRpcEvent?.("verificationUpdated", { ref: input.ref ?? "*", checkedAt: Date.now() });
                return { ok: true };
            },
            async styleBankList() {
                return { templates: await store.listStyleBank() };
            },
            async styleBankEnroll(input) {
                const res = await store.enrollStyleTemplate({
                    id: input.id,
                    ...(input.displayName ? { displayName: input.displayName } : {}),
                    ...(input.family ? { family: input.family } : {}),
                    providerSource: input.providerSource,
                    vector: input.vector,
                    ...(input.signals ? { signals: input.signals } : {}),
                });
                return { ok: true, ...res };
            },
            async styleBankRemove(input) {
                const bank = await store.removeStyleTemplate(input.id);
                return { ok: true, bank };
            },
            async webTasks(input) {
                const result = await webTasks.rpc(input, webTaskMcp?.sites ?? []);
                return webTaskMcp ? { ...result, receiver: { sites: webTaskMcp.sites, port: webTaskMcp.port } } : result;
            },
            async quickTestList() {
                return { records: await store.listQuickTests() };
            },
            async quickTestSave(input) {
                return { record: await store.saveQuickTest(input) };
            },
            settingsGet() {
                return store.getSettings();
            },
            async settingsUpdate(input) {
                const prev = await store.getSettings();
                const next = await store.updateSettings(input);
                service.syncSettingsCache(next);
                if (prev.universalReasoningEfforts !== next.universalReasoningEfforts ||
                    prev.displayStyle !== next.displayStyle ||
                    JSON.stringify(prev.providerDiscoverOverrides) !== JSON.stringify(next.providerDiscoverOverrides) ||
                    JSON.stringify(prev.limitOverrides ?? {}) !== JSON.stringify(next.limitOverrides ?? {})) {
                    await service.reloadHost();
                    emitRpcEvent?.("providersUpdated", { updatedAt: new Date().toISOString() });
                }
                emitRpcEvent?.("settingsUpdated", { updatedAt: new Date().toISOString() });
                return next;
            },
        });
        if (rpcRegistration?.events?.emit) {
            emitRpcEvent = (name, data) => {
                void rpcRegistration.events.emit(name, data).catch(() => { });
            };
        }
        // Only start background discovery when running inside the real OpenCode host (with provider/model transforms).
        if (ctx.provider?.transform && ctx.model?.transform) {
            service.start();
        }
        if (ctx.storage)
            webTaskMcp = await receiverForLocation(directory, ctx.location?.workspaceID, webTasks.connector);
        return async () => {
            lifetime.abort();
            await webTaskMcp?.close();
            await cliHook?.dispose?.();
            await service.dispose();
        };
    },
};
export default plugin;
