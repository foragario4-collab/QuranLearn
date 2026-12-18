export type Entry = {
  level: number;
  due: number;
  /** Wie oft das Wort falsch beantwortet wurde. */
  wrong?: number;
  /** Wie oft das Wort abgefragt wurde. */
  seen?: number;
  /** Zeitpunkt der letzten Abfrage. */
  last?: number;
};
export type History = Record<string, Entry>;

const DAYS = [1, 3, 7, 14, 30];

/** Normale Wiederholung: richtig → nächste Stufe, falsch → nach 10 Minuten wieder. */
export function update(history: History, key: string, right: boolean, now: number): History {
  const before = history[key];
  const level = right ? Math.min((before?.level || 0) + 1, DAYS.length) : 0;
  return {
    ...history,
    [key]: {
      ...before,
      level,
      due: now + (right ? DAYS[level - 1] * 86400000 : 600000),
      wrong: (before?.wrong ?? 0) + (right ? 0 : 1),
      seen: (before?.seen ?? 0) + 1,
      last: now,
    },
  };
}

/** Auffrischen vor der Fälligkeit: richtig ändert den Plan nicht, falsch setzt das Wort zurück. */
export function refresh(history: History, key: string, right: boolean, now: number): History {
  const before = history[key];
  if (!before || !right) return update(history, key, right, now);
  return { ...history, [key]: { ...before, seen: (before.seen ?? 0) + 1, last: now } };
}

export function due(keys: string[], history: History, now: number) {
  return keys.map((_, i) => i).filter((i) => history[keys[i]]?.due <= now);
}
