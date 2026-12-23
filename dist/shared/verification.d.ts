import type { CatalogModel, VerificationMatch, VerificationMismatch } from "./types.js";
export declare function isConfigZeroUnverified(model: Pick<CatalogModel, "id" | "price">): boolean;
/**
 * Only treats models as confirmed free when the provider API explicitly reports
 * zero input and output prices, or the model ID explicitly carries a `:free` /
 * `-free` tier suffix. Config/discovery `$0` defaults are excluded.
 */
export declare function isConfirmedFreeModel(model: Pick<CatalogModel, "id" | "price">): boolean;
export declare function extractModelFamily(value: string | null | undefined): string | null;
export declare function classifyVerificationMismatch(model: {
    readonly id: string;
    readonly name?: string;
    readonly metadata?: Record<string, unknown> | null;
}, topMatch: VerificationMatch | null | undefined, decision: string | null | undefined): VerificationMismatch;
