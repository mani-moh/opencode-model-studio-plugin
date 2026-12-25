export declare function stringArray(value: unknown): string[];
export declare function verificationMatches(value: unknown): {
    label: string;
    probability?: number | null;
}[];
export declare function styleMatches(value: unknown): {
    displayName: string;
    similarity: number;
}[];
