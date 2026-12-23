const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "js", "app.js");

function bootApp() {
  const storage = new Map();
  const elements = new Map();

  function element(selector) {
    if (!elements.has(selector)) {
      elements.set(selector, {
        innerHTML: "",
        textContent: "",
        value: "",
        classList: {
          add() {},
          remove() {},
          toggle() {}
        }
      });
    }
    return elements.get(selector);
  }

  const sandbox = {
    document: {
      querySelector: element,
      addEventListener() {}
    },
    window: {
      addEventListener() {},
      scrollTo() {}
    },
    location: { hash: "#/home" },
    localStorage: {
      getItem(key) {
        return storage.has(key) ? storage.get(key) : null;
      },
      setItem(key, value) {
        storage.set(key, String(value));
      }
    },
    URLSearchParams,
    setTimeout() { return 1; },
    clearTimeout() {},
    console
  };

  const source = fs.readFileSync(APP, "utf8") +
    "\nglobalThis.__api = { DB, seed, users, orders, addStep, esc, GUARD, route };";

  vm.runInNewContext(source, sandbox, { filename: APP });

  return { api: sandbox.__api, storage, elements, location: sandbox.location };
}

test("Application JavaScript passes syntax validation", () => {
  execFileSync(process.execPath, ["--check", APP]);
});

test("Homepage references existing application and stylesheet files", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(html, /js\/app\.js/);
  assert.match(html, /css\/style\.css/);
  assert.ok(fs.existsSync(path.join(ROOT, "css", "style.css")));
});

test("Application starts and renders the homepage", () => {
  const { elements } = bootApp();
  assert.match(elements.get("#app").innerHTML, /Clothes that fit you perfectly/);
});

test("Storage saves and retrieves namespaced JSON data", () => {
  const { api, storage } = bootApp();
  api.DB.set("test-item", { value: 42 });
  assert.equal(storage.get("sh_test-item"), '{"value":42}');
  assert.equal(api.DB.get("test-item", {}).value, 42);
});

test("Storage returns the fallback for malformed JSON", () => {
  const { api, storage } = bootApp();
  storage.set("sh_broken", "{invalid");
  assert.equal(api.DB.get("broken", "fallback"), "fallback");
});

test("Demo data is seeded only once", () => {
  const { api } = bootApp();
  const initialCount = api.users().length;
  api.DB.set("users", [...api.users(), { id: "test-user" }]);
  api.seed();
  assert.equal(api.users().length, initialCount + 1);
});

test("HTML escaping protects user-controlled text", () => {
  const { api } = bootApp();
  assert.equal(
    api.esc(`<script>&"'</script>`),
    "&lt;script&gt;&amp;&quot;&#39;&lt;/script&gt;"
  );
});

test("Order status updates preserve the original timeline", () => {
  const { api } = bootApp();
  const original = { status: "requested", timeline: [] };
  const updated = api.addStep(original, "accepted", "Order accepted", "Tailor");

  assert.equal(updated.status, "accepted");
  assert.equal(updated.timeline.length, 1);
  assert.equal(original.timeline.length, 0);
  assert.equal(original.status, "requested");
});

test("Customer accounts cannot open the admin page", () => {
  const { api, elements, location } = bootApp();
  api.DB.set("session", "c1");
  location.hash = "#/admin";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Access denied/);
});

test("Admin accounts can open the admin console", () => {
  const { api, elements, location } = bootApp();
  api.DB.set("session", "a1");
  location.hash = "#/admin";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Admin console/);
});

test("Unknown routes display the not-found page", () => {
  const { api, elements, location } = bootApp();
  location.hash = "#/unknown-page";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Page not found/);
});
