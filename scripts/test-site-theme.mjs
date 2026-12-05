import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

const source = ts.transpileModule(fs.readFileSync(new URL("../src/lib/site-theme.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function harness(saved, storageBlocked = false) {
  const storage = new Map(saved ? [["kandy-roar-theme", saved]] : []);
  const events = new Map();
  const document = { documentElement: { dataset: {} } };
  const exports = {};
  vm.runInNewContext(source, {
    exports, document,
    window: {
      localStorage: {
        getItem: (key) => { if (storageBlocked) throw new Error("Storage is blocked"); return storage.get(key) ?? null; },
        setItem: (key, value) => { if (storageBlocked) throw new Error("Storage is blocked"); storage.set(key, value); },
      },
      addEventListener: (name, callback) => events.set(name, callback),
      removeEventListener: (name) => events.delete(name),
    },
  });
  return { theme: exports, document, storage, events };
}

test("Royal remains the default for new visitors and the server-rendered snapshot", () => {
  const h = harness();
  const unsubscribe = h.theme.subscribeTheme(() => {});
  assert.equal(h.theme.getTheme(), "royal");
  assert.equal(h.theme.getServerTheme(), "royal");
  assert.equal(h.document.documentElement.dataset.theme, "royal");
  unsubscribe();
  assert.equal(h.events.has("storage"), false);
});

test("switching persists the preference and returning to Royal restores the root theme", () => {
  const h = harness();
  let notifications = 0;
  h.theme.subscribeTheme(() => notifications++);
  h.theme.setTheme("christmas");
  assert.equal(h.theme.getTheme(), "christmas");
  assert.equal(h.document.documentElement.dataset.theme, "christmas");
  assert.equal(h.storage.get("kandy-roar-theme"), "christmas");
  h.theme.setTheme("royal");
  assert.equal(h.document.documentElement.dataset.theme, "royal");
  assert.equal(h.storage.get("kandy-roar-theme"), "royal");
  assert.ok(notifications >= 2);
});

test("saved Christmas mode restores after a new page load without changing the server snapshot", () => {
  const h = harness("christmas");
  assert.equal(h.theme.getServerTheme(), "royal");
  h.theme.subscribeTheme(() => {});
  assert.equal(h.theme.getTheme(), "christmas");
  assert.equal(h.document.documentElement.dataset.theme, "christmas");
});

test("blocked browser storage still allows switching in memory", () => {
  const h = harness(undefined, true);
  h.theme.subscribeTheme(() => {});
  assert.doesNotThrow(() => h.theme.setTheme("christmas"));
  assert.equal(h.document.documentElement.dataset.theme, "christmas");
  assert.doesNotThrow(() => h.theme.setTheme("royal"));
  assert.equal(h.document.documentElement.dataset.theme, "royal");
});

test("invalid saved values fall back to Royal and theme changes sync between tabs", () => {
  const h = harness("not-a-theme");
  h.theme.subscribeTheme(() => {});
  assert.equal(h.theme.getTheme(), "royal");
  h.storage.set("kandy-roar-theme", "christmas");
  h.events.get("storage")({ key: "kandy-roar-theme" });
  assert.equal(h.theme.getTheme(), "christmas");
  h.storage.clear();
  h.events.get("storage")({ key: null });
  assert.equal(h.theme.getTheme(), "royal");
});
