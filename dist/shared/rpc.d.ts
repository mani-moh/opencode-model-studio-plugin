export declare const rpc: {
    readonly id: "local-model-info";
    readonly methods: {
        readonly catalog: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly refresh: {
                        readonly type: "boolean";
                    };
                    readonly catalogOnly: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly analysis: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly refresh: {
                        readonly type: "boolean";
                    };
                    readonly pro: {
                        readonly type: "boolean";
                    };
                    readonly catalogOnly: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly connectAnalysis: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly key: {
                        readonly type: "string";
                        readonly maxLength: 1024;
                    };
                };
                readonly required: readonly ["key"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly generateText: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly prompt: {
                        readonly type: "string";
                        readonly maxLength: 8192;
                    };
                    readonly model: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                            };
                            readonly id: {
                                readonly type: "string";
                            };
                            readonly variant: {
                                readonly type: "string";
                            };
                        };
                        readonly required: readonly ["providerID", "id"];
                        readonly additionalProperties: false;
                    };
                };
                readonly required: readonly ["prompt", "model"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
    };
    readonly events: {};
};
export declare const StudioRpc: {
    readonly id: "local-model-info";
    readonly methods: {
        readonly catalog: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly compact: {
                        readonly type: "boolean";
                    };
                    readonly refresh: {
                        readonly type: "boolean";
                    };
                    readonly catalogOnly: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly analysis: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly refresh: {
                        readonly type: "boolean";
                    };
                    readonly pro: {
                        readonly type: "boolean";
                    };
                    readonly catalogOnly: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly connectAnalysis: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly key: {
                        readonly type: "string";
                        readonly maxLength: 1024;
                    };
                };
                readonly required: readonly ["key"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationRoute: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                    };
                    readonly modelID: {
                        readonly type: "string";
                    };
                    readonly variant: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["providerID", "modelID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationCancel: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly requestID: {
                        readonly type: "string";
                        readonly maxLength: 80;
                    };
                };
                readonly required: readonly ["requestID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly publicEvidence: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly host: {
                        readonly type: "string";
                        readonly maxLength: 253;
                    };
                    readonly free: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly generateText: {
            readonly input: {
                readonly properties: {
                    readonly prompt: {
                        readonly type: "string";
                        readonly maxLength: 33000;
                    };
                    readonly verification: {
                        readonly type: "object";
                        readonly properties: {
                            readonly probe: {
                                readonly type: "string";
                                readonly enum: readonly ["fingerprint", "capability", "style", "protocol", "tokenizer", "cache", "tool", "structured", "image", "context"];
                            };
                            readonly routeFingerprint: {
                                readonly type: "string";
                                readonly maxLength: 64;
                            };
                            readonly requestID: {
                                readonly type: "string";
                                readonly maxLength: 80;
                            };
                        };
                        readonly required: readonly ["probe", "routeFingerprint"];
                        readonly additionalProperties: false;
                    };
                    readonly maxOutputTokens: {
                        readonly type: "integer";
                        readonly minimum: 1;
                        readonly maximum: 32;
                    };
                    readonly model: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                            };
                            readonly id: {
                                readonly type: "string";
                            };
                            readonly variant: {
                                readonly type: "string";
                            };
                        };
                        readonly required: readonly ["providerID", "id"];
                        readonly additionalProperties: false;
                    };
                };
                readonly type: "object";
                readonly required: readonly ["prompt", "model"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly modelEndpointSet: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly modelID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 1024;
                    };
                    readonly mode: {
                        readonly type: "string";
                        readonly enum: readonly ["auto", "provider-default", "responses", "chat-completions", "anthropic-messages", "codex-cli", "codex-acp", "claude-cli"];
                    };
                };
                readonly required: readonly ["providerID", "modelID", "mode"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly endpointResolve: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly modelID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 1024;
                    };
                };
                readonly required: readonly ["providerID", "modelID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providersList: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly refresh: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerTest: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly maxLength: 128;
                    };
                    readonly baseURL: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 2048;
                    };
                    readonly apiKey: {
                        readonly type: "string";
                        readonly maxLength: 8192;
                    };
                    readonly keyId: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                };
                readonly required: readonly ["baseURL"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeyAdd: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly label: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 80;
                    };
                    readonly apiKey: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 8192;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                    readonly activate: {
                        readonly type: "boolean";
                    };
                };
                readonly required: readonly ["providerID", "label", "apiKey"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeySelect: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly keyId: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID", "keyId"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeyRemove: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly keyId: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID", "keyId"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeysImport: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly entries: {
                        readonly type: "array";
                        readonly minItems: 1;
                        readonly maxItems: 50;
                        readonly items: {
                            readonly type: "object";
                            readonly properties: {
                                readonly label: {
                                    readonly type: "string";
                                    readonly minLength: 1;
                                    readonly maxLength: 80;
                                };
                                readonly apiKey: {
                                    readonly type: "string";
                                    readonly minLength: 1;
                                    readonly maxLength: 8192;
                                };
                            };
                            readonly required: readonly ["label", "apiKey"];
                            readonly additionalProperties: false;
                        };
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                    readonly activateFirst: {
                        readonly type: "boolean";
                    };
                };
                readonly required: readonly ["providerID", "entries"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeysTestAll: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly baseURL: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 2048;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeyRotate: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly reason: {
                        readonly type: "string";
                        readonly enum: readonly ["manual", "auth_failed", "billing_required", "rate_limited", "error"];
                    };
                    readonly cooldownSeconds: {
                        readonly type: "number";
                        readonly minimum: 0;
                        readonly maximum: 86400;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerKeyPolicySet: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly rotation: {
                        readonly type: "string";
                        readonly enum: readonly ["manual", "failover", "round-robin"];
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID", "rotation"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly bridgeHealth: {
            readonly input: {
                readonly type: "object";
                readonly properties: {};
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerSave: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly baseURL: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 2048;
                    };
                    readonly name: {
                        readonly type: "string";
                        readonly maxLength: 256;
                    };
                    readonly apiKey: {
                        readonly type: "string";
                        readonly maxLength: 8192;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                    readonly overwrite: {
                        readonly type: "boolean";
                    };
                    readonly discover: {
                        readonly type: "boolean";
                    };
                    readonly apiMode: {
                        readonly type: "string";
                        readonly enum: readonly ["auto", "responses", "chat-completions", "anthropic-messages"];
                    };
                };
                readonly required: readonly ["providerID", "baseURL"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerEndpointSet: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly apiMode: {
                        readonly type: "string";
                        readonly enum: readonly ["auto", "responses", "chat-completions", "anthropic-messages"];
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID", "apiMode"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerRemove: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly scope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                };
                readonly required: readonly ["providerID"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly providerRefresh: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly clearCache: {
                        readonly type: "boolean";
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationList: {
            readonly input: {
                readonly type: "object";
                readonly properties: {};
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationSave: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly ref: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 512;
                    };
                    readonly entry: {
                        readonly type: "object";
                    };
                };
                readonly required: readonly ["ref", "entry"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationImport: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly records: {
                        readonly type: "object";
                    };
                };
                readonly required: readonly ["records"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly verificationClear: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly ref: {
                        readonly type: "string";
                        readonly maxLength: 512;
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly styleBankList: {
            readonly input: {
                readonly type: "object";
                readonly properties: {};
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly styleBankEnroll: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 256;
                    };
                    readonly displayName: {
                        readonly type: "string";
                        readonly maxLength: 256;
                    };
                    readonly family: {
                        readonly type: "string";
                        readonly maxLength: 64;
                    };
                    readonly providerSource: {
                        readonly type: "string";
                        readonly maxLength: 128;
                    };
                    readonly vector: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "number";
                        };
                    };
                    readonly signals: {
                        readonly type: "object";
                    };
                };
                readonly required: readonly ["id", "providerSource", "vector"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly styleBankRemove: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 256;
                    };
                };
                readonly required: readonly ["id"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly webTasks: {
            readonly input: {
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
            readonly output: {
                readonly type: "object";
            };
        };
        readonly quickTestList: {
            readonly input: {
                readonly type: "object";
                readonly properties: {};
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly quickTestSave: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 128;
                    };
                    readonly modelID: {
                        readonly type: "string";
                        readonly minLength: 1;
                        readonly maxLength: 1024;
                    };
                    readonly status: {
                        readonly type: "string";
                        readonly enum: readonly ["success", "error"];
                    };
                    readonly completionTokens: {
                        readonly type: "number";
                    };
                    readonly tokensPerSecond: {
                        readonly type: "number";
                    };
                    readonly estimated: {
                        readonly type: "boolean";
                    };
                    readonly httpStatus: {
                        readonly type: "number";
                    };
                    readonly timeout: {
                        readonly type: "boolean";
                    };
                    readonly diagnostic: {
                        readonly type: "object";
                        readonly additionalProperties: false;
                        readonly properties: {
                            readonly hint: {
                                readonly type: "string";
                                readonly enum: string[];
                            };
                            readonly tag: {
                                readonly type: "string";
                                readonly enum: string[];
                            };
                            readonly name: {
                                readonly type: "string";
                                readonly enum: string[];
                            };
                            readonly reason: {
                                readonly type: "string";
                                readonly enum: string[];
                            };
                            readonly causeName: {
                                readonly type: "string";
                                readonly enum: string[];
                            };
                            readonly causeStatus: {
                                readonly type: "integer";
                                readonly minimum: 100;
                                readonly maximum: 599;
                            };
                            readonly elapsedMs: {
                                readonly type: "integer";
                                readonly minimum: 0;
                                readonly maximum: 86400000;
                            };
                        };
                    };
                };
                readonly required: readonly ["providerID", "modelID", "status"];
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly settingsGet: {
            readonly input: {
                readonly type: "object";
                readonly properties: {};
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
        readonly settingsUpdate: {
            readonly input: {
                readonly type: "object";
                readonly properties: {
                    readonly aaUsePro: {
                        readonly type: "boolean";
                    };
                    readonly universalReasoningEfforts: {
                        readonly type: "boolean";
                    };
                    readonly defaultProviderScope: {
                        readonly type: "string";
                        readonly enum: readonly ["global", "project"];
                    };
                    readonly displayStyle: {
                        readonly type: "string";
                        readonly enum: readonly ["slug", "name"];
                    };
                    readonly providerDiscoverOverrides: {
                        readonly type: "object";
                    };
                    readonly limitOverride: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 128;
                            };
                            readonly modelID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 1024;
                            };
                            readonly limits: {
                                readonly type: "object";
                                readonly properties: {
                                    readonly context: {
                                        readonly type: "integer";
                                        readonly minimum: 1;
                                        readonly maximum: 100000000;
                                    };
                                    readonly input: {
                                        readonly type: "integer";
                                        readonly minimum: 1;
                                        readonly maximum: 100000000;
                                    };
                                    readonly output: {
                                        readonly type: "integer";
                                        readonly minimum: 1;
                                        readonly maximum: 100000000;
                                    };
                                };
                                readonly additionalProperties: false;
                            };
                        };
                        readonly required: readonly ["providerID", "limits"];
                        readonly additionalProperties: false;
                    };
                    readonly providerVisibility: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 128;
                            };
                            readonly hidden: {
                                readonly type: "boolean";
                            };
                        };
                        readonly required: readonly ["providerID", "hidden"];
                        readonly additionalProperties: false;
                    };
                    readonly modelVisibility: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 128;
                            };
                            readonly modelID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 1024;
                            };
                            readonly hidden: {
                                readonly type: "boolean";
                            };
                        };
                        readonly required: readonly ["providerID", "modelID", "hidden"];
                        readonly additionalProperties: false;
                    };
                    readonly aaMatch: {
                        readonly type: "object";
                        readonly properties: {
                            readonly providerID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 128;
                            };
                            readonly modelID: {
                                readonly type: "string";
                                readonly minLength: 1;
                                readonly maxLength: 1024;
                            };
                            readonly id: {
                                readonly type: "string";
                                readonly maxLength: 512;
                            };
                        };
                        readonly required: readonly ["providerID", "modelID", "id"];
                        readonly additionalProperties: false;
                    };
                    readonly aaMatchBatch: {
                        readonly type: "array";
                        readonly minItems: 1;
                        readonly maxItems: 100;
                        readonly items: {
                            readonly type: "object";
                            readonly properties: {
                                readonly providerID: {
                                    readonly type: "string";
                                    readonly minLength: 1;
                                    readonly maxLength: 128;
                                };
                                readonly modelID: {
                                    readonly type: "string";
                                    readonly minLength: 1;
                                    readonly maxLength: 1024;
                                };
                                readonly id: {
                                    readonly type: "string";
                                    readonly maxLength: 512;
                                };
                            };
                            readonly required: readonly ["providerID", "modelID", "id"];
                            readonly additionalProperties: false;
                        };
                    };
                };
                readonly additionalProperties: false;
            };
            readonly output: {
                readonly type: "object";
            };
        };
    };
    readonly events: {
        readonly modelEndpointUpdated: {
            readonly schema: {
                readonly type: "object";
                readonly properties: {
                    readonly providerID: {
                        readonly type: "string";
                    };
                    readonly modelID: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["providerID", "modelID"];
                readonly additionalProperties: false;
            };
        };
        readonly catalogUpdated: {
            readonly schema: {
                readonly type: "object";
                readonly properties: {
                    readonly updatedAt: {
                        readonly type: "string";
                    };
                    readonly modelCount: {
                        readonly type: "number";
                    };
                };
                readonly required: readonly ["updatedAt", "modelCount"];
                readonly additionalProperties: false;
            };
        };
        readonly providersUpdated: {
            readonly schema: {
                readonly type: "object";
                readonly properties: {
                    readonly updatedAt: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["updatedAt"];
                readonly additionalProperties: false;
            };
        };
        readonly verificationUpdated: {
            readonly schema: {
                readonly type: "object";
                readonly properties: {
                    readonly ref: {
                        readonly type: "string";
                    };
                    readonly checkedAt: {
                        readonly type: "number";
                    };
                };
                readonly required: readonly ["ref", "checkedAt"];
                readonly additionalProperties: false;
            };
        };
        readonly settingsUpdated: {
            readonly schema: {
                readonly type: "object";
                readonly properties: {
                    readonly updatedAt: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["updatedAt"];
                readonly additionalProperties: false;
            };
        };
    };
};
