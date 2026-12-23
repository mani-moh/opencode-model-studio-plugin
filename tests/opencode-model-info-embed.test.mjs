import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const root = path.join(import.meta.dirname, "..");

function loadEntry() {
  const source = fs.readFileSync(path.join(root, "plugins/local-model-info/gui/init.js"), "utf8");
  let setup;
  const plugin = { defineWindow(fn) { setup = fn; return { current: true }; } };
  const ui = new Proxy({}, { get: (_target, name) => (...args) => ({ kind: name, args }) });
  const module = { exports: {} };
  const localRequire = (request) => request === "@opencode/plugin" ? plugin : request === "@opencode/ui" ? ui : require(request);
  vm.runInNewContext(`(function (require, module, exports) {\n${source}\n})(require, module, module.exports);`, {
    require: localRequire,
    module,
    console,
    setTimeout,
    clearTimeout,
  }, { filename: path.join(root, "plugins/local-model-info/gui/init.js") });
  return setup;
}

test("native OpenCode window bridges embedded Studio RPC and model selection", async () => {
  const setup = loadEntry();
  const registrations = { panels: [], commands: [], pills: [] };
  const signals = [];
  const editors = [];
  const session = { id: "s", serverId: "server", directory: "/workspace", providerId: "p", modelId: "m" };
  const posted = [];
  let messageListener;
  let serverEventListener;
  const setModelCalls = [];
  const rpcCalls = [];
  const ctx = {
    CreateSignal() {
      const listeners = [];
      const signal = { Fire() { for (const listener of listeners) listener(); }, Version: () => 0, Connect(listener) { listeners.push(listener); } };
      signals.push(signal);
      return signal;
    },
    CreateEditor(initial = "") { const editor = { Text: () => initial, Version: () => 0, SetText() {} }; editors.push(editor); return editor; },
    GetService(name) {
      if (name === "Embeds") return {
        Available: () => true,
        async CreateAsync(options) { posted.push({ kind: "created", options }); return "embed-1"; },
        Close() {},
        PostMessage(id, payload) { posted.push({ kind: "message", id, payload }); },
        Message: { Connect(listener) { messageListener = listener; return { Disconnect() {} }; } },
      };
      if (name === "Server") return {
        RpcAsync: async (_id, method, input, options) => { rpcCalls.push({ method, input, options }); return { ok: true, json: { ok: true, method } }; },
        OnEvent: () => ({ Connect(listener) { serverEventListener = listener; } }),
      };
      if (name === "Sessions") return { Get: (id) => id === "s" ? session : null, Routed: () => session, RoutedChanged: { Connect() {} } };
      if (name === "Models") return { List: () => [{ providerId: "p", modelId: "m", name: "Model" }] };
      if (name === "Composer") return { Active: () => true, Model: () => ({ providerId: "p", modelId: "m", name: "Model" }), SetModel: (...args) => setModelCalls.push(args) };
      if (name === "Layout") return { PanelState: () => "visible", OpenPanel() {} };
      if (name === "Dialog") return { ConfirmAsync: async () => true };
      if (name === "System") return { CopyText() {} };
      if (name === "Toast") return { Show() {} };
      throw new Error(`unexpected service ${name}`);
    },
    AddCommand(value) { registrations.commands.push(value); },
    AddPanel(value) { registrations.panels.push(value); },
    AddComposerPill(value) { registrations.pills.push(value); },
  };
  setup(ctx);
  const view = { Memo: (_key, _version, build) => build() };
  const props = { sessionId: "s", directory: "/workspace", active: true, placement: "side", width: 900, height: 700 };
  const first = registrations.panels[0].render(view, props);
  assert.equal(first.kind, "col", "the first frame should show the embed loading state");
  await new Promise((resolve) => setImmediate(resolve));
  const second = registrations.panels[0].render(view, props);
  assert.equal(second.kind, "embed", "the full Studio surface should mount inside the native panel");
  assert.match(posted.find((item) => item.kind === "created").options.html, /__MODEL_STUDIO_HOST__/);

  await messageListener("embed-1", { type: "studio-request", id: "r1", method: "rpc", input: { method: "providersList", input: {}, directory: "/workspace", server: "server" } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(JSON.stringify(rpcCalls), JSON.stringify([{ method: "providersList", input: {}, options: { directory: "/workspace", server: "server", timeout: 300 } }]));
  assert.equal(JSON.stringify(posted.at(-1).payload), JSON.stringify({ type: "studio-response", id: "r1", result: { ok: true, method: "providersList" } }));

  await messageListener("embed-1", { type: "studio-request", id: "r2", method: "setModel", input: { providerID: "q", modelID: "other" } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(setModelCalls, [["q", "other", undefined]]);
  assert.equal(posted.at(-1).payload.result, true);

  assert.equal(typeof serverEventListener, "function");
  serverEventListener({ type: "providersUpdated", data: { providerID: "p" } });
  assert.equal(JSON.stringify(posted.at(-1).payload), JSON.stringify({ type: "studio-event", event: { type: "providersUpdated", data: { providerID: "p" } } }));
});
