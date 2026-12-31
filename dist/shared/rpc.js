var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// node_modules/@opencode/schema/dist/rpc.js
var rpc_exports = {};
__export(rpc_exports, {
  Rpc: () => rpc_exports,
  define: () => define
});
function define(definition) {
  const reserved = Object.values(definition.methods).flatMap((method) => Object.keys(method.errors ?? {})).find((name) => name.startsWith("rpc."));
  if (reserved)
    throw new Error(`RPC error names starting with "rpc." are reserved: ${reserved}`);
  return definition;
}

// src/shared/web-tasks.ts
var webApps = [
  { site: "gemini", label: "Gemini app", url: "https://gemini.google.com/app", termsURL: "https://support.google.com/gemini/answer/16275805", mode: "connector", automationPolicy: "experimental-submit" },
  { site: "muse", label: "Meta Muse", url: "https://muse.ai/", termsURL: "https://platform.muse.ai/terms", mode: "connector", automationPolicy: "experimental-submit" },
  { site: "aistudio", label: "Google AI Studio", url: "https://aistudio.google.com/", termsURL: "https://ai.google.dev/gemini-api/terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "chatgpt", label: "ChatGPT", url: "https://chatgpt.com/", termsURL: "https://openai.com/policies/terms-of-use", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "claude", label: "Claude", url: "https://claude.ai/new", termsURL: "https://www.anthropic.com/legal/consumer-terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "perplexity", label: "Perplexity", url: "https://www.perplexity.ai/", termsURL: "https://www.perplexity.ai/hub/legal/terms-of-service", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "poe", label: "Poe", url: "https://poe.com/", termsURL: "https://poe.com/terms_of_use", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "copilot", label: "Microsoft Copilot", url: "https://copilot.microsoft.com/", termsURL: "https://www.microsoft.com/servicesagreement", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "huggingface", label: "HuggingChat", url: "https://huggingface.co/chat/", termsURL: "https://huggingface.co/terms-of-service", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "grok", label: "Grok", url: "https://grok.com/", termsURL: "https://x.ai/legal/terms-of-service", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "deepseek", label: "DeepSeek", url: "https://chat.deepseek.com/", termsURL: "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "mistral", label: "Le Chat", url: "https://chat.mistral.ai/chat", termsURL: "https://mistral.ai/terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "qwen", label: "Qwen Chat", url: "https://chat.qwen.ai/", termsURL: "https://qwen.ai/terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "notebooklm", label: "NotebookLM", url: "https://notebooklm.google.com/", termsURL: "https://policies.google.com/terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "you", label: "You.com", url: "https://you.com/", termsURL: "https://you.com/legal/terms-of-service", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "phind", label: "Phind", url: "https://www.phind.com/", termsURL: "https://www.phind.com/terms", mode: "manual", automationPolicy: "experimental-submit" },
  { site: "other", label: "Other site (open manually)", url: "", termsURL: "", mode: "manual", automationPolicy: "manual-only" }
];
var textLimit = 64e3;
var body = { type: "string", maxLength: textLimit, minLength: 1 };
var context = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: body,
    constraints: body,
    expectedOutput: body,
    excerpts: {
      type: "array",
      maxItems: 20,
      items: { type: "object", additionalProperties: false, properties: { path: { type: "string", maxLength: 256, minLength: 1 }, text: body }, required: ["path", "text"] }
    }
  }
};
var fields = {
  site: { type: "string", enum: webApps.map((app) => app.site) },
  title: { type: "string", maxLength: 120, minLength: 1 },
  prompt: body,
  id: { type: "string", maxLength: 36, minLength: 1 }
};
var webTaskInput = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["list", "create", "answer", "delete", "approve", "revoke", "accept", "discard", "handoff", "automation"] },
    ...fields,
    answer: body,
    proposalID: fields.id,
    context,
    automation: { type: "string", enum: ["off", "assist", "experimental-submit"] }
  },
  required: ["action"],
  additionalProperties: false
};
var agentTaskInput = {
  ...webTaskInput,
  properties: { action: { type: "string", enum: ["list", "create", "read", "handoff"] }, ...fields, context, automation: { type: "string", enum: ["off", "assist", "experimental-submit"] } }
};

