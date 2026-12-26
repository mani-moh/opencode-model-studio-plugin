import type { CatalogModel, TokenLimits } from "../shared/types.js";
export interface ModelLimits {
    context?: number;
    input?: number;
    output?: number;
}
export declare function overrideLimits(base: ModelLimits, provider?: TokenLimits, specific?: TokenLimits, tier?: number): ModelLimits;
export declare function applyCatalogLimits<T extends Pick<CatalogModel, "providerID" | "id" | "limit">>(model: T, overrides?: Record<string, TokenLimits>, tier?: number): T;
export declare function readLimits(raw: unknown): ModelLimits;
export declare function resolveLimits(...sources: ModelLimits[]): {
    output: number;
    input?: number | undefined;
    context: number;
};
export declare function tierBudget(id: string, providerID?: string, baseURL?: string): number | undefined;
export declare function cappedLimits(tier: number | undefined, ...sources: ModelLimits[]): {
    output: number;
    input?: number | undefined;
    context: number;
};
