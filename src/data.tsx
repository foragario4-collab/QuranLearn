import React, { createContext, useContext, useMemo } from "react";
import { useSQLiteContext } from "expo-sqlite";

export type Lemma = {
  id: number;
  ar: string;
  de: string;
  sr: string;
  freq: number;
  root: string;
  pos: string;
  s: number;
  a: number;
  w: number;
  form: string;
  norm: string;
};

export type Surah = {
  id: number;
  ar: string;
  translit: string;
  de: string;
  sr: string;
  verses: number;
  place: string;
};

// [arabisch, Lemma-ID oder -1, Bedeutung (de), Grammatik (de), Bedeutung (sr), Grammatik (sr)]
export type Word = [string, number, string, string, string, string];

export type Verse = { s: number; a: number; ar: string; de: string; sr: string; words: string };

type Data = {
  lemmas: Lemma[];
  byId: Map<number, Lemma>;
  byKey: Map<string, Lemma>;
  surahs: Surah[];
  total: number;
};

const DataContext = createContext<Data | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const value = useMemo<Data>(() => {
    const lemmas = db.getAllSync<Lemma>(
      "SELECT id, ar, de, sr, freq, root, pos, s, a, w, form, norm FROM lemmas ORDER BY id",
    );
    const surahs = db.getAllSync<Surah>(
      "SELECT id, ar, translit, de, sr, verses, place FROM surahs ORDER BY id",
    );
    return {
      lemmas,
      byId: new Map(lemmas.map((l) => [l.id, l])),
      byKey: new Map(lemmas.map((l) => [l.ar, l])),
      surahs,
      total: lemmas.reduce((sum, l) => sum + l.freq, 0),
    };
  }, [db]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const value = useContext(DataContext);
  if (!value) throw Error("DataProvider fehlt");
  return value;
}
