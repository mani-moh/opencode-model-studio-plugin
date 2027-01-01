export declare const CHAT_PACKAGE = "@opencode/ai/providers/openai-compatible";
export declare const RESPONSES_PACKAGE = "@opencode/ai/providers/openai-compatible/responses";
export declare const CODEX_CLI_PACKAGE = "aisdk:@hermes-model-studio/codex-cli";
export declare const CODEX_ACP_PACKAGE = "aisdk:@hermes-model-studio/codex-acp";
export declare const CLAUDE_CLI_PACKAGE = "aisdk:@hermes-model-studio/claude-cli";
export type EndpointProtocol = "responses" | "chat-completions" | "anthropic-messages";
export type CliEndpointMode = "codex-cli" | "codex-acp" | "claude-cli";
export type EndpointEffective = EndpointProtocol | CliEndpointMode;
export type ModelEndpointMode = EndpointProtocol | "auto" | "provider-default" | CliEndpointMode;
export type CliAvailabilityStatus = "ready" | "unauthenticated" | "unavailable" | "unknown";
export interface CliEndpointStatus {
    readonly available: boolean;
    readonly authenticated: boolean | null;
    readonly status: CliAvailabilityStatus;
}
export interface ModelEndpointInfo {
    readonly mode: ModelEndpointMode;
    readonly effective: EndpointEffective | null;
    readonly detected: EndpointProtocol | null;
    readonly source: "manual" | "configured" | "metadata" | "provider";
    readonly editable: boolean;
    readonly supportsCli?: boolean;
    /** Codex may route through either OpenAI-compatible package; upstream Responses support can be unknown. */
    readonly supportsCodexCli?: boolean;
    readonly supportsCodexAcp?: boolean;
    readonly codexResponsesAdvertised?: boolean;
    readonly cli?: Partial<Record<CliEndpointMode, CliEndpointStatus>>;
    readonly supportsAnthropic?: boolean;
}
export declare function isEndpointMode(value: unknown): value is ModelEndpointMode;
export declare function isCliEndpointMode(value: unknown): value is CliEndpointMode;
export declare function cliEndpointPackage(mode: CliEndpointMode): string;
export declare function packageCliMode(pkg: unknown): CliEndpointMode | undefined;
export declare function packageProtocol(pkg: unknown): EndpointProtocol | undefined;
export declare function protocolPackage(protocol: EndpointProtocol): string | undefined;
/** Only fixed tokens/paths are evidence; remote URLs and package names never become executable settings. */
export declare function detectEndpoint(metadata: unknown): EndpointProtocol | undefined;
