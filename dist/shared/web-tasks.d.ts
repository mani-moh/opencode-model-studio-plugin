export declare const webApps: readonly [{
    readonly site: "gemini";
    readonly label: "Gemini app";
    readonly url: "https://gemini.google.com/app";
    readonly termsURL: "https://support.google.com/gemini/answer/16275805";
    readonly mode: "connector";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "muse";
    readonly label: "Meta Muse";
    readonly url: "https://muse.ai/";
    readonly termsURL: "https://platform.muse.ai/terms";
    readonly mode: "connector";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "aistudio";
    readonly label: "Google AI Studio";
    readonly url: "https://aistudio.google.com/";
    readonly termsURL: "https://ai.google.dev/gemini-api/terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "chatgpt";
    readonly label: "ChatGPT";
    readonly url: "https://chatgpt.com/";
    readonly termsURL: "https://openai.com/policies/terms-of-use";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "claude";
    readonly label: "Claude";
    readonly url: "https://claude.ai/new";
    readonly termsURL: "https://www.anthropic.com/legal/consumer-terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "perplexity";
    readonly label: "Perplexity";
    readonly url: "https://www.perplexity.ai/";
    readonly termsURL: "https://www.perplexity.ai/hub/legal/terms-of-service";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "poe";
    readonly label: "Poe";
    readonly url: "https://poe.com/";
    readonly termsURL: "https://poe.com/terms_of_use";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "copilot";
    readonly label: "Microsoft Copilot";
    readonly url: "https://copilot.microsoft.com/";
    readonly termsURL: "https://www.microsoft.com/servicesagreement";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "huggingface";
    readonly label: "HuggingChat";
    readonly url: "https://huggingface.co/chat/";
    readonly termsURL: "https://huggingface.co/terms-of-service";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "grok";
    readonly label: "Grok";
    readonly url: "https://grok.com/";
    readonly termsURL: "https://x.ai/legal/terms-of-service";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "deepseek";
    readonly label: "DeepSeek";
    readonly url: "https://chat.deepseek.com/";
    readonly termsURL: "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "mistral";
    readonly label: "Le Chat";
    readonly url: "https://chat.mistral.ai/chat";
    readonly termsURL: "https://mistral.ai/terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "qwen";
    readonly label: "Qwen Chat";
    readonly url: "https://chat.qwen.ai/";
    readonly termsURL: "https://qwen.ai/terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "notebooklm";
    readonly label: "NotebookLM";
    readonly url: "https://notebooklm.google.com/";
    readonly termsURL: "https://policies.google.com/terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "you";
    readonly label: "You.com";
    readonly url: "https://you.com/";
    readonly termsURL: "https://you.com/legal/terms-of-service";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "phind";
    readonly label: "Phind";
    readonly url: "https://www.phind.com/";
    readonly termsURL: "https://www.phind.com/terms";
    readonly mode: "manual";
    readonly automationPolicy: "experimental-submit";
}, {
    readonly site: "other";
    readonly label: "Other site (open manually)";
    readonly url: "";
    readonly termsURL: "";
    readonly mode: "manual";
    readonly automationPolicy: "manual-only";
}];
export type WebTask = {
    id: string;
    site: typeof webApps[number]['site'];
    title: string;
    prompt: string;
    answer?: string;
    approval?: {
        assignment: string;
        expires: number;
    };
    proposal?: {
        id: string;
        text: string;
    };
    automation?: 'off' | 'assist' | 'experimental-submit';
};
export type WebTaskContext = {
    summary?: string;
    constraints?: string;
    expectedOutput?: string;
    excerpts?: Array<{
        path: string;
        text: string;
    }>;
};
export declare function formatWebPrompt(prompt: string, context?: WebTaskContext): string;
export declare function supportsConnector(site: string): site is 'gemini' | 'muse';
export declare const textLimit = 64000;
export declare const webTaskInput: {
    type: string;
    properties: {
        answer: {
            type: string;
            maxLength: number;
            minLength: number;
        };
        proposalID: {
            type: string;
            maxLength: number;
            minLength: number;
        };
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
    required: string[];
    additionalProperties: boolean;
};
export declare const agentTaskInput: {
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