// src/shared/quick-test.ts
var ERROR_LABELS = [
  "Error",
  "TypeError",
  "AbortError",
  "TimeoutError",
  "ClientError",
  "AIError",
  "ModelNotFoundError",
  "ProviderNotFoundError",
  "UnsupportedModelError",
  "Generate.ModelNotFoundError",
  "Generate.ProviderNotFoundError",
  "Generate.UnsupportedModelError",
  "InvalidRequest",
  "Transport",
  "provider"
];
var explanations = {
  responses_api_required: ["Endpoint mismatch", "The provider rejected the chat format and indicated the Responses API.", "Select Responses API in this model\u2019s endpoint settings, then test again."],
  reasoning_unsupported: ["Reasoning setting rejected", "The provider does not accept the requested reasoning mode.", "Choose a supported effort or restore the provider default."],
  instructions_required: ["System instructions required", "The route requires instructions and the test could not complete.", "Check whether this route supports system instructions."],
  stream_required: ["Streaming required", "The provider requires a streamed response.", "Check the route\u2019s streaming support. A normal chat may still work."],
  tools_required: ["Tools required", "This model requires tools and the test sends a text-only request.", "Try a tool-enabled chat or use a model that accepts plain text."],
  billing_required: ["Billing or quota limit", "The provider reported a credit, payment or usage limit.", "Check the account\u2019s remaining credits and quota reset time before retrying."],
  rate_limited: ["Rate limit reached", "The provider limited the request rate or token throughput.", "Wait for the limit to reset or reduce concurrent requests."],
  timeout: ["Request timed out", "The test timed out or was cancelled before a reply arrived.", "Check the connection and provider load before retrying."],
  auth_failed: ["Authentication failed", "Provider authentication failed. Check its local credentials.", "Verify the active connection for this provider or sign in again."],
  forbidden: ["Access denied", "The provider or gateway refused access to this route.", "Check model access, account permissions and regional or network restrictions."],
  not_found: ["Model or endpoint not found", "The requested model or API route could not be found.", "Refresh this provider and verify the exact model ID and endpoint format."],
  server_error: ["Service unavailable", "A server or gateway could not complete the request.", "Check the provider\u2019s service status and the gateway connection. Retry later."],
  unsupported_parameter: ["Parameter rejected", "The provider rejected an option sent with the request.", "Check the model\u2019s supported parameters and endpoint format."],
  output_limit_unsupported: ["Output limit unsupported", "This route cannot enforce the test\u2019s output limit. No request was sent.", "Use a route that supports an output limit."],
  empty_output: ["Empty response", "The test returned no visible text.", "Check whether the model supports text replies or needs a larger reasoning budget."],
  transport: ["Connection interrupted", "Studio did not receive a complete result from the generation service.", "Check the connection to the server and its provider gateway."],
  bad_request: ["Request rejected", "The service did not accept the request format.", "Verify the endpoint format and model options before retrying."],
  unsupported_model: ["Generation unavailable", "The selected route does not support this generation request.", "Check that this host and model support text generation."],
  unknown: ["Quick test failed", "No more specific cause was recorded for this test.", "Check the provider connection and model settings. A new test may provide more details."]
};
var ERROR_HINTS = Object.keys(explanations);

