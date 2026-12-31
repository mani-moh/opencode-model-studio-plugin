import type { LanguageModelV3 } from "@ai-sdk/provider";
import { type CliUpstreamConfig } from "./cli-provider.js";
export interface CodexAcpLaunchOverride {
    /** Test seam for a local ACP fixture; production callers omit it. */
    readonly command: string;
    readonly args?: readonly string[];
}
export declare function createCodexAcpLanguageModel(modelId: string, lifetime?: AbortSignal, upstream?: CliUpstreamConfig | (() => Promise<CliUpstreamConfig | undefined>), timeoutMs?: number, launchOverride?: CodexAcpLaunchOverride): LanguageModelV3;
