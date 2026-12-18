import { toLatin } from "./script.ts";

// Gleiche Normalisierung wie beim Erzeugen der Datenbank (Feld "norm").
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const LETTERS: Record<string, string> = {
  "ٱ": "ا",
  "أ": "ا",
  "إ": "ا",
  "آ": "ا",
  "ى": "ي",
  "ئ": "ي",
  "ؤ": "و",
  "ة": "ه",
};

export function normalize(value: string) {
  return toLatin(value)
    .replace(MARKS, "")
    .replace(/[ٱأإآىئؤة]/g, (c) => LETTERS[c] ?? c)
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ")
    .trim();
}

export const pad3 = (n: number) => String(n).padStart(3, "0");

export const wordAudio = (s: number, a: number, w: number) =>
  `https://audio.qurancdn.com/wbw/${pad3(s)}_${pad3(a)}_${pad3(w)}.mp3`;

export const verseAudio = (s: number, a: number) =>
  `https://everyayah.com/data/Alafasy_128kbps/${pad3(s)}${pad3(a)}.mp3`;

export function shuffle<T>(list: T[]) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

export function posName(pos: string, names: Record<string, string>) {
  return pos
    .split("/")
    .map((p) => names[p] ?? p)
    .filter((p, i, all) => all.indexOf(p) === i)
    .join(" / ");
}

export function formatCount(n: number, locale = "de-DE") {
  try {
    return n.toLocaleString(locale);
  } catch {
    return String(n);
  }
}