// src/shared/rpc.ts
var rpc = {
  id: "local-model-info",
  methods: {
    catalog: {
      input: {
        type: "object",
        properties: { refresh: { type: "boolean" }, catalogOnly: { type: "boolean" } },
        additionalProperties: false
      },
      output: { type: "object" }
    },
    analysis: {
      input: {
        type: "object",
        properties: { refresh: { type: "boolean" }, pro: { type: "boolean" }, catalogOnly: { type: "boolean" } },
        additionalProperties: false
      },
      output: { type: "object" }
    },
    connectAnalysis: {
      input: {
        type: "object",
        properties: { key: { type: "string", maxLength: 1024 } },
        required: ["key"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    generateText: {
      input: {
        type: "object",
        properties: {
          prompt: { type: "string", maxLength: 8192 },
          model: {
            type: "object",
            properties: {
              providerID: { type: "string" },
              id: { type: "string" },
              variant: { type: "string" }
            },
            required: ["providerID", "id"],
            additionalProperties: false
          }
        },
        required: ["prompt", "model"],
        additionalProperties: false
      },
      output: { type: "object" }
    }
  },
  events: {}
};
var StudioRpc = rpc_exports.define({
  id: "local-model-info",
  methods: {
    catalog: {
      input: {
        type: "object",
        properties: {
          ...rpc.methods.catalog.input.properties,
          // Compact column payload for the native OpenCode window.
          compact: { type: "boolean" }
        },
        additionalProperties: false
      },
      output: rpc.methods.catalog.output
    },
    analysis: rpc.methods.analysis,
    connectAnalysis: rpc.methods.connectAnalysis,
    verificationRoute: {
      input: { type: "object", properties: { providerID: { type: "string" }, modelID: { type: "string" }, variant: { type: "string" } }, required: ["providerID", "modelID"], additionalProperties: false },
      output: { type: "object" }
    },
    verificationCancel: {
      input: { type: "object", properties: { requestID: { type: "string", maxLength: 80 } }, required: ["requestID"], additionalProperties: false },
      output: { type: "object" }
    },
    publicEvidence: {
      input: { type: "object", properties: { host: { type: "string", maxLength: 253 }, free: { type: "boolean" } }, additionalProperties: false },
      output: { type: "object" }
    },
    generateText: {
      input: {
        ...rpc.methods.generateText.input,
        properties: {
          ...rpc.methods.generateText.input.properties,
          prompt: { type: "string", maxLength: 33e3 },
          verification: { type: "object", properties: { probe: { type: "string", enum: ["fingerprint", "capability", "style", "protocol", "tokenizer", "cache", "tool", "structured", "image", "context"] }, routeFingerprint: { type: "string", maxLength: 64 }, requestID: { type: "string", maxLength: 80 } }, required: ["probe", "routeFingerprint"], additionalProperties: false },
          maxOutputTokens: { type: "integer", minimum: 1, maximum: 32 }
        }
      },
      output: rpc.methods.generateText.output
    },
    modelEndpointSet: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          modelID: { type: "string", minLength: 1, maxLength: 1024 },
          mode: { type: "string", enum: ["auto", "provider-default", "responses", "chat-completions", "anthropic-messages", "codex-cli", "codex-acp", "claude-cli"] }
        },
        required: ["providerID", "modelID", "mode"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    // Lazy per-model endpoint resolution: the inspector asks for one model
    // instead of the catalog shipping endpoint info for every row.
    endpointResolve: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          modelID: { type: "string", minLength: 1, maxLength: 1024 }
        },
        required: ["providerID", "modelID"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providersList: {
      input: {
        type: "object",
        properties: { refresh: { type: "boolean" } },
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerTest: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", maxLength: 128 },
          baseURL: { type: "string", minLength: 1, maxLength: 2048 },
          apiKey: { type: "string", maxLength: 8192 },
          keyId: { type: "string", minLength: 1, maxLength: 128 }
        },
        required: ["baseURL"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeyAdd: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          label: { type: "string", minLength: 1, maxLength: 80 },
          apiKey: { type: "string", minLength: 1, maxLength: 8192 },
          scope: { type: "string", enum: ["global", "project"] },
          activate: { type: "boolean" }
        },
        required: ["providerID", "label", "apiKey"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeySelect: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          keyId: { type: "string", minLength: 1, maxLength: 128 },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID", "keyId"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeyRemove: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          keyId: { type: "string", minLength: 1, maxLength: 128 },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID", "keyId"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeysImport: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          entries: {
            type: "array",
            minItems: 1,
            maxItems: 50,
            items: {
              type: "object",
              properties: {
                label: { type: "string", minLength: 1, maxLength: 80 },
                apiKey: { type: "string", minLength: 1, maxLength: 8192 }
              },
              required: ["label", "apiKey"],
              additionalProperties: false
            }
          },
          scope: { type: "string", enum: ["global", "project"] },
          activateFirst: { type: "boolean" }
        },
        required: ["providerID", "entries"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeysTestAll: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          baseURL: { type: "string", minLength: 1, maxLength: 2048 },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeyRotate: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          reason: { type: "string", enum: ["manual", "auth_failed", "billing_required", "rate_limited", "error"] },
          cooldownSeconds: { type: "number", minimum: 0, maximum: 86400 },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerKeyPolicySet: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          rotation: { type: "string", enum: ["manual", "failover", "round-robin"] },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID", "rotation"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    bridgeHealth: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: { type: "object" }
    },
    providerSave: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          baseURL: { type: "string", minLength: 1, maxLength: 2048 },
          name: { type: "string", maxLength: 256 },
          apiKey: { type: "string", maxLength: 8192 },
          scope: { type: "string", enum: ["global", "project"] },
          overwrite: { type: "boolean" },
          discover: { type: "boolean" },
          apiMode: { type: "string", enum: ["auto", "responses", "chat-completions", "anthropic-messages"] }
        },
        required: ["providerID", "baseURL"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerEndpointSet: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          apiMode: { type: "string", enum: ["auto", "responses", "chat-completions", "anthropic-messages"] },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID", "apiMode"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerRemove: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          scope: { type: "string", enum: ["global", "project"] }
        },
        required: ["providerID"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    providerRefresh: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          clearCache: { type: "boolean" }
        },
        additionalProperties: false
      },
      output: { type: "object" }
    },
    verificationList: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: { type: "object" }
    },
    verificationSave: {
      input: {
        type: "object",
        properties: {
          ref: { type: "string", minLength: 1, maxLength: 512 },
          entry: { type: "object" }
        },
        required: ["ref", "entry"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    verificationImport: {
      input: {
        type: "object",
        properties: {
          records: { type: "object" }
        },
        required: ["records"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    verificationClear: {
      input: {
        type: "object",
        properties: {
          ref: { type: "string", maxLength: 512 }
        },
        additionalProperties: false
      },
      output: { type: "object" }
    },
    styleBankList: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: { type: "object" }
    },
    styleBankEnroll: {
      input: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: 256 },
          displayName: { type: "string", maxLength: 256 },
          family: { type: "string", maxLength: 64 },
          providerSource: { type: "string", maxLength: 128 },
          vector: { type: "array", items: { type: "number" } },
          signals: { type: "object" }
        },
        required: ["id", "providerSource", "vector"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    styleBankRemove: {
      input: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: 256 }
        },
        required: ["id"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    webTasks: { input: webTaskInput, output: { type: "object" } },
    quickTestList: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: { type: "object" }
    },
    quickTestSave: {
      input: {
        type: "object",
        properties: {
          providerID: { type: "string", minLength: 1, maxLength: 128 },
          modelID: { type: "string", minLength: 1, maxLength: 1024 },
          status: { type: "string", enum: ["success", "error"] },
          completionTokens: { type: "number" },
          tokensPerSecond: { type: "number" },
          estimated: { type: "boolean" },
          httpStatus: { type: "number" },
          timeout: { type: "boolean" },
          diagnostic: {
            type: "object",
            additionalProperties: false,
            properties: {
              hint: { type: "string", enum: ERROR_HINTS },
              tag: { type: "string", enum: ERROR_LABELS },
              name: { type: "string", enum: ERROR_LABELS },
              reason: { type: "string", enum: ERROR_LABELS },
              causeName: { type: "string", enum: ERROR_LABELS },
              causeStatus: { type: "integer", minimum: 100, maximum: 599 },
              elapsedMs: { type: "integer", minimum: 0, maximum: 864e5 }
            }
          }
        },
        required: ["providerID", "modelID", "status"],
        additionalProperties: false
      },
      output: { type: "object" }
    },
    settingsGet: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: { type: "object" }
    },
    settingsUpdate: {
      input: {
        type: "object",
        properties: {
          aaUsePro: { type: "boolean" },
          universalReasoningEfforts: { type: "boolean" },
          defaultProviderScope: { type: "string", enum: ["global", "project"] },
          displayStyle: { type: "string", enum: ["slug", "name"] },
          providerDiscoverOverrides: { type: "object" },
          limitOverride: {
            type: "object",
            properties: {
              providerID: { type: "string", minLength: 1, maxLength: 128 },
              modelID: { type: "string", minLength: 1, maxLength: 1024 },
              limits: {
                type: "object",
                properties: {
                  context: { type: "integer", minimum: 1, maximum: 1e8 },
                  input: { type: "integer", minimum: 1, maximum: 1e8 },
                  output: { type: "integer", minimum: 1, maximum: 1e8 }
                },
                additionalProperties: false
              }
            },
            required: ["providerID", "limits"],
            additionalProperties: false
          },
          providerVisibility: {
            type: "object",
            properties: {
              providerID: { type: "string", minLength: 1, maxLength: 128 },
              hidden: { type: "boolean" }
            },
            required: ["providerID", "hidden"],
            additionalProperties: false
          },
          modelVisibility: {
            type: "object",
            properties: {
              providerID: { type: "string", minLength: 1, maxLength: 128 },
              modelID: { type: "string", minLength: 1, maxLength: 1024 },
              hidden: { type: "boolean" }
            },
            required: ["providerID", "modelID", "hidden"],
            additionalProperties: false
          },
          aaMatch: {
            type: "object",
            properties: {
              providerID: { type: "string", minLength: 1, maxLength: 128 },
              modelID: { type: "string", minLength: 1, maxLength: 1024 },
              id: { type: "string", maxLength: 512 }
            },
            required: ["providerID", "modelID", "id"],
            additionalProperties: false
          },
          aaMatchBatch: {
            type: "array",
            minItems: 1,
            maxItems: 100,
            items: {
              type: "object",
              properties: {
                providerID: { type: "string", minLength: 1, maxLength: 128 },
                modelID: { type: "string", minLength: 1, maxLength: 1024 },
                id: { type: "string", maxLength: 512 }
              },
              required: ["providerID", "modelID", "id"],
              additionalProperties: false
            }
          }
        },
        additionalProperties: false
      },
      output: { type: "object" }
    }
  },
  events: {
    modelEndpointUpdated: {
      schema: {
        type: "object",
        properties: { providerID: { type: "string" }, modelID: { type: "string" } },
        required: ["providerID", "modelID"],
        additionalProperties: false
      }
    },
    catalogUpdated: {
      schema: {
        type: "object",
        properties: {
          updatedAt: { type: "string" },
          modelCount: { type: "number" }
        },
        required: ["updatedAt", "modelCount"],
        additionalProperties: false
      }
    },
    providersUpdated: {
      schema: {
        type: "object",
        properties: {
          updatedAt: { type: "string" }
        },
        required: ["updatedAt"],
        additionalProperties: false
      }
    },
    verificationUpdated: {
      schema: {
        type: "object",
        properties: {
          ref: { type: "string" },
          checkedAt: { type: "number" }
        },
        required: ["ref", "checkedAt"],
        additionalProperties: false
      }
    },
    settingsUpdated: {
      schema: {
        type: "object",
        properties: {
          updatedAt: { type: "string" }
        },
        required: ["updatedAt"],
        additionalProperties: false
      }
    }
  }
});
export {
  StudioRpc,
  rpc
};
