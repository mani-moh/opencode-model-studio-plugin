export interface ModelLimits {
    context?: number;
    input?: number;
    output?: number;
}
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
