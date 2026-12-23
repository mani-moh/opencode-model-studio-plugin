import { createHash } from "node:crypto";
import { sanitize } from "./metadata.js";
export const analysisIntegration = "local-model-info-artificial-analysis";
const numeric = (value, signed = false) => typeof value === "number" && Number.isFinite(value) && (signed || value >= 0) ? value : null;
export function normalizeAA(body) {
    const payload = body;
    if (!Array.isArray(payload?.data))
        throw new Error("Invalid AA response");
    return payload.data
        .filter((model) => Boolean(model && typeof model === "object" && typeof model.id === "string" && typeof model.slug === "string"))
        .map((model) => {
        const v3 = model.performance_v3;
        const legacy = model.performance;
        const creator = model.model_creator;
        const licensing = model.licensing;
        const costBlock = model.artificial_analysis_intelligence_index_cost;
        return {
            id: model.id,
            slug: model.slug,
            name: typeof model.name === "string" ? model.name : model.slug,
            creator: creator?.name ?? null,
            version: payload.intelligence_index_version == null ? null : String(payload.intelligence_index_version),
            evaluations: Object.fromEntries(Object.entries(model.evaluations ?? {})
                .slice(0, 150)
                .map(([key, value]) => [key, numeric(value, true)])),
            costPerTask: numeric(costBlock?.cost_per_task?.total_cost),
            // Raw benchmarkCosts/pricing/performance blocks are not shipped: the GUI
            // derives cost/speed from the scalar fields below (see AAModelRecord).
            speed: numeric(v3 ? v3.mean_output_tokens_per_second : legacy?.median_output_tokens_per_second),
            latency: numeric(v3 ? v3.mean_time_to_first_token_seconds : legacy?.median_time_to_first_token_seconds),
            releaseDate: typeof model.release_date === "string" ? model.release_date : null,
            reasoning: model.reasoning_model === true,
            openWeights: licensing?.is_open_weights === true,
            trustedAccess: model.trusted_access === true,
            context: numeric(model.context_window_tokens),
            openrouterID: typeof model.openrouter_api_id === "string" ? model.openrouter_api_id : null,
        };
    });
}
export function createAnalysis(ctx) {
    let cached;
    let retryAt = 0;
    let queue = Promise.resolve();
    async function credential() {
        const connection = await ctx.integration?.connection?.active(analysisIntegration);
        const value = connection ? await ctx.integration?.connection?.resolve(connection) : undefined;
        return value?.type === "key" ? value.key : process.env.ARTIFICIAL_ANALYSIS_API_KEY || process.env.AA_API_KEY;
    }
    function get(input = {}, signal) {
        const run = () => load(input, signal);
        const result = queue.then(run, run);
        queue = result.catch(() => { });
        return result;
    }
    async function load(input, signal) {
        signal?.throwIfAborted();
        let key;
        try {
            key = await credential();
        }
        catch {
            return { status: "Could not resolve AA authentication", models: [] };
        }
        signal?.throwIfAborted();
        if (!key)
            return { status: "Not connected", models: [], source: "https://artificialanalysis.ai/" };
        const identity = createHash("sha256").update(JSON.stringify([key, Boolean(input.pro)])).digest("hex");
        if (cached?.identity !== identity) {
            cached = undefined;
            retryAt = 0;
        }
        if (cached && ((!input.refresh && Date.now() - cached.time < 21_600_000) || Date.now() < retryAt || input.catalogOnly)) {
            return { ...cached.result, stale: Date.now() - cached.time >= 21_600_000 };
        }
        if (input.catalogOnly)
            return { status: "Not loaded", models: [] };
        try {
            const result = await fetchAll(key, input.pro === true, signal);
            cached = { identity, time: Date.now(), result };
            return result;
        }
        catch (error) {
            if (signal?.aborted)
                throw error;
            retryAt = Math.max(retryAt, Date.now() + 60_000);
            const message = error instanceof Error ? error.message : "";
            const result = {
                ...(cached?.result ?? {}),
                status: /^Artificial Analysis HTTP \d+$/.test(message) ? message : "Artificial Analysis unavailable",
                models: cached?.result.models ?? [],
                stale: true,
                retryAt: new Date(retryAt).toISOString(),
            };
            cached = { identity, time: 0, result };
            return result;
        }
    }
    async function fetchAll(key, pro, signal) {
        const models = [];
        let tier;
        let version;
        let quota = null;
        let complete = false;
        for (let page = 1; page <= 20; page++) {
            const response = await fetch(`https://artificialanalysis.ai/api/v2/language/models${pro ? "" : "/free"}?page=${page}`, {
                headers: { "x-api-key": key },
                redirect: "error",
                signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(10_000)]),
            });
            quota = sanitize({
                limit: response.headers.get("x-ratelimit-limit"),
                remaining: response.headers.get("x-ratelimit-remaining"),
                reset: response.headers.get("x-ratelimit-reset"),
            }, [key]);
            if (!response.ok) {
                await response.body?.cancel();
                if (response.status === 429) {
                    retryAt =
                        Date.now() +
                            Math.min(86_400_000, Math.max(60_000, Number(response.headers.get("retry-after")) * 1000 || 60_000));
                }
                throw new Error(`Artificial Analysis HTTP ${response.status}`);
            }
            const reader = response.body?.getReader();
            if (!reader)
                throw new Error("Empty AA response");
            const chunks = [];
            let bytes = 0;
            try {
                for (;;) {
                    const { value, done } = await reader.read();
                    if (done)
                        break;
                    bytes += value.byteLength;
                    if (bytes > 8 * 1024 * 1024)
                        throw new Error("AA response too large");
                    chunks.push(Buffer.from(value));
                }
            }
            finally {
                await reader.cancel().catch(() => { });
            }
            const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
            tier = body.tier;
            version = body.intelligence_index_version;
            for (const record of normalizeAA(body)) {
                models.push(sanitize(record, [key]));
            }
            if (body.pagination?.has_more !== true) {
                complete = true;
                break;
            }
        }
        if (!complete)
            throw new Error("AA pagination limit reached");
        return {
            status: "Loaded",
            models,
            tier: typeof tier === "string" ? sanitize(tier, [key]) : null,
            version: version == null ? null : sanitize(String(version), [key]),
            quota,
            updatedAt: new Date().toISOString(),
            source: "https://artificialanalysis.ai/",
            stale: false,
        };
    }
    return {
        get,
        async connect(key) {
            if (typeof key !== "string" || key.trim().length < 4 || key.length > 1024 || /[\r\n\x00]/.test(key)) {
                throw new Error("Invalid AA key");
            }
            await ctx.integration?.connect?.key({ integrationID: analysisIntegration, key: key.trim() });
            cached = undefined;
            retryAt = 0;
            return { connected: true };
        },
    };
}
