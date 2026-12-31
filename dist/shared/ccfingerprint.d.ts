import { BUNDLED_CCFP_DATASET, type CcfpCheckRule, type CcfpDataset, type CcfpIdentityProfile } from "./ccfingerprint-data.js";
export { BUNDLED_CCFP_DATASET, type CcfpDataset, type CcfpIdentityProfile };
export declare const CCFP_DATASET_URL = "https://raw.githubusercontent.com/HoneyMeta/ccfingerprint/main/src/dataset.json";
export type CcfpDecision = "match" | "mismatch" | "degraded" | "unknown" | "failed";
export interface CcfpSelectedProbe {
    readonly id: string;
    readonly kind: "self_declare" | "knowledge" | "capability";
    readonly prompt: string;
    readonly date?: string;
    readonly tier?: number;
    readonly weight?: number;
    readonly check?: CcfpCheckRule;
}
export interface CcfpProbeOutcome {
    readonly id: string;
    readonly kind: "self_declare" | "knowledge" | "capability";
    readonly passed: boolean | null;
    readonly date?: string;
    readonly tier?: number;
}
export interface CcfpResult {
    readonly decision: CcfpDecision;
    readonly datasetVersion: string;
    readonly datasetUpdated: string;
    readonly claimedIdentity: string | null;
    readonly declaredIdentity: string | null;
    readonly estimatedCutoff: string | null;
    readonly capabilityScore: number | null;
    readonly capabilityPassed: number;
    readonly capabilityTotal: number;
    readonly knowledgePassed: number;
    readonly knowledgeTotal: number;
    readonly probesAnswered: number;
    readonly probesTotal: number;
    readonly reasons: readonly string[];
    readonly outcomes?: readonly CcfpProbeOutcome[];
    readonly durationMs?: number;
    readonly checkedAt: number;
    readonly errorMessage?: string;
}
export declare function validateCcfpDataset(raw: unknown): CcfpDataset | null;
export declare function matchCcfpIdentity(text: string, dataset: CcfpDataset): CcfpIdentityProfile | null;
export declare function evaluateCcfpCheck(rawAnswer: string, check: CcfpCheckRule): boolean;
/**
 * Select a fast, high-signal 8-probe suite from the CCFingerprint dataset:
 * - 1 self-declaration probe (model_id)
 * - 3 dated knowledge probes spanning 2024-10 -> 2026-02 -> latest 2026
 * - 4 tiered capability probes (1 Tier 1, 1 Tier 2, 2 Tier 3)
 */
export declare function selectCcfpProbes(dataset: CcfpDataset, expanded?: boolean): CcfpSelectedProbe[];
export declare function scoreCcfpResponses(claimedModelId: string, dataset: CcfpDataset, probes: readonly CcfpSelectedProbe[], responses: Record<string, string>, meta?: {
    readonly durationMs?: number;
    readonly checkedAt?: number;
    readonly firstError?: string;
}): CcfpResult;
