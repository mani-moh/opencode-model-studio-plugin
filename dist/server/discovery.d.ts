import { type RawRemoteModel } from "./metadata.js";
import { type EndpointProtocol } from "../shared/endpoints.js";
export { detectEndpoint } from "../shared/endpoints.js";
interface ModelsDevEntry {
    readonly id?: string;
    readonly canonical_model_id?: string;
    readonly name?: string;
    readonly reasoning?: boolean;
    readonly temperature?: boolean;
    readonly tool_call?: boolean;
    readonly attachment?: boolean;
    readonly family?: string;
    readonly release_date?: string;
    readonly status?: string;
    readonly limit?: {
        readonly context?: number;
        readonly input?: number;
        readonly output?: number;
    };
    readonly modalities?: {
        readonly input?: string[];
        readonly output?: string[];
    };
    readonly cost?: {
        readonly input?: number;
        readonly output?: number;
        readonly cache_read?: number;
        readonly cache_write?: number;
    };
}
type Registry = Map<string, ModelsDevEntry | null>;
export declare function cachedRegistryLinks(): ReadonlyMap<string, string> | undefined;
export declare function clearModelsDevCache(): void;
export declare function normalizeModelId(id: string): string;
export declare function sanitizeModelId(id: string): string;
export declare function cachedModelRegistry(): Registry | undefined;
export declare function getLookup(signal?: AbortSignal): Promise<Registry>;
export declare function modelsURL(baseURL: string): URL;
export interface EndpointModelsResponse {
    readonly complete: boolean;
    readonly items: RawRemoteModel[];
    readonly headers: Record<string, string>;
    readonly extra: Record<string, unknown>;
    readonly latencyMs: number;
}
/**
 * Single-fetch `<baseURL>/models`. Same-origin redirects up to 3 hops; cross-origin
 * redirects are rejected without forwarding credentials. Captures both model
 * inventory and rate-limit/quota metadata in one HTTP request.
 */
export declare function fetchEndpointModelsAndMeta(baseURL: string, options?: {
    readonly apiKey?: string;
    readonly headers?: Record<string, string>;
    readonly signal?: AbortSignal;
}): Promise<EndpointModelsResponse>;
export interface NativeModelSpec {
    readonly endpoint?: EndpointProtocol;
    readonly id: string;
    readonly upstreamID?: string;
    readonly name: string;
    readonly family?: string;
    readonly capabilities: {
        readonly tools: boolean;
        readonly input: readonly string[];
        readonly output: readonly string[];
    };
    readonly limit: {
        readonly context: number;
        readonly input?: number;
        readonly output: number;
    };
    readonly cost: ReadonlyArray<{
        readonly input: number;
        readonly output: number;
        readonly cache: {
            readonly read: number;
            readonly write: number;
        };
    }>;
    readonly released: number;
    readonly status: "alpha" | "beta" | "deprecated" | "active";
}
export interface DiscoveryOutput {
    readonly complete: boolean;
    readonly nativeModels: NativeModelSpec[];
    readonly rawById: Map<string, RawRemoteModel>;
    readonly headers: Record<string, string>;
    readonly extra: Record<string, unknown>;
    readonly latencyMs: number;
    readonly fetchedAt: number;
}
export declare function resolveMetadata(table: Registry | undefined, providerID: string | undefined, baseURL: string, item: RawRemoteModel): {
    meta: ModelsDevEntry | null | undefined;
    limits: {
        context?: number;
        input?: number;
        output?: number;
    };
    cost: {
        readonly input: number;
        readonly output: number;
        readonly cache: {
            readonly read: number;
            readonly write: number;
        };
    }[];
    reported: boolean;
};
export declare function discoverAndEnrich(baseURL: string, options?: {
    readonly apiKey?: string;
    readonly headers?: Record<string, string>;
    readonly signal?: AbortSignal;
    readonly providerID?: string;
    readonly displayStyle?: "slug" | "name";
    readonly secrets?: readonly string[];
}): Promise<DiscoveryOutput>;
export declare function applyNativeModel(draft: Record<string, unknown>, model: NativeModelSpec): void;
export declare function applyUniversalVariants(draft: {
    package?: string;
    variants?: Array<{
        id: string;
        settings?: Record<string, unknown>;
    }>;
}, providerPackage: string | undefined): void;
