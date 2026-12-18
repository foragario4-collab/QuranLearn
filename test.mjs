import { test } from "node:test";
import assert from "node:assert/strict";
import { data } from "./words.ts";
import { due, update } from "./review.ts";
test("frequency and unique keys", () => {
  assert.equal(new Set(data.map((w) => w[0])).size, data.length);
  assert.ok(data.every((w, i) => !i || data[i - 1][2] >= w[2]));
});
test("review follows word across rank changes", () => {
  let h = update({}, "a", false, 0);
  assert.deepEqual(due(["b", "a"], h, 599999), []);
  assert.deepEqual(due(["b", "a"], h, 600000), [1]);
  for (const days of [1, 3, 7, 14, 30, 30]) {
    h = update(h, "a", true, 0);
    assert.equal(h.a.due, days * 86400000);
  }
  assert.equal(update(h, "a", false, 0).a.level, 0);
});
