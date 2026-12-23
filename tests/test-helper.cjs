const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createApp() {
  const storage = new Map();
  const elements = new Map();
  const location = { hash: "#/home" };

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
    location,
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

  const appPath = path.join(__dirname, "..", "js", "app.js");
  const source = fs.readFileSync(appPath, "utf8") + `
    globalThis.__testApi = {
      DB, seed, users, orders, orderById, userById,
      tailors, rating, tailorList, tailorCard,
      addStep, saveOrder, esc, money, gname,
      views, route, GUARD, STAGES, GARMENTS, FABRIC_FEE
    };
  `;

  vm.runInNewContext(source, sandbox, { filename: appPath });

  return { api: sandbox.__testApi, storage, elements, location };
}

module.exports = { createApp };
