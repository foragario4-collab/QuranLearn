// Die zwölf Wörter aus Version 0.1.x: Reihenfolge = Nummer des eingebetteten Sprachclips.
// Wird für die Übernahme des alten Lernstands und die Offline-Aussprache genutzt.
export const legacyWords = [
  "مِنْ",
  "اللَّه",
  "فِي",
  "إِنَّ",
  "قَالَ",
  "عَلَىٰ",
  "الَّذِي",
  "لَا",
  "كَانَ",
  "مَا",
  "رَبّ",
  "إِلَىٰ",
];


// Version 0.1.0 speicherte nur Indizes in einer Liste ohne die zwei Verben.
export const firstVersionWords = legacyWords.filter(
  (k) => k !== "قَالَ" && k !== "كَانَ",
);
