import type { VerificationRecord } from '../shared/types.js';
export declare function boundedText(response: Response, limit?: number): Promise<string>;
type Target = {
    providerID: string;
    id?: string;
    modelID?: string;
    variant?: string;
};
type Request = {
    model: Target;
    prompt: string;
    verification?: {
        routeFingerprint: string;
        probe: string;
        requestID?: string;
    };
    maxOutputTokens?: number;
};
export declare function verificationTransport(ctx: any, lifetime: AbortSignal): {
    route: (target: Target) => Promise<{
        ok: true;
        endpoint: string;
        routeFingerprint: string;
        diagnostics: boolean;
        credentialLabel: string;
    } | {
        ok: false;
        message: string;
    }>;
    reviewRoutes: (records: Record<string, VerificationRecord>) => Promise<{
        [x: string]: VerificationRecord;
    }>;
    generate: (input: Request, parent?: AbortSignal) => Promise<{
        ok: false;
        error: {
            retryAfterMs?: number | undefined;
            status?: number | undefined;
            hint: string;
        };
    } | {
        ok: boolean;
        text: string;
        metrics: {
            outputLimitApplied: boolean;
        };
    } | {
        metrics: {
            tokensPerSecond?: number | undefined;
            elapsedMs: number;
            tokenCountSource: string;
            outputLimitApplied?: undefined;
        };
        ok: true;
        text: string;
    }>;
    cancel: (id: string) => {
        ok: boolean;
    };
};
export {};
