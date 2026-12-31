export declare function createHistoryHooks(): {
    http(event: {
        model: {
            providerID: string;
        };
        request: Request;
        sessionID?: string;
    }): Promise<void>;
    handshake(event: {
        sessionID: string;
        model: {
            providerID: string;
        };
        headers: Record<string, string>;
    }): void;
};
export declare function limitSocketHistory(event: {
    model: {
        providerID: string;
    };
    frame: string;
}): void;
