/** Public information only. Neither provider settings nor model requests enter this client. */
export declare function publicEvidence(input: {
    host?: string;
    free?: boolean;
}, parent?: AbortSignal): Promise<{
    status: string;
    items: any;
}>;
