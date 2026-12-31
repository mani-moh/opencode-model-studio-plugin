import { type ModelLimits } from "./model-limits.js";
import type { CatalogModel, CompactCatalogResponse } from "../shared/types.js";
export declare function redactModelRecord<T>(value: T, secrets?: readonly string[]): T;
export declare function sanitize<T>(value: T, secrets?: readonly string[], depth?: number, budget?: {
    chars: number;
    nodes: number;
}): T;
export interface RawModelLike {
    readonly type?: string;
    readonly modelID?: string;
    readonly id: string;
    readonly providerID: string;
    readonly name?: string;
    readonly package?: string;
    readonly settings?: Record<string, unknown>;
    readonly headers?: Record<string, unknown>;
    readonly cost?: ReadonlyArray<{
        readonly input?: unknown;
        readonly output?: unknown;
    } & Record<string, unknown>>;
    readonly limit?: {
        readonly context?: unknown;
        readonly output?: unknown;
    };
    readonly variants?: ReadonlyArray<{
        readonly id: string;
    } & Record<string, unknown>>;
    readonly capabilities?: Record<string, unknown>;
    readonly enabled?: boolean;
}
export interface RawRemoteModel {
    readonly id: string;
    readonly pricing?: Record<string, unknown>;
    readonly billing_currency?: unknown;
    readonly context_length?: unknown;
    readonly context_window?: unknown;
    readonly context_window_tokens?: unknown;
    readonly max_completion_tokens?: unknown;
    readonly max_output_tokens?: unknown;
    readonly top_provider?: {
        readonly max_completion_tokens?: unknown;
    };
    readonly [key: string]: unknown;
}
export declare function modelPrice(model: Pick<RawModelLike, "cost">, remote?: RawRemoteModel): {
    input: number | null;
    output: number | null;
    currency: string | null;
    source: string;
};
export declare function normalizeModel(model: RawModelLike, provider: {
    readonly name?: string;
    readonly settings?: {
        baseURL?: string;
    };
}, remote: RawRemoteModel | undefined, secrets?: readonly string[], options?: {
    readonly skipSelectionKey?: boolean;
    readonly configured?: ModelLimits;
}): CatalogModel;
/**
 * Compact normalized rows into a dictionary/column payload. Used by the native
 * OpenCode window so a nine-thousand-model catalog is ~1 MB instead of >5 MB.
 * Rows are already sanitized by normalizeModel; this only re-encodes them.
 */
export declare function compactCatalogModels(rows: readonly CatalogModel[]): Pick<CompactCatalogResponse, "dictionaries" | "columns" | "metadata">;
export declare function completeModelList(raw: unknown, rows: unknown[], response: Response, url: URL): boolean;
export declare function fetchMetadata(target: {
    readonly baseURL: string;
    readonly headers?: Record<string, string>;
    readonly apiKey?: string;
}, signal?: AbortSignal): Promise<{
    readonly models: RawRemoteModel[];
    readonly complete: boolean;
    readonly headers: Record<string, string>;
    readonly extra: Record<string, unknown>;
}>;
