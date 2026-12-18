import type { History } from "./review.ts";

export type Entry = { id: number; ar: string; de: string; sr?: string; pos: string; freq: number };

/** Übernimmt alte Schlüssel (Version 0.1.x) auf die Grundformen der Datenbank. */
export function migrateHistory(history: History, resolve: (key: string) => string | undefined): History {
  const result: History = {};
  for (const [key, value] of Object.entries(history)) {
    if (!value || typeof value.level !== "number" || typeof value.due !== "number") continue;
    const target = resolve(key) ?? key;
    const before = result[target];
    if (!before || value.level > before.level) result[target] = value;
  }
  return result;
}

/** Fällige Wörter, das am längsten fällige zuerst. */
export function dueIds(lemmas: Entry[], history: History, now: number) {
  return lemmas
    .filter((l) => {
      const h = history[l.ar];
      return !!h && h.due <= now;
    })
    .sort((x, y) => history[x.ar].due - history[y.ar].due)
    .map((l) => l.id);
}

/** Fällige Wiederholungen + neue Wörter (gemerkte zuerst, dann nach Häufigkeit). */
export function buildRound(
  lemmas: Entry[],
  history: History,
  marked: string[],
  now: number,
  fresh = 10,
  dueLimit = 30,
) {
  const due = dueIds(lemmas, history, now).slice(0, dueLimit);
  const byKey = new Map(lemmas.map((l) => [l.ar, l]));
  const picked = new Set<number>(due);
  const added: number[] = [];
  const take = (l: Entry | undefined) => {
    if (!l || history[l.ar] || picked.has(l.id) || added.length >= fresh) return;
    picked.add(l.id);
    added.push(l.id);
  };
  for (const key of marked) take(byKey.get(key));
  for (const l of lemmas) {
    if (added.length >= fresh) break;
    take(l);
  }
  return [...due, ...added];
}

const first = (gloss: string) => gloss.split(/[,;]/)[0].trim();

/** Drei falsche Antworten mit anderer Bedeutung, möglichst gleiche Wortart. */
export function choices(
  target: Entry,
  lemmas: Entry[],
  random: () => number = Math.random,
  meaning: (e: Entry) => string = (e) => e.de,
) {
  const kind = target.pos.split("/")[0];
  const used = new Set([first(meaning(target))]);
  const result = [target.id];
  const pools = [
    lemmas.filter((l) => l.id !== target.id && l.pos.split("/")[0] === kind && l.freq >= 3),
    lemmas.filter((l) => l.id !== target.id),
  ];
  for (const pool of pools) {
    let tries = 0;
    while (result.length < 4 && pool.length && tries++ < 200) {
      const l = pool[Math.floor(random() * pool.length)];
      const g = first(meaning(l));
      if (used.has(g) || result.includes(l.id)) continue;
      used.add(g);
      result.push(l.id);
    }
  }
  for (let i = result.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [result[i], result[k]] = [result[k], result[i]];
  }
  return result;
}

/** Anteil der Wortvorkommen im Koran, die durch die gelernten Wörter abgedeckt sind. */
export function coverage(lemmas: Entry[], history: History, total: number) {
  if (!total) return 0;
  let sum = 0;
  for (const l of lemmas) if ((history[l.ar]?.level ?? 0) > 0) sum += l.freq;
  return sum / total;
}

/** Schwierigkeit: oft falsch, zuletzt falsch oder noch niedrige Stufe. */
export function difficulty(h: { level: number; wrong?: number; seen?: number } | undefined) {
  if (!h || !h.wrong) return 0;
  const seen = Math.max(h.seen ?? h.wrong, h.wrong);
  return h.wrong * 2 + (h.level === 0 ? 3 : 0) + (h.wrong / seen) * 4 - h.level;
}

/** Wörter, mit denen man sich schwer getan hat – die schwierigsten zuerst. */
export function hardIds(lemmas: Entry[], history: History, limit = 20) {
  return lemmas
    .map((l) => ({ id: l.id, d: difficulty(history[l.ar]) }))
    .filter((x) => x.d >= 2)
    .sort((a, b) => b.d - a.d)
    .slice(0, limit)
    .map((x) => x.id);
}

/** Tägliche Auffrischung: gelernte Wörter, schwierige und lange nicht gesehene zuerst. */
export function refreshIds(lemmas: Entry[], history: History, now: number, limit = 20) {
  return lemmas
    .filter((l) => (history[l.ar]?.level ?? 0) > 0 || (history[l.ar]?.seen ?? 0) > 0)
    .map((l) => {
      const h = history[l.ar];
      const days = (now - (h.last ?? 0)) / 86400000;
      return { id: l.id, score: difficulty(h) * 2 + Math.min(days, 60) - h.level };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.id);
}

/** Datum als Schlüssel (lokale Zeit), z. B. "2026-12-18". */
export function dayKey(time: number) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export type Streak = { days: number; last: string | null };

/** Lernserie fortschreiben, wenn heute geübt wurde. */
export function nextStreak(streak: Streak, now: number): Streak {
  const today = dayKey(now);
  if (streak.last === today) return streak;
  const yesterday = dayKey(now - 86400000);
  return { days: streak.last === yesterday ? streak.days + 1 : 1, last: today };
}

/** Serie, wie sie heute angezeigt wird (0, wenn gestern und heute nicht geübt wurde). */
export function currentStreak(streak: Streak, now: number) {
  return streak.last === dayKey(now) || streak.last === dayKey(now - 86400000) ? streak.days : 0;
}
