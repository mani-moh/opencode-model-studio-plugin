export declare const CHAT_PACKAGE = "@opencode/ai/providers/openai-compatible";
export declare const RESPONSES_PACKAGE = "@opencode/ai/providers/openai-compatible/responses";
export type EndpointProtocol = "responses" | "chat-completions" | "anthropic-messages";
export type ModelEndpointMode = EndpointProtocol | "auto" | "provider-default";
export interface ModelEndpointInfo {
    readonly mode: ModelEndpointMode;
    readonly effective: EndpointProtocol | null;
    readonly detected: EndpointProtocol | null;
    readonly source: "manual" | "configured" | "metadata" | "provider";
    readonly editable: boolean;
    readonly supportsAnthropic?: boolean;
}
export declare function isEndpointMode(value: unknown): value is ModelEndpointMode;
export declare function packageProtocol(pkg: unknown): EndpointProtocol | undefined;
export declare function protocolPackage(protocol: EndpointProtocol): string | undefined;
/** Only fixed tokens/paths are evidence; remote URLs and package names never become executable settings. */
export declare function detectEndpoint(metadata: unknown): EndpointProtocol | undefined;
