export type WebTaskConnector = (site: string, action: string, assignment?: string, answer?: string) => Promise<unknown>;
/**
 * Starts only when app-specific 256-bit secrets are supplied to the OpenCode
 * server's environment. This listener always binds loopback; never reverse
 * proxy it onto a public network without configuring verified OAuth first.
 */
export declare function startWebTaskMcp(dispatch: WebTaskConnector, env?: NodeJS.ProcessEnv): Promise<{
    sites: ("gemini" | "muse")[];
    port: number;
    close(): Promise<void>;
} | undefined>;
export declare function receiverForLocation(directory: string, workspaceID: string | undefined, dispatch: WebTaskConnector): Promise<{
    sites: ("gemini" | "muse")[];
    port: number;
    close(): Promise<void>;
} | undefined>;
