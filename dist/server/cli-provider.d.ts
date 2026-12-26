import type { LanguageModelV3 } from "@ai-sdk/provider";
import type { CliEndpointMode, CliEndpointStatus } from "../shared/endpoints.js";
export declare function createCliStatusReader(): () => Promise<Record<CliEndpointMode, CliEndpointStatus>>;
export declare function createCliLanguageModel(mode: CliEndpointMode, modelId: string, lifetime?: AbortSignal, timeoutMs?: number): LanguageModelV3;
