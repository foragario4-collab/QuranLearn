import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import Storage from "expo-sqlite/kv-store";
import { refresh, update, type History } from "./review.ts";
import { dayKey, migrateHistory, nextStreak, type Streak } from "./progress.ts";
import { firstVersionWords } from "./legacy.ts";
import { normalize } from "./text.ts";
import { useData } from "./data.tsx";
import { useI18n } from "./i18n.tsx";

export type Place = { s: number; a: number };
export type Reminder = { on: boolean; hour: number };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    if (raw == null) return fallback;
    const value = JSON.parse(raw);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

let warned = false;
let warning = { title: "Speichern fehlgeschlagen", text: "Der Fortschritt konnte nicht gespeichert werden." };
function write(key: string, value: unknown) {
  try {
    Storage.setItemSync(key, JSON.stringify(value));
  } catch {
    if (!warned) {
      warned = true;
      Alert.alert(warning.title, warning.text);
    }
  }
}

type Store = {
  history: History;
  marked: string[];
  lastRead: Place | null;
  bookmark: Place | null;
  read: Record<string, number>;
  streak: Streak;
  dailyDone: string | null;
  reminder: Reminder;
  answer: (key: string, right: boolean, refreshOnly?: boolean) => void;
  finishDaily: () => void;
  setReminder: (r: Reminder) => void;
  toggleMark: (key: string) => void;
  setLastRead: (place: Place) => void;
  setBookmark: (place: Place | null) => void;
  markRead: (s: number, a: number) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { lemmas } = useData();
  const { s } = useI18n();
  warning = { title: s.saveFailed, text: s.saveFailedText };

  const [history, setHistory] = useState<History>(() => {
    const current = read<History | null>("review-v2", null);
    if (current && typeof current === "object") return current;
    // Lernstand aus Version 0.1.x übernehmen
    const skeleton = new Map<string, string>();
    for (const l of lemmas) {
      const k = normalize(l.ar);
      if (!skeleton.has(k)) skeleton.set(k, l.ar); // Liste ist nach Häufigkeit sortiert
    }
    const resolve = (key: string) => skeleton.get(normalize(key));
    let old = read<History>("review-v1", {});
    if (!Object.keys(old).length) {
      const known = read<number[]>("known", []);
      old = Object.fromEntries(
        (Array.isArray(known) ? known : [])
          .filter((i) => typeof i === "number" && firstVersionWords[i])
          .map((i) => [firstVersionWords[i], { level: 1, due: 0 }]),
      );
    }
    const migrated = migrateHistory(old, resolve);
    write("review-v2", migrated);
    return migrated;
  });
  const [marked, setMarked] = useState<string[]>(() => {
    const v = read<string[]>("marked-v1", []);
    return Array.isArray(v) ? v : [];
  });
  const [lastRead, setLast] = useState<Place | null>(() => read("lastread-v1", null));
  const [bookmark, setMark] = useState<Place | null>(() => read("bookmark-v1", null));
  const [readMap, setRead] = useState<Record<string, number>>(() => read("read-v1", {}));
  const [streak, setStreak] = useState<Streak>(() => read("streak-v1", { days: 0, last: null }));
  const [dailyDone, setDailyDone] = useState<string | null>(() => read("daily-v1", null));
  const [reminder, setReminderState] = useState<Reminder>(() => read("reminder-v1", { on: false, hour: 18 }));
  const streakRef = useRef(streak);
  streakRef.current = streak;

  const historyRef = useRef(history);
  historyRef.current = history;
  const readRef = useRef(readMap);
  readRef.current = readMap;
  const lastRef = useRef(lastRead);
  lastRef.current = lastRead;

  const answer = useCallback((key: string, right: boolean, refreshOnly?: boolean) => {
    const now = Date.now();
    const next = (refreshOnly ? refresh : update)(historyRef.current, key, right, now);
    historyRef.current = next;
    setHistory(next);
    write("review-v2", next);
    const st = nextStreak(streakRef.current, now);
    if (st !== streakRef.current) {
      streakRef.current = st;
      setStreak(st);
      write("streak-v1", st);
    }
  }, []);

  const finishDaily = useCallback(() => {
    const today = dayKey(Date.now());
    setDailyDone(today);
    write("daily-v1", today);
  }, []);

  const setReminder = useCallback((r: Reminder) => {
    setReminderState(r);
    write("reminder-v1", r);
  }, []);

  const toggleMark = useCallback((key: string) => {
    setMarked((list) => {
      const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
      write("marked-v1", next);
      return next;
    });
  }, []);

  const setLastRead = useCallback((place: Place) => {
    const last = lastRef.current;
    if (last && last.s === place.s && last.a === place.a) return;
    lastRef.current = place;
    setLast(place);
    write("lastread-v1", place);
  }, []);

  const setBookmark = useCallback((place: Place | null) => {
    setMark(place);
    write("bookmark-v1", place);
  }, []);

  const markRead = useCallback((s: number, a: number) => {
    const current = readRef.current;
    if ((current[s] ?? 0) >= a) return;
    const next = { ...current, [s]: a };
    readRef.current = next;
    setRead(next);
    write("read-v1", next);
  }, []);

  const value = useMemo<Store>(
    () => ({
      history,
      marked,
      lastRead,
      bookmark,
      read: readMap,
      streak,
      dailyDone,
      reminder,
      answer,
      finishDaily,
      setReminder,
      toggleMark,
      setLastRead,
      setBookmark,
      markRead,
    }),
    [
      history,
      marked,
      lastRead,
      bookmark,
      readMap,
      streak,
      dailyDone,
      reminder,
      answer,
      finishDaily,
      setReminder,
      toggleMark,
      setLastRead,
      setBookmark,
      markRead,
    ],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw Error("StoreProvider fehlt");
  return value;
}
