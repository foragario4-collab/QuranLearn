import type { History } from "./review.ts";

export type Entry = { id: number; ar: string; de: string; sr?: string; pos: string; freq: number };

/** Übernimmt alte Schlüssel (Version 0.1.x) auf die Grundformen der Datenbank. */
export function migrateHistory(
  history: History,
  resolve: (key: string) => string | undefined,
): History {
  const result: History = {};
  for (const [key, value] of Object.entries(history)) {
    if (!value || typeof value.level !== "number" || typeof value.due !== "number")
      continue;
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
