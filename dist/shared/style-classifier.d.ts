export declare const STYLE_PROBE_VERSION = "style-v1";
export declare const STYLE_VECTOR_DIM = 256;
export type StyleProbeId = "choices" | "explain" | "code" | "identity" | "logic" | "json";
export interface StyleProbe {
    readonly id: StyleProbeId;
    readonly prompt: string;
    readonly weight: number;
}
/**
 * Six short, orthogonal chat-API probes (~1-5s each, no logprobs or system-prompt override).
 * Identity has half weight so a spoofed system prompt cannot override stylistic/behavioural evidence.
 */
export declare const STYLE_PROBES: readonly StyleProbe[];
export type StyleProbeResponses = Partial<Record<StyleProbeId, string>>;
export interface StyleTemplate {
    readonly id: string;
    readonly displayName: string;
    readonly family: string | null;
    readonly providerSource: string;
    readonly probeVersion: string;
    readonly sampleCount: number;
    readonly vector: readonly number[];
    readonly intraSim?: number | null;
    readonly capturedAt: number;
    readonly signals?: StyleSignals;
}
export interface StyleSignals {
    readonly jsonRawValid: boolean;
    readonly jsonFenced: boolean;
    readonly usesLatex: boolean;
    readonly usesCodeFence: boolean;
    readonly usesTypeHints: boolean;
    readonly choicesSample?: string;
    readonly identitySample?: string;
    readonly claimedFamily?: string | null;
}
export interface StyleCandidate {
    readonly id: string;
    readonly displayName: string;
    readonly family: string | null;
    readonly similarity: number;
    readonly probability: number;
    readonly providerSource: string;
}
export type StyleDecision = "match" | "mismatch" | "unknown_model" | "low_confidence" | "failed";
export interface StyleClassificationResult {
    readonly probeVersion: string;
    readonly decision: StyleDecision;
    readonly topModel: string | null;
    readonly topDisplayName: string | null;
    readonly topSimilarity: number | null;
    readonly topProbability: number | null;
    readonly claimedSimilarity: number | null;
    readonly claimedInBank: boolean;
    readonly margin: number | null;
    readonly probesAnswered: number;
    readonly probesTotal: number;
    readonly matches: readonly StyleCandidate[];
    readonly signals: StyleSignals;
    readonly vector: readonly number[];
    readonly durationMs?: number;
    readonly checkedAt: number;
    readonly errorMessage?: string;
}
export declare const STYLE_THRESHOLDS: {
    readonly unknownFloor: 0.42;
    readonly matchMin: 0.56;
    readonly mismatchMin: 0.58;
    readonly openSetMismatchMin: 0.72;
    readonly mismatchMargin: 0.04;
    readonly softmaxTemp: 12;
};
export declare function normalizeModelKey(id: string): string;
export declare function shortModelSlug(id: string): string;
export declare function extractStyleSignals(responses: StyleProbeResponses): StyleSignals;
export declare function extractStyleVector(responses: StyleProbeResponses): number[];
export declare function cosineSimilarity(a: readonly number[], b: readonly number[]): number;
export declare function mergeStyleTemplate(existing: StyleTemplate | undefined, incoming: {
    readonly id: string;
    readonly displayName: string;
    readonly family?: string | null;
    readonly providerSource: string;
    readonly vector: readonly number[];
    readonly signals?: StyleSignals;
    readonly capturedAt?: number;
}): StyleTemplate;
export declare function classifyStyleResponses(claimedModel: {
    readonly id: string;
    readonly name?: string;
}, responses: StyleProbeResponses, bank: readonly StyleTemplate[], options?: {
    readonly durationMs?: number;
    readonly checkedAt?: number;
}): StyleClassificationResult;
