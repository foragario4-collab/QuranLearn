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
import { feedback } from "./feedback.ts";
test("feedback for unanswered, correct and incorrect choices", () => {
  const colors = (answer) => [0, 1, 2].map((i) => feedback(i, 1, answer));
  assert.deepEqual(colors(null), ["neutral", "neutral", "neutral"]);
  assert.deepEqual(colors(1), ["neutral", "right", "neutral"]);
  assert.deepEqual(colors(2), ["neutral", "right", "wrong"]);
});
import { newer, checksum } from "./releases.ts";
test("stable upgrades only", () => {
  assert.ok(newer("v0.1.10", "0.1.2"));
  for (const tag of ["v0.1.2", "v0.0.9", "v1.0.0-beta", "../bad"])
    assert.equal(newer(tag, "0.1.2"), false);
});
test("checksum is bound to the APK", () => {
  const hash = "a".repeat(64);
  assert.equal(checksum(hash + "  QuranLearn.apk\n"), hash);
  assert.throws(() => checksum(hash + "  other.apk"));
});
