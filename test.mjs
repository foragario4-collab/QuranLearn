import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { refresh, update } from "./src/review.ts";
import { feedback } from "./src/feedback.ts";
import { newer, checksum } from "./src/releases.ts";
import {
  buildRound,
  choices,
  coverage,
  currentStreak,
  dueIds,
  hardIds,
  migrateHistory,
  nextStreak,
  refreshIds,
} from "./src/progress.ts";
import { normalize } from "./src/text.ts";
import { firstVersionWords, legacyWords } from "./src/legacy.ts";
import { toCyrillic, toLatin } from "./src/script.ts";

const db = new DatabaseSync("./assets/quran-v3.db", { readOnly: true });
const lemmas = db.prepare("SELECT id, ar, de, sr, freq, pos, norm FROM lemmas ORDER BY id").all();

test("database is complete", () => {
  assert.equal(db.prepare("SELECT COUNT(*) n FROM surahs").get().n, 114);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM verses").get().n, 6236);
  assert.equal(db.prepare("SELECT SUM(verses) n FROM surahs").get().n, 6236);
  const words = db.prepare("SELECT words FROM verses").all();
  let count = 0;
  for (const row of words) {
    const list = JSON.parse(row.words);
    for (const w of list) {
      assert.equal(w.length, 6);
      if (w[1] >= 0) assert.ok(w[2] && w[4], "Bedeutung fehlt");
      assert.ok(w[0].length > 0);
      if (w[1] >= 0) assert.ok(w[1] < lemmas.length);
    }
    count += list.length;
  }
  assert.equal(count, 77429);
  assert.ok(lemmas.every((l) => l.de && l.de.trim().length > 0));
  assert.ok(lemmas.every((l) => l.sr && l.sr.trim().length > 0 && !/[\u0400-\u04ff]/.test(l.sr)));
  assert.equal(db.prepare("SELECT COUNT(*) n FROM verses WHERE sr IS NULL OR sr = ''").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM surahs WHERE sr IS NULL OR sr = ''").get().n, 0);
  assert.equal(new Set(lemmas.map((l) => l.ar)).size, lemmas.length);
  assert.ok(lemmas.every((l, i) => !i || lemmas[i - 1].freq >= l.freq));
});

test("search normalization matches the database", () => {
  const like = (q) =>
    db.prepare("SELECT COUNT(*) n FROM verses WHERE norm LIKE ?").get("%" + normalize(q) + "%").n;
  assert.ok(like("Barmherzig") > 100);
  assert.ok(like("BARMHERZIG") > 100);
  assert.ok(like("الرحمن") > 30);
  assert.ok(like("ٱلرَّحْمَٰنِ") > 30);
  assert.ok(like("Milostiv") > 100);
  assert.ok(like("милостив") > 100);
  assert.ok(like("Gospodar") > 100);
  assert.ok(like("tražiti") > 0 && like("trazitI") === like("tražiti"));
});

test("old progress keys map to the most frequent base form", () => {
  const skeleton = new Map();
  for (const l of lemmas) if (!skeleton.has(normalize(l.ar))) skeleton.set(normalize(l.ar), l.ar);
  const resolve = (k) => skeleton.get(normalize(k));
  const old = Object.fromEntries(legacyWords.map((k, i) => [k, { level: (i % 3) + 1, due: 5 }]));
  const migrated = migrateHistory(old, resolve);
  assert.equal(Object.keys(migrated).length, 12);
  const glosses = Object.keys(migrated).map((k) => lemmas.find((l) => l.ar === k).de);
  assert.ok(glosses.includes("von, aus"));
  assert.ok(glosses.includes("Allah"));
  assert.ok(glosses.includes("sagen"));
  assert.equal(firstVersionWords.length, 10);
});

test("rounds: due words first, then marked, then by frequency", () => {
  const history = { [lemmas[5].ar]: { level: 1, due: 10 }, [lemmas[0].ar]: { level: 2, due: 99999 } };
  const round = buildRound(lemmas, history, [lemmas[900].ar], 100, 10);
  assert.equal(round[0], 5);
  assert.equal(round[1], 900);
  assert.equal(round.length, 11);
  assert.ok(!round.includes(0));
  assert.deepEqual(dueIds(lemmas, history, 100), [5]);
});

test("choices are four distinct meanings including the answer", () => {
  for (const target of [lemmas[0], lemmas[6], lemmas[400], lemmas[4700]]) {
    const ids = choices(target, lemmas);
    assert.equal(ids.length, 4);
    assert.ok(ids.includes(target.id));
    assert.equal(new Set(ids).size, 4);
    const firsts = ids.map((id) => lemmas[id].de.split(/[,;]/)[0].trim());
    assert.equal(new Set(firsts).size, 4);
  }
});

test("coverage counts learned words only", () => {
  const total = lemmas.reduce((s, l) => s + l.freq, 0);
  assert.equal(coverage(lemmas, {}, total), 0);
  const c = coverage(lemmas, { [lemmas[0].ar]: { level: 1, due: 0 } }, total);
  assert.ok(c > 0.04 && c < 0.05);
});

test("review intervals", () => {
  let h = update({}, "a", false, 0);
  assert.equal(h.a.due, 600000);
  for (const days of [1, 3, 7, 14, 30, 30]) {
    h = update(h, "a", true, 0);
    assert.equal(h.a.due, days * 86400000);
  }
  assert.equal(update(h, "a", false, 0).a.level, 0);
});

test("feedback for unanswered, correct and incorrect choices", () => {
  const colors = (answer) => [0, 1, 2].map((i) => feedback(i, 1, answer));
  assert.deepEqual(colors(null), ["neutral", "neutral", "neutral"]);
  assert.deepEqual(colors(1), ["neutral", "right", "neutral"]);
  assert.deepEqual(colors(2), ["neutral", "right", "wrong"]);
});

test("stable upgrades only", () => {
  assert.ok(newer("v0.2.0", "0.1.2"));
  assert.ok(newer("v0.10.0", "0.2.0"));
  for (const tag of ["v0.2.0", "v0.1.9", "v1.0.0-beta", "../bad"]) assert.equal(newer(tag, "0.2.0"), false);
});

test("checksum is bound to the APK", () => {
  const hash = "a".repeat(64);
  assert.equal(checksum(hash + "  QuranLearn.apk\n"), hash);
  assert.throws(() => checksum(hash + "  other.apk"));
});

test("serbian script conversion", () => {
  assert.equal(toCyrillic("Ljudi i njihov džin"), "Људи и њихов џин");
  assert.equal(toCyrillic("Otvori GitHub"), "Отвори GitHub");
  assert.equal(toLatin("Џин, Љубав, Њива, ђак"), "Džin, Ljubav, Njiva, đak");
  const sample = ["Gospodar", "svetovi", "uputiti na pravi put", "Džehennem", "ljudi", "činiti nered", "đumbir"];
  for (const w of sample) assert.equal(toLatin(toCyrillic(w)), w);
});

test("mistakes are counted and refresh keeps the schedule", () => {
  let h = update({}, "a", false, 0);
  h = update(h, "a", true, 1000);
  assert.equal(h.a.wrong, 1);
  assert.equal(h.a.seen, 2);
  const before = h.a.due;
  h = refresh(h, "a", true, 5000);
  assert.equal(h.a.due, before);
  assert.equal(h.a.level, 1);
  assert.equal(h.a.last, 5000);
  h = refresh(h, "a", false, 6000);
  assert.equal(h.a.level, 0);
  assert.equal(h.a.wrong, 2);
});

test("difficult words and daily refresh", () => {
  const day = 86400000;
  const history = {
    [lemmas[0].ar]: { level: 3, due: 0, wrong: 0, seen: 3, last: 10 * day },
    [lemmas[1].ar]: { level: 0, due: 0, wrong: 3, seen: 4, last: 10 * day },
    [lemmas[2].ar]: { level: 2, due: 0, wrong: 1, seen: 3, last: 1 * day },
  };
  assert.deepEqual(hardIds(lemmas, history), [1]);
  const daily = refreshIds(lemmas, history, 11 * day);
  assert.equal(daily.length, 3);
  assert.equal(daily[0], 1);
});

test("learning streak", () => {
  const day = 86400000;
  const t0 = new Date(2026, 11, 18, 12).getTime();
  let st = nextStreak({ days: 0, last: null }, t0);
  assert.equal(st.days, 1);
  assert.equal(nextStreak(st, t0 + 1000), st);
  st = nextStreak(st, t0 + day);
  assert.equal(st.days, 2);
  assert.equal(currentStreak(st, t0 + 2 * day), 2);
  assert.equal(currentStreak(st, t0 + 3 * day), 0);
  assert.equal(nextStreak(st, t0 + 4 * day).days, 1);
});

test("serbian possessives agree with the noun", () => {
  const all = db.prepare("SELECT words FROM verses").all().flatMap((r) => JSON.parse(r.words).map((w) => w[4]));
  const has = (x) => all.some((w) => w.includes(x));
  for (const ok of ["njegovo znanje", "njihovo srce", "njegova ruka", "njihovi očevi", "vaše žene", "njegov deo", "njegova milost"])
    assert.ok(has(ok), ok);
  for (const bad of ["njegov znanje", "njihove srce", "njihovo deo", "njegov blagodat"]) assert.ok(!has(bad), bad);
});
