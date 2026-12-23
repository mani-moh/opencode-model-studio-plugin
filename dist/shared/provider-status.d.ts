import type { LoopbackBridgeStatus } from "./types.js";
export type ProviderHealthKind = "online" | "offline_unreachable" | "auth_required" | "quota_exhausted" | "normal";
export interface ProviderHealthInput {
    readonly id?: string;
    readonly baseURL?: string | null;
    readonly status?: string | null;
    readonly lastError?: string | null;
    readonly authSource?: string | null;
}
export interface ProviderHealthSummary {
    readonly kind: ProviderHealthKind;
    readonly badgeLabel: string | null;
    readonly badgeClass: string;
    readonly detail: string;
    readonly guidance: string | null;
    readonly isLoopback: boolean;
    readonly isProblem: boolean;
}
export declare function isLoopbackUrl(url: string | null | undefined): boolean;
export declare function classifyBridgeStatus(bridge: LoopbackBridgeStatus): ProviderHealthSummary;
export declare function classifyProviderHealth(provider: ProviderHealthInput | null | undefined, bridge?: LoopbackBridgeStatus | null): ProviderHealthSummary;
