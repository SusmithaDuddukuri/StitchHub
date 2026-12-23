const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./test-helper.cjs");

test("Seed data includes an initial customer order", () => {
  const { api } = createApp();
  assert.equal(api.orders().length, 1);
  assert.equal(api.orders()[0].id, "o1");
});

test("Order lookup returns the requested order", () => {
  const { api } = createApp();
  assert.equal(api.orderById("o1").garment, "shirt");
});

test("Unknown order IDs return undefined", () => {
  const { api } = createApp();
  assert.equal(api.orderById("missing"), undefined);
});

test("Order status updates add a timeline entry", () => {
  const { api } = createApp();
  const original = {
    status: "requested",
    timeline: [{ status: "requested", note: "Created" }]
  };

  const updated = api.addStep(original, "accepted", "Accepted", "Tailor");

  assert.equal(updated.status, "accepted");
  assert.equal(updated.timeline.length, 2);
  assert.equal(updated.timeline[1].by, "Tailor");
  assert.equal(updated.timeline[1].note, "Accepted");
});

test("Order updates do not mutate the original timeline", () => {
  const { api } = createApp();
  const original = {
    status: "requested",
    timeline: [{ status: "requested", note: "Created" }]
  };

  const updated = api.addStep(original, "accepted", "Accepted", "Tailor");

  assert.equal(original.timeline.length, 1);
  assert.equal(updated.timeline.length, 2);
});

test("Saving an order updates only the matching order", () => {
  const { api } = createApp();
  const before = api.orders()[0];

  api.saveOrder("o1", order => ({ ...order, notes: "Updated notes" }));

  assert.equal(api.orderById("o1").notes, "Updated notes");
  assert.equal(before.notes, "Slim fit, two chest pockets.");
});

test("Tailors without reviews have no rating", () => {
  const { api } = createApp();
  assert.equal(api.rating("t1"), null);
});

test("Tailor rating averages multiple customer reviews", () => {
  const { api } = createApp();
  const original = api.orders()[0];

  api.DB.set("orders", [
    { ...original, review: { rating: 4, text: "Good" } },
    { ...original, id: "o2", review: { rating: 2, text: "Average" } }
  ]);

  const result = api.rating("t1");
  assert.equal(result.avg, "3.0");
  assert.equal(result.n, 2);
});
