# OpenCode Model Studio

An OpenCode Desktop and server plugin for model catalog browsing, provider management, endpoint controls, Artificial Analysis benchmarks, and manual verification.

## Install from GitHub

Add this package to the global OpenCode configuration:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "github:mani-moh/opencode-model-studio-plugin#main",
      "options": {
        "providers": {
          "tokenharbor": { "discover": true },
          "ifm": { "discover": true },
          "agentr": { "discover": true },
          "freegg": { "discover": true },
          "openminds": { "discover": true }
        }
      }
    }
  ]
}
```

OpenCode checks unpinned Git plugins at startup and periodically, then reloads a successful update while retaining the previous version if the new version fails to load.

## Development

```sh
npm ci
npm run build:opencode
npm run typecheck
node --test tests/opencode-model-info-embed.test.mjs tests/opencode-model-info-gui-contract.test.mjs
```

The plugin uses the Rune GUI contract declared in `gui/plugin.toml`. The embedded Solid surface uses the native host bridge for server RPC, model selection, confirmations, toasts, clipboard, and host state.

Hermes is maintained in the separate `hermes-model-studio` repository.
