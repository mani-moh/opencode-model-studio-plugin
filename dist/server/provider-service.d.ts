import { type ModelEndpointMode, type ModelEndpointInfo } from "../shared/endpoints.js";
import type { BridgeHealthResponse, CatalogResponse, CompactCatalogResponse, ConfigScope, ProviderKeyResult, ProviderKeyRotationMode, ProviderRefreshResult, ProviderRemoveResult, ProviderSaveResult, ProviderTestResult, ProvidersListResponse } from "../shared/types.js";
import type { PluginOptionsSnapshot, StudioStore } from "./storage.js";
export declare const NATIVE_PACKAGE = "@opencode/ai/providers/openai-compatible";
export declare const NATIVE_RESPONSES_PACKAGE = "@opencode/ai/providers/openai-compatible/responses";
export interface HostContextLike {
    readonly location?: {
        readonly directory?: string;
    };
    readonly integration?: {
        readonly transform?: (fn: (editor: any) => void) => Promise<unknown>;
        readonly reload?: () => Promise<void>;
        readonly connection?: {
            readonly active: (id: string) => Promise<any>;
            readonly resolve: (conn: any) => Promise<any>;
        };
        readonly connect?: {
            readonly key: (input: {
                readonly integrationID: string;
                readonly key: string;
            }) => Promise<void>;
        };
    };
    readonly provider?: {
        readonly transform?: (fn: (editor: any) => void) => Promise<unknown>;
        readonly list: () => Promise<{
            readonly data: any[];
        }>;
        readonly reload?: () => Promise<void>;
    };
    readonly model?: {
        readonly transform?: (fn: (editor: any) => void) => Promise<unknown>;
        readonly list: () => Promise<{
            readonly data: any[];
        }>;
        readonly reload?: () => Promise<void>;
    };
    readonly event?: {
        readonly subscribe?: (opts?: {
            readonly signal?: AbortSignal;
        }) => AsyncIterable<{
            readonly type: string;
        }>;
    };
    readonly experimental?: {
        readonly usage?: {
            readonly limits?: () => Promise<{
                readonly data?: unknown;
            }>;
        };
    };
}
export declare function createProviderService(host: HostContextLike, options: PluginOptionsSnapshot, store: StudioStore, emitEvent?: (name: "catalogUpdated" | "providersUpdated", data: Record<string, unknown>) => void, cliHookAvailable?: boolean): {
    loadConfiguredLimits: () => Promise<void>;
    transformProviders: (editor: any) => void;
    transformIntegrations: (editor: any) => void;
    transformModels: (editor: any) => void;
    refresh: (input?: {
        readonly providerID?: string;
        readonly clearCache?: boolean;
    }, call?: {
        readonly caller?: "agent" | "user";
        readonly signal?: AbortSignal;
    }) => Promise<ProviderRefreshResult>;
    addProvider: (input: {
        readonly providerID: string;
        readonly baseURL: string;
        readonly name?: string;
        readonly apiKey?: string;
        readonly apiMode?: "auto" | "responses" | "chat-completions" | "anthropic-messages";
        readonly scope?: ConfigScope;
        readonly overwrite?: boolean;
        readonly discover?: boolean;
    }, call?: {
        readonly caller?: "agent" | "user";
        readonly signal?: AbortSignal;
    }) => Promise<ProviderSaveResult>;
    removeProvider: (input: {
        readonly providerID: string;
        readonly scope?: ConfigScope;
    }, call?: {
        readonly signal?: AbortSignal;
    }) => Promise<ProviderRemoveResult>;
    testProvider: (input: {
        readonly providerID?: string;
        readonly baseURL: string;
        readonly apiKey?: string;
        readonly keyId?: string;
    }, callerSignal?: AbortSignal) => Promise<ProviderTestResult>;
    addProviderKey: (input: {
        readonly providerID: string;
        readonly label: string;
        readonly apiKey: string;
        readonly activate?: boolean;
    }) => Promise<ProviderKeyResult>;
    selectProviderKey: (input: {
        readonly providerID: string;
        readonly keyId: string;
    }) => Promise<ProviderKeyResult>;
    removeProviderKey: (input: {
        readonly providerID: string;
        readonly keyId: string;
    }) => Promise<ProviderKeyResult>;
    importProviderKeys: (input: {
        readonly providerID: string;
        readonly entries: ReadonlyArray<{
            readonly label: string;
            readonly apiKey: string;
        }>;
        readonly activateFirst?: boolean;
    }) => Promise<ProviderKeyResult>;
    testAllProviderKeys: (input: {
        readonly providerID: string;
    }, callerSignal?: AbortSignal) => Promise<ProviderKeyResult>;
    rotateProviderKey: (input: {
        readonly providerID: string;
        readonly reason?: "manual" | "rate_limited" | "billing_required" | "auth_failed";
        readonly cooldownSeconds?: number;
    }) => Promise<ProviderKeyResult>;
    setProviderKeyPolicy: (input: {
        readonly providerID: string;
        readonly rotation: ProviderKeyRotationMode;
    }) => Promise<ProviderKeyResult>;
    bridgeHealth: (callerSignal?: AbortSignal) => Promise<BridgeHealthResponse>;
    listManagedProviders: (refresh?: boolean) => Promise<ProvidersListResponse>;
    getCatalog: (input?: {
        readonly refresh?: boolean;
        readonly catalogOnly?: boolean;
        readonly compact?: boolean;
    }, callerSignal?: AbortSignal) => Promise<CatalogResponse | CompactCatalogResponse>;
    syncSettingsCache: (settings: {
        readonly universalReasoningEfforts: boolean;
        readonly displayStyle: "slug" | "name";
        readonly providerDiscoverOverrides: Record<string, boolean>;
        readonly limitOverrides?: Record<string, import("../shared/types.js").TokenLimits>;
    }) => void;
    setModelEndpoint: (input: {
        providerID: string;
        modelID: string;
        mode: ModelEndpointMode;
    }) => Promise<{
        ok: boolean;
        message: string;
    }>;
    resolveModelEndpoint: (input: {
        providerID: string;
        modelID: string;
    }) => Promise<ModelEndpointInfo>;
    syncModelEndpoints: (overrides: Record<string, ModelEndpointMode>) => void;
    reloadHost: () => Promise<void>;
    start(): void;
    dispose(): Promise<void>;
};
