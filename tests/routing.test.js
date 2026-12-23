const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./test-helper.cjs");

test("Guests are redirected from protected pages to sign in", () => {
  const { api, location } = createApp();
  location.hash = "#/dashboard";
  api.route();
  assert.equal(location.hash, "#/login");
});

test("Customers cannot access the admin console", () => {
  const { api, elements, location } = createApp();
  api.DB.set("session", "c1");
  location.hash = "#/admin";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Access denied/);
});

test("Administrators can access the admin console", () => {
  const { api, elements, location } = createApp();
  api.DB.set("session", "a1");
  location.hash = "#/admin";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Admin console/);
});

test("Signed-in customers are redirected away from the login page", () => {
  const { api, location } = createApp();
  api.DB.set("session", "c1");
  location.hash = "#/login";
  api.route();
  assert.equal(location.hash, "#/dashboard");
});

test("Customers can view their own order", () => {
  const { api } = createApp();
  api.DB.set("session", "c1");

  const html = api.views.orderview(
    new URLSearchParams(),
    "o1"
  );

  assert.match(html, /Order o1/);
  assert.match(html, /Slim fit/);
});

test("Customers cannot view another customer's order", () => {
  const { api } = createApp();
  api.DB.set("session", "c1");

  api.DB.set("orders", [
    { ...api.orders()[0], customerId: "another-customer" }
  ]);

  const html = api.views.orderview(
    new URLSearchParams(),
    "o1"
  );

  assert.match(html, /Access denied/);
});

test("Order form includes all required measurement fields", () => {
  const { api } = createApp();
  api.DB.set("session", "c1");

  const html = api.views.order(
    new URLSearchParams(),
    "t1"
  );

  assert.match(html, /orderForm/);
  assert.match(html, /Chest/);
  assert.match(html, /Waist/);
  assert.match(html, /Shoulder/);
});

test("Unknown routes render the not-found page", () => {
  const { api, elements, location } = createApp();
  location.hash = "#/does-not-exist";
  api.route();
  assert.match(elements.get("#app").innerHTML, /Page not found/);
});
