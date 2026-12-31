export interface CcfpCheckRule {
    readonly all?: readonly (readonly string[])[];
    readonly any?: readonly string[];
    readonly month?: string;
    readonly numeric?: number;
    readonly exact?: string;
    readonly contains?: string;
    readonly reject?: readonly string[];
}
export interface CcfpSelfDeclareProbe {
    readonly id: string;
    readonly quick?: boolean;
    readonly prompt_zh: string;
    readonly prompt_en: string;
}
export interface CcfpKnowledgeProbe {
    readonly id: string;
    readonly quick?: boolean;
    readonly date: string;
    readonly prompt_zh: string;
    readonly prompt_en: string;
    readonly check: CcfpCheckRule;
}
export interface CcfpIdentityProfile {
    readonly pattern: string;
    readonly label: string;
    readonly released?: string;
    readonly cutoff?: string;
    readonly routes_to?: readonly string[];
}
export interface CcfpCapabilityProbe {
    readonly id: string;
    readonly quick?: boolean;
    readonly tier: number;
    readonly weight: number;
    readonly prompt_zh: string;
    readonly prompt_en: string;
    readonly check: CcfpCheckRule;
}
export interface CcfpDataset {
    readonly version: string;
    readonly updated: string;
    readonly self_declare: readonly CcfpSelfDeclareProbe[];
    readonly knowledge: readonly CcfpKnowledgeProbe[];
    readonly identities: readonly CcfpIdentityProfile[];
    readonly capability: readonly CcfpCapabilityProbe[];
}
export declare const BUNDLED_CCFP_DATASET: CcfpDataset;
