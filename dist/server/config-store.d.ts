import type { ConfigScope } from "../shared/types.js";
import { SafeError } from "./secure.js";
export declare const CONFIG_NAMES: readonly ["opencode.jsonc", "opencode.json"];
export declare class ConfigError extends SafeError {
    constructor(message: string, code: string);
}
export type ConfigTarget = {
    readonly scope: "global";
} | {
    readonly scope: "project";
    readonly directory: string;
};
export declare function globalConfigDir(): string;
export declare function resolveConfigPath(target: ConfigTarget): Promise<{
    readonly path: string;
    readonly exists: boolean;
}>;
export declare function parseConfig(text: string, file: string): Record<string, unknown>;
export declare function readConfigInfo(target: ConfigTarget): Promise<{
    readonly path: string | null;
    readonly providers: Record<string, Record<string, unknown>>;
    readonly defaultModel: string | null;
}>;
export declare function readProviders(target: ConfigTarget): Promise<Record<string, Record<string, unknown>>>;
export declare function persistProvider(targetSpec: ConfigTarget, providerID: string, provider: {
    readonly name?: string;
    readonly package: string;
    readonly baseURL: string;
}, options?: {
    readonly overwrite?: boolean;
    readonly signal?: AbortSignal;
    readonly expect?: {
        readonly entry: unknown;
    };
    readonly beforeReplace?: () => Promise<void>;
    readonly lockTimeout?: number;
}): Promise<{
    readonly path: string;
    readonly created: boolean;
    readonly replaced: boolean;
}>;
export declare function removeProviderFromConfig(targetSpec: ConfigTarget, providerID: string, options?: {
    readonly signal?: AbortSignal;
    readonly lockTimeout?: number;
}): Promise<{
    readonly path: string;
    readonly cleanedDiscover: boolean;
}>;
export declare function scopeTarget(scope: ConfigScope, directory?: string): ConfigTarget;
