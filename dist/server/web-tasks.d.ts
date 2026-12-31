import { type WebTask } from '../shared/web-tasks.js';
import type { StorageBackendLike } from './storage.js';
export declare function createWebTasks(storage: StorageBackendLike | undefined, directory: string, workspaceID?: string, now?: () => number): {
    rpc: (input: unknown, enabledSites?: readonly string[]) => Promise<{
        id: string;
        site: "claude" | "gemini" | "deepseek" | "qwen" | "muse" | "mistral" | "grok" | "aistudio" | "chatgpt" | "perplexity" | "poe" | "copilot" | "huggingface" | "notebooklm" | "you" | "phind" | "other";
        title: string;
        status: string;
    } | {
        tasks: WebTask[] | {
            id: string;
            site: "claude" | "gemini" | "deepseek" | "qwen" | "muse" | "mistral" | "grok" | "aistudio" | "chatgpt" | "perplexity" | "poe" | "copilot" | "huggingface" | "notebooklm" | "you" | "phind" | "other";
            title: string;
            status: string;
        }[];
    } | {
        answer: string | undefined;
        warning: string;
        id: string;
        site: "claude" | "gemini" | "deepseek" | "qwen" | "muse" | "mistral" | "grok" | "aistudio" | "chatgpt" | "perplexity" | "poe" | "copilot" | "huggingface" | "notebooklm" | "you" | "phind" | "other";
        title: string;
        status: string;
        tasks?: undefined;
    }>;
    connector(site: string, action: string, assignment?: string, answer?: string): Promise<{
        tasks: {
            assignment: string;
            title: string;
        }[];
        assignment?: undefined;
        title?: undefined;
        prompt?: undefined;
        status?: undefined;
    } | {
        assignment: string | undefined;
        title: string;
        prompt: string;
        tasks?: undefined;
        status?: undefined;
    } | {
        status: string;
        tasks?: undefined;
        assignment?: undefined;
        title?: undefined;
        prompt?: undefined;
    }>;
    tool: {
        name: string;
        description: string;
        input: {
            properties: {
                context: {
                    type: string;
                    additionalProperties: boolean;
                    properties: {
                        summary: {
                            type: string;
                            maxLength: number;
                            minLength: number;
                        };
                        constraints: {
                            type: string;
                            maxLength: number;
                            minLength: number;
                        };
                        expectedOutput: {
                            type: string;
                            maxLength: number;
                            minLength: number;
                        };
                        excerpts: {
                            type: string;
                            maxItems: number;
                            items: {
                                type: string;
                                additionalProperties: boolean;
                                properties: {
                                    path: {
                                        type: string;
                                        maxLength: number;
                                        minLength: number;
                                    };
                                    text: {
                                        type: string;
                                        maxLength: number;
                                        minLength: number;
                                    };
                                };
                                required: string[];
                            };
                        };
                    };
                };
                automation: {
                    type: string;
                    enum: string[];
                };
                site: {
                    type: string;
                    enum: ("claude" | "gemini" | "deepseek" | "qwen" | "muse" | "mistral" | "grok" | "aistudio" | "chatgpt" | "perplexity" | "poe" | "copilot" | "huggingface" | "notebooklm" | "you" | "phind" | "other")[];
                };
                title: {
                    type: string;
                    maxLength: number;
                    minLength: number;
                };
                prompt: {
                    type: string;
                    maxLength: number;
                    minLength: number;
                };
                id: {
                    type: string;
                    maxLength: number;
                    minLength: number;
                };
                action: {
                    type: string;
                    enum: string[];
                };
            };
            type: string;
            required: string[];
            additionalProperties: boolean;
        };
        execute(input: unknown): Promise<{
            content: string;
        }>;
    };
};
