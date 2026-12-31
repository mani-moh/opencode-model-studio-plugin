import type { ProviderApiKeyHealth, ProviderApiKeySummary, ProviderKeyRotationMode, QuickTestRecord, SettingsUpdatePatch, StudioSettings, StyleTemplate, VerificationRecord } from "../shared/types.js";
import { type ModelEndpointMode } from "../shared/endpoints.js";
export interface StorageBackendLike {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<void>;
    remove?(key: string): Promise<void>;
}
export interface PluginOptionsSnapshot {
    readonly displayStyle: "slug" | "name";
    readonly providers: Record<string, {
        readonly discover?: boolean;
        readonly displayStyle?: "slug" | "name";
    }>;
    readonly agentOrigins: string[];
}
export declare function parseOptions(raw: unknown): PluginOptionsSnapshot;
export declare function defaultSettings(options: PluginOptionsSnapshot): StudioSettings;
export declare function parseEnvRef(value: unknown): string | null;
export declare function maskApiKey(raw: string): string;
export declare class StudioStore {
    private readonly backend;
    private readonly defaults;
    private settingsCache;
    private verificationCache;
    private styleBankCache;
    private providerKeysCache;
    private writeQueue;
    constructor(backend: StorageBackendLike | undefined, options: PluginOptionsSnapshot);
    private serialize;
    getSettings(): Promise<StudioSettings>;
    updateSettings(patch: SettingsUpdatePatch): Promise<StudioSettings>;
    setProviderDiscoverOverride(providerID: string, discover: boolean | undefined): Promise<StudioSettings>;
    getModelEndpoints(): Promise<Record<string, ModelEndpointMode>>;
    setModelEndpoint(ref: string, mode: ModelEndpointMode): Promise<Record<string, ModelEndpointMode>>;
    listQuickTests(): Promise<Record<string, QuickTestRecord>>;
    saveQuickTest(input: unknown): Promise<QuickTestRecord>;
    listVerifications(): Promise<Record<string, VerificationRecord>>;
    private pruneAndPersist;
    saveVerification(ref: string, entry: Partial<VerificationRecord>): Promise<VerificationRecord>;
    importVerifications(incoming: Record<string, Partial<VerificationRecord>>): Promise<{
        readonly imported: number;
        readonly total: number;
    }>;
    clearVerifications(ref?: string): Promise<void>;
    private loadUserStyleBank;
    listStyleBank(): Promise<StyleTemplate[]>;
    enrollStyleTemplate(input: {
        readonly id: string;
        readonly displayName?: string;
        readonly family?: string | null;
        readonly providerSource: string;
        readonly vector: readonly number[];
        readonly signals?: StyleTemplate["signals"];
    }): Promise<{
        readonly template: StyleTemplate;
        readonly bank: StyleTemplate[];
    }>;
    removeStyleTemplate(id: string): Promise<StyleTemplate[]>;
    private loadProviderKeysRaw;
    private persistProviderKeys;
    listProviderKeys(): Promise<Record<string, {
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
    }>>;
    resolveProviderKey(providerID: string, keyId: string): Promise<string | null>;
    recordProviderKeyHealth(providerID: string, keyId: string, health: ProviderApiKeyHealth): Promise<void>;
    private buildSlot;
    addProviderKey(providerID: string, input: {
        readonly label: string;
        readonly apiKey: string;
        readonly activate?: boolean;
    }, existingActiveKey?: string): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
        readonly activeKeyValue: string | null;
    }>;
    /**
     * Adopt the credential currently used by OpenCode without requiring the user
     * to re-enter it. This keeps the provider editor and the host credential
     * store in sync while preserving any previously named keys.
     */
    ensureProviderKey(providerID: string, apiKey: string, label?: string): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
    }>;
    importProviderKeys(providerID: string, entries: ReadonlyArray<{
        readonly label: string;
        readonly apiKey: string;
    }>, activateFirst?: boolean, existingActiveKey?: string): Promise<{
        readonly imported: number;
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
        readonly activeKeyValue: string | null;
    }>;
    setProviderKeyPolicy(providerID: string, rotation: ProviderKeyRotationMode): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
    }>;
    rotateProviderKey(providerID: string, options?: {
        readonly reason?: "manual" | "rate_limited" | "billing_required" | "auth_failed";
        readonly cooldownSeconds?: number;
    }): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
        readonly selectedKeyValue: string;
        readonly selectedLabel: string;
    }>;
    selectProviderKey(providerID: string, keyId: string, existingActiveKey?: string): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
        readonly selectedKeyValue: string;
    }>;
    removeProviderKey(providerID: string, keyId: string): Promise<{
        readonly activeApiKeyId: string | null;
        readonly keyRotation: ProviderKeyRotationMode;
        readonly apiKeys: ProviderApiKeySummary[];
        readonly nextActiveKeyValue: string | null;
        readonly removedWasActive: boolean;
    }>;
}
