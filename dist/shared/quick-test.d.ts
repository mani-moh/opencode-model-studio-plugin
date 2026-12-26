import type { QuickTestDiagnostic, QuickTestFailure, QuickTestInput, QuickTestRecord } from "./types.js";
export declare const ERROR_LABELS: string[];
export declare const ERROR_HINTS: string[];
export declare const FAILURE_LIMIT = 5;
export declare function projectDiagnostic(raw: Record<string, unknown>): QuickTestDiagnostic;
export declare function failureOf(record: QuickTestRecord, diagnostic?: QuickTestDiagnostic): QuickTestFailure;
export declare function describeFailure(failure: QuickTestFailure): {
    checkedAt: number;
    title: string;
    detail: string;
    action: string;
    facts: string[];
};
export declare function summarizeQuickTest(target: Pick<QuickTestRecord, "providerID" | "modelID">, response: any, started: number): QuickTestInput;
