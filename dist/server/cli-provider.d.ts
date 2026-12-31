import { type ChildProcess } from "node:child_process";
import type { LanguageModelV3 } from "@ai-sdk/provider";
import type { CliEndpointMode, CliEndpointStatus } from "../shared/endpoints.js";
export declare function stopCliTree(proc: ChildProcess): void;
export declare function executable(mode: CliEndpointMode | "node"): string | undefined;
interface CliRouteConfig {
    readonly baseURL: string;
    readonly claudeBaseURL: string;
    readonly apiKey: string;
    readonly headers?: Readonly<Record<string, string>>;
}
export interface CliUpstreamConfig {
    readonly baseURL: string;
    readonly apiKey: string;
    readonly headers?: Readonly<Record<string, string>>;
}
export declare function resolveProviderSecret(value: unknown): string | undefined;
export declare function makeRoute(baseURL: string, apiKey: string, headers?: unknown): CliRouteConfig;
export declare function createCliStatusReader(): () => Promise<Record<CliEndpointMode, CliEndpointStatus>>;
export declare function createCliLanguageModel(mode: Exclude<CliEndpointMode, "codex-acp">, modelId: string, lifetime?: AbortSignal, timeoutMs?: number, upstream?: CliUpstreamConfig | (() => Promise<CliUpstreamConfig | undefined>)): LanguageModelV3;
export {};
