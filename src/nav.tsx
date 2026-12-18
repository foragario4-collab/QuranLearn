import { createContext, useContext } from "react";
import type { AudioSource } from "expo-audio";
import type { Lemma } from "./data.tsx";
import { legacyWords } from "./legacy.ts";
import { normalize, wordAudio } from "./text.ts";

export type Route =
  | { name: "word"; id: number }
  | { name: "reader"; s: number; a?: number }
  | { name: "train"; ids: number[]; title: string; mode: TrainMode };

export type TrainMode = "learn" | "review" | "refresh" | "hard";

export type Nav = {
  tab: number;
  setTab: (tab: number) => void;
  push: (route: Route) => void;
  pop: () => void;
};

export const NavContext = createContext<Nav>({
  tab: 0,
  setTab: () => {},
  push: () => {},
  pop: () => {},
});
export const useNav = () => useContext(NavContext);

export const legacyClips: number[] = [
  require("../audio/0.mp3"),
  require("../audio/1.mp3"),
  require("../audio/2.mp3"),
  require("../audio/3.mp3"),
  require("../audio/4.mp3"),
  require("../audio/5.mp3"),
  require("../audio/6.mp3"),
  require("../audio/7.mp3"),
  require("../audio/8.mp3"),
  require("../audio/9.mp3"),
  require("../audio/10.mp3"),
  require("../audio/11.mp3"),
];

let legacyIds: Map<number, number> | null = null;

/** Aussprache eines Grundworts: offline-Clip für die ersten zwölf, sonst Rezitation des Wortes im Vers. */
export function lemmaSource(l: Lemma, lemmas: Lemma[]): AudioSource {
  if (!legacyIds) {
    const map = new Map<number, number>();
    legacyWords.forEach((w, i) => {
      const k = normalize(w);
      const hit = lemmas.find((x) => normalize(x.ar) === k);
      if (hit) map.set(hit.id, i);
    });
    legacyIds = map;
  }
  const i = legacyIds.get(l.id);
  return i !== undefined ? legacyClips[i] : wordAudio(l.s, l.a, l.w);
}
