export type History = Record<string, { level: number; due: number }>;
export function update(
  history: History,
  key: string,
  right: boolean,
  now: number,
): History {
  const days = [1, 3, 7, 14, 30];
  const level = right
    ? Math.min((history[key]?.level || 0) + 1, days.length)
    : 0;
  return {
    ...history,
    [key]: { level, due: now + (right ? days[level - 1] * 86400000 : 600000) },
  };
}
export function due(keys: string[], history: History, now: number) {
  return keys.map((_, i) => i).filter((i) => history[keys[i]]?.due <= now);
}
