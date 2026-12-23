export declare function limitHttpHistory(event: {
    model: {
        providerID: string;
    };
    request: Request;
}): Promise<void>;
export declare function limitSocketHistory(event: {
    model: {
        providerID: string;
    };
    frame: string;
}): void;
