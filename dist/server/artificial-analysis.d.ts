import type { AAModelRecord, AAResponse } from "../shared/types.js";
export declare const analysisIntegration = "local-model-info-artificial-analysis";
export declare function normalizeAA(body: unknown): AAModelRecord[];
export interface AnalysisContextLike {
    readonly integration?: {
        readonly connection?: {
            readonly active: (id: string) => Promise<unknown>;
            readonly resolve: (conn: never) => Promise<{
                readonly type?: string;
                readonly key?: string;
            } | undefined>;
        };
        readonly connect?: {
            readonly key: (input: {
                readonly integrationID: string;
                readonly key: string;
            }) => Promise<void>;
        };
    };
}
export declare function createAnalysis(ctx: AnalysisContextLike): {
    get: (input?: {
        readonly refresh?: boolean;
        readonly pro?: boolean;
        readonly catalogOnly?: boolean;
    }, signal?: AbortSignal) => Promise<AAResponse>;
    connect(key: string): Promise<{
        readonly connected: boolean;
        readonly status?: string;
    }>;
};
