const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./test-helper.cjs");

test("Marketplace lists only tailor accounts", () => {
  const { api } = createApp();
  assert.equal(api.tailors().length, 3);
  assert.ok(api.tailors().every(user => user.role === "tailor"));
});

test("Garment filtering returns matching tailors", () => {
  const { api } = createApp();
  const result = api.tailorList("blouse", "");
  assert.match(result, /Meena Boutique/);
  assert.doesNotMatch(result, /Rao &amp; Sons/);
});

test("Shop and city searches are case-insensitive", () => {
  const { api } = createApp();
  const result = api.tailorList("", "VIJAYAWADA");
  assert.match(result, /Meena Boutique/);
  assert.doesNotMatch(result, /Rao &amp; Sons/);
});

test("Unmatched searches show an empty result message", () => {
  const { api } = createApp();
  assert.match(api.tailorList("", "NoSuchCity"), /No tailors match/);
});

test("Unknown garment IDs use a safe fallback name", () => {
  const { api } = createApp();
  assert.equal(api.gname("custom-garment"), "custom-garment");
});

test("Currency formatting uses the Indian rupee symbol", () => {
  const { api } = createApp();
  assert.match(api.money(1234), /₹/);
  assert.match(api.money(1234), /1,234/);
});

test("Tailor cards escape unsafe shop and city text", () => {
  const { api } = createApp();
  const changed = api.users().map(user =>
    user.id === "t1"
      ? { ...user, shop: "<script>alert(1)</script>", city: "A&B" }
      : user
  );

  api.DB.set("users", changed);
  const card = api.tailorCard(api.userById("t1"));

  assert.doesNotMatch(card, /<script>/);
  assert.match(card, /&lt;script&gt;/);
  assert.match(card, /A&amp;B/);
});
