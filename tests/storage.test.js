const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./test-helper.cjs");

test("Missing storage keys return the supplied fallback", () => {
  const { api } = createApp();
  assert.deepEqual(api.DB.get("missing", []), []);
});

test("Storage preserves nested objects and arrays", () => {
  const { api } = createApp();
  const value = { name: "Test", items: [1, 2, 3] };
  api.DB.set("nested", value);
  assert.equal(JSON.stringify(api.DB.get("nested", null)), JSON.stringify(value));
});

test("Malformed stored JSON returns the fallback safely", () => {
  const { api, storage } = createApp();
  storage.set("sh_broken", "{invalid-json");
  assert.equal(api.DB.get("broken", "safe"), "safe");
});

test("Storage failures do not crash the application", () => {
  const { api, storage } = createApp();
  storage.setItem = () => { throw new Error("Storage quota exceeded"); };
  assert.doesNotThrow(() => api.DB.set("blocked", { value: 1 }));
});

