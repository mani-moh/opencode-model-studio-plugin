import type { AAMatchResult, AAModelRecord, CatalogModel, EnrichedModel, ExplorerFilters, ModelMetrics, TaskPreset, VerificationRecord, WorkloadConfig } from "./types.js";
export declare const DEFAULT_BENCHMARK = "artificial_analysis_intelligence_index";
export declare const modelRef: (model: {
    readonly providerID: string;
    readonly id: string;
}) => string;
interface IdentityProfile {
    readonly tokens: Set<string>;
    readonly numbers: Set<string>;
    readonly numberSig: string;
    readonly dates: Set<string>;
    readonly variants: Set<string>;
    readonly family: string | null;
}
type BenchmarkRow = NonNullable<EnrichedModel["externalBenchmark"]>;
export declare function indexBenchmarkRows(rows: readonly BenchmarkRow[]): (model: Pick<CatalogModel, "id" | "providerID">) => BenchmarkRow | undefined;
export declare const verifiedIdentityAliases: ReadonlyMap<string, string>;
interface CandidateEntry {
    readonly record: AAModelRecord;
    readonly profiles: IdentityProfile[];
    readonly slugProfile: IdentityProfile;
    readonly recordMMDD: string | null;
    readonly releaseCompact: string | null;
}
export interface AAIndex {
    readonly exact: Map<string, Set<AAModelRecord>>;
    readonly byId: Map<string, AAModelRecord[]>;
    readonly byNumbers: Map<string, CandidateEntry[]>;
    readonly entries: Map<AAModelRecord, CandidateEntry>;
}
export declare function buildAAIndex(records: readonly AAModelRecord[]): AAIndex;
export declare function matchAnalysis(model: Pick<CatalogModel, "id" | "metadata"> & {
    providerID?: string;
}, records: readonly AAModelRecord[], precomputed?: AAIndex): AAMatchResult | null;
export declare function metrics(model: {
    readonly price?: {
        readonly input?: number | null;
        readonly output?: number | null;
        readonly currency?: string | null;
    };
    readonly analysis?: AAModelRecord;
    readonly externalBenchmark?: BenchmarkRow;
}, workload?: WorkloadConfig, benchmark?: string): ModelMetrics;
export type RatingTier = "S" | "A" | "B" | "C" | "D";
export declare function ratingTierFromPercentile(percentile: number): RatingTier;
export declare function formatBenchmarkLabel(key: string): string;
export declare function benchmarkRatings(model: {
    readonly analysis?: AAModelRecord;
}): Array<{
    readonly key: string;
    readonly label: string;
    readonly score: number;
}>;
export declare function rankModels<T extends EnrichedModel>(models: readonly T[], benchmark?: string, scoreOrder?: "high" | "low"): Array<T & {
    readonly rank: number | null;
    readonly rankTotal: number;
    readonly percentile: number | null;
    readonly ratingTier: RatingTier | null;
}>;
export declare function capabilities(model: {
    readonly metadata?: Record<string, unknown> | null;
    readonly analysis?: AAModelRecord;
    readonly capabilities?: {
        readonly tools?: boolean;
        readonly reasoning?: boolean;
        readonly image?: boolean;
        readonly input?: Record<string, unknown> | unknown[];
    };
}): {
    tools: boolean;
    image: boolean;
    reasoning: boolean;
    open: boolean;
};
export declare function filterModels<T extends EnrichedModel>(models: readonly T[], filters?: ExplorerFilters, favorites?: readonly string[], workload?: WorkloadConfig, verifications?: Readonly<Record<string, VerificationRecord>>): T[];
export declare function toCSV(models: readonly EnrichedModel[], workload?: WorkloadConfig, benchmark?: string): string;
/**
 * Composite task-aware score (0-100) computed strictly from measured AA/price metrics.
 * Returns null when the preset's primary measured metric is absent (never fabricates defaults).
 */
export declare function applyTaskScoring<T extends EnrichedModel>(models: readonly T[], preset: TaskPreset | null | undefined, workload?: WorkloadConfig): Array<T & {
    readonly smartScore: number | null;
}>;
/**
 * Flags models on the non-dominated (taskCost asc, score desc) Pareto frontier.
 * Models missing either a measured score or a measured cost in the active currency are not flagged.
 */
export declare function computeParetoFrontier<T extends EnrichedModel>(models: readonly T[], workload?: WorkloadConfig, benchmark?: string): Array<T & {
    readonly isParetoOptimal: boolean;
}>;
export interface CanonicalModelGroup<T extends EnrichedModel = EnrichedModel> {
    readonly key: string;
    readonly representative: T;
    readonly routes: readonly T[];
    readonly providerCount: number;
    readonly minTaskCost: number | null;
}
export declare function canonicalModelGroupKey(model: Pick<EnrichedModel, "id" | "analysis">): string;
/**
 * Groups filtered models sharing the same canonical identity across providers,
 * selecting the best route (verified match > lowest taskCost > highest speed > provider order).
 */
export declare function groupModelsByCanonical<T extends EnrichedModel>(models: readonly T[], workload?: WorkloadConfig, benchmark?: string, verifications?: Readonly<Record<string, VerificationRecord>>): Array<CanonicalModelGroup<T>>;
export interface UnmatchedModelGroup {
    readonly key: string;
    readonly displayId: string;
    readonly providerCount: number;
    readonly models: ReadonlyArray<{
        readonly providerID: string;
        readonly id: string;
        readonly name: string;
    }>;
}
/**
 * Collects all AA-unmatched catalog models grouped by normalized bare ID,
 * ordered by number of affected providers descending for bulk AA pinning.
 */
export declare function collectUnmatchedGroups(models: readonly EnrichedModel[]): UnmatchedModelGroup[];
export {};
