import { test } from "node:test";
import assert from "node:assert/strict";
import {
  layout,
  price,
  house,
  change,
  rest,
  save,
  type Food,
} from "../src/recipe";
test("house and bare buns", () => {
  assert.equal(price(house), 880);
  assert.equal(price([]), 200);
  assert.deepEqual(
    layout(house).map((y) => +y.toFixed(3)),
    rest,
  );
  assert.deepEqual(
    layout(["Cheese"]).map((y) => +y.toFixed(3)),
    [0, 0.388, 0.463],
  );
});
test("overflow preserves history and undo works in rapid sequence", () => {
  const history: Food[][] = [];
  let r: Food[] = [...house];
  for (let i = 0; i < 2; i++) r = change(r, "Patty", history);
  assert.equal(price(r), 1380);
  assert.equal(change(r, "Patty", history), r);
  assert.equal(history.length, 2);
  for (let i = 0; i < 2; i++) r = change(r, "undo", history);
  assert.deepEqual(r, house);
});
test("move, remove, duplicate and update cart without mutation", () => {
  const h: Food[][] = [];
  const r: Food[] = ["Cheese", "Cheese", "Patty"];
  const a = change(r, { from: 2, to: 0 }, h);
  assert.deepEqual(a, ["Patty", "Cheese", "Cheese"]);
  const b = change(a, { from: 2 }, h);
  assert.deepEqual(b, ["Patty", "Cheese"]);
  const cart = save([], -1, r);
  cart[0].qty = 3;
  assert.deepEqual(save(cart, 0, b), [{ qty: 3, r: b }]);
  assert.deepEqual(cart[0].r, r);
});

import { opening, sample } from "../src/motion";
test("collapse rewinds and wrapping closes the crown", () => {
  const s = opening();
  const failed = { ...s, kind: "fail" as const, park: true };
  assert.equal(sample({ ...failed, t: 1.1 }).parts.length, 11);
  assert.equal(sample({ ...failed, t: 1.8 }).parts.length, 10);
  const wrapped = sample({ ...s, kind: "wrap", t: 2.4, park: true });
  assert.equal(wrapped.seal, 1);
  assert.equal(wrapped.parts.at(-1)?.pos, 1.46);
});
