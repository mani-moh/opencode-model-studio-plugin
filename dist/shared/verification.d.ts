import type { CatalogModel, VerificationMatch, VerificationMismatch, VerificationRecord, VerificationMethod, VerificationEvidence } from "./types.js";
export declare function isConfigZeroUnverified(model: Pick<CatalogModel, "id" | "price">): boolean;
/**
 * Only treats models as confirmed free when the provider API explicitly reports
 * zero input and output prices, or the model ID explicitly carries a `:free` /
 * `-free` tier suffix. Config/discovery `$0` defaults are excluded.
 */
export declare function isConfirmedFreeModel(model: Pick<CatalogModel, "id" | "price">): boolean;
export declare function normalizedSlug(value: string | null | undefined): string;
export declare function validSamples(value: unknown): value is NonNullable<VerificationEvidence['samples']>;
export declare function extractModelFamily(value: string | null | undefined): string | null;
export declare function classifyVerificationMismatch(model: {
    readonly id: string;
    readonly name?: string;
    readonly metadata?: Record<string, unknown> | null;
}, topMatch: VerificationMatch | null | undefined, decision: string | null | undefined, covered?: boolean): VerificationMismatch;
/** A detector score is conditional on the bank. Require independent corroboration for green. */
export declare function verificationVerdict(record: VerificationRecord): {
    kind: "exact" | "mismatch" | "failed" | "unavailable" | "family" | "inconsistent" | "ambiguous" | "insufficient" | "downgrade" | "degraded" | "historical" | "preparation";
    label: "Strong exact match" | "Family match only" | "Ambiguous versions" | "Reference unavailable" | "Insufficient evidence" | "Possible downgrade" | "Inconsistent rounds" | "Cross-family mismatch" | "Capability discrepancy" | "Verification failed" | "Historical route evidence" | "Check did not start";
    tone: "warn" | "success" | "danger";
};
/** Upper bound on probe dispatches including retries, and indicative token budgets. */
export declare function verificationBudget(method: VerificationMethod, contextChars?: number, contextSteps?: number): {
    requests: number;
    inputTokens: number;
    outputTokens: number;
};
export declare function monitorCanContinue(record: VerificationRecord): boolean;
