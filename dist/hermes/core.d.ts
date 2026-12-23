import { type ModelEndpointInfo } from "../shared/endpoints.js";
type JsonRecord = Record<string, any>;
export interface CoreJob {
    readonly method: string;
    readonly input: JsonRecord;
    readonly state?: JsonRecord;
    readonly models?: JsonRecord[];
    readonly providers?: JsonRecord[];
    readonly credential?: string;
    readonly secrets?: string[];
    readonly defaultModel?: string;
}
export declare function validateStudioInput(value: unknown, schema: JsonRecord): void;
export declare function resolveEndpoint(input: JsonRecord, preferences?: JsonRecord): ModelEndpointInfo;
export declare function runStudioCore(job: CoreJob): Promise<{
    result: any;
    state: JsonRecord;
}>;
export {};
