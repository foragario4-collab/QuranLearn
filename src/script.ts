// Umschrift zwischen serbischer Latinica und Ćirilica.
const LAT = ["Dž", "DŽ", "dž", "Lj", "LJ", "lj", "Nj", "NJ", "nj"];
const LAT_C = ["Џ", "Џ", "џ", "Љ", "Љ", "љ", "Њ", "Њ", "њ"];
const SINGLE: Record<string, string> = {
  a: "а",
  b: "б",
  c: "ц",
  č: "ч",
  ć: "ћ",
  d: "д",
  đ: "ђ",
  e: "е",
  f: "ф",
  g: "г",
  h: "х",
  i: "и",
  j: "ј",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  r: "р",
  s: "с",
  š: "ш",
  t: "т",
  u: "у",
  v: "в",
  z: "з",
  ž: "ж",
};
// Eigennamen, Marken und Umschriften bleiben in Latinica.
const KEEP = new Set([
  "GitHub",
  "GitHubu",
  "Android",
  "Androidu",
  "Piper",
  "Kareem",
  "Amiri",
  "Quran",
  "QuranLearn",
  "QuranEnc.com",
  "GNU",
  "GPL",
  "SIL",
  "Open",
  "Font",
  "License",
  "Corpus",
  "Arabic",
  "Quranic",
  "Mishary",
  "Rashid",
  "Alafasy",
  "Rowwad",
  "Bubenheim",
  "Nadeem",
  "Elyas",
  "Frank",
  "everyayah.com",
  "quran.com",
  "quran-morphology",
]);
const FOREIGN = /[qwxyāīūḥṣṭḍẓʿʾ]/i;

/** Serbische Latinica → Ćirilica (Digraphe lj, nj, dž zuerst), Wort für Wort. */
export function toCyrillic(text: string) {
  return text.replace(/[\p{L}\d][\p{L}\d.'’-]*/gu, (word) => {
    const bare = word.replace(/[.’'-]+$/, "");
    if (KEEP.has(bare) || FOREIGN.test(word) || /\.[a-z]/.test(word)) return word;
    return convert(word);
  });
}

function convert(text: string) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const two = text.slice(i, i + 2);
    const k = LAT.indexOf(two);
    if (k >= 0) {
      out += LAT_C[k];
      i++;
      continue;
    }
    const c = text[i];
    const lower = c.toLowerCase();
    const m = SINGLE[lower];
    out += m ? (c === lower ? m : m.toUpperCase()) : c;
  }
  return out;
}

const CYR: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  ђ: "đ",
  е: "e",
  ж: "ž",
  з: "z",
  и: "i",
  ј: "j",
  к: "k",
  л: "l",
  љ: "lj",
  м: "m",
  н: "n",
  њ: "nj",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  ћ: "ć",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "č",
  џ: "dž",
  ш: "š",
};
/** Serbische Ćirilica → Latinica. */
export function toLatin(text: string) {
  let out = "";
  for (const c of text) {
    const lower = c.toLowerCase();
    const m = CYR[lower];
    if (!m) out += c;
    else if (c === lower) out += m;
    else out += m[0].toUpperCase() + m.slice(1);
  }
  return out;
}
