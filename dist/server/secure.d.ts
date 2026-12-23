export declare const PROVIDER_ID_RE: RegExp;
export declare function validateProviderId(providerID: string): string | null;
export declare function legacyEnvName(providerID: string): string;
export type BaseUrlCheckResult = {
    readonly ok: true;
    readonly url: URL;
} | {
    readonly ok: false;
    readonly message: string;
};
/**
 * Policy for base URLs supplied through add/edit provider (before any network request
 * or config write): absolute http(s), no embedded user/password, no query string,
 * no fragment, and bounded length. Credentials belong in the credential store.
 */
export declare function checkBaseURL(raw: string): BaseUrlCheckResult;
export declare function isHttpUrl(raw: string): boolean;
export declare function originOf(raw: string | undefined): string | undefined;
export declare function displayURL(raw: string): string;
export declare function urlSecrets(raw: string): string[];
export declare function fingerprint(secret: string | undefined): string;
export declare function redact(message: string, secrets?: readonly string[]): string;
export declare function containsSecret(value: string, secrets: readonly string[]): boolean;
export declare class SafeError extends Error {
    readonly code: string;
    constructor(message: string, code?: string);
}
export declare class CancelledError extends SafeError {
    constructor(message?: string);
}
export declare function safeMessage(error: unknown, secrets?: readonly string[]): string;
