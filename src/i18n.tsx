import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import Storage from "expo-sqlite/kv-store";
import { toCyrillic, toLatin } from "./script.ts";

export type Lang = "de" | "sr-Latn" | "sr-Cyrl";
export const LANGS: { key: Lang; label: string }[] = [
  { key: "de", label: "Deutsch" },
  { key: "sr-Latn", label: "Srpski (latinica)" },
  { key: "sr-Cyrl", label: "Српски (ћирилица)" },
];

const de = {
  tabs: ["Heute", "Wörter", "Lernen", "Koran", "Profil"],
  loadError: "Die Korandaten konnten nicht geladen werden. Bitte starte die App neu.",
  back: "Zurück",
  backTo: (x: string) => "Zurück zu " + x,
  close: "Schließen",
  clearSearch: "Suche löschen",
  // Heute
  today: "Heute",
  vocabulary: "Dein Wortschatz",
  ofWords: (n: string) => `von ${n} Wörtern`,
  coverageLine: (p: string) => `Damit verstehst du ${p} % aller Wörter im Koran.`,
  startTraining: "Training starten",
  roundDetail: (n: number) => `${n} Wiederholungen + neue Wörter`,
  roundNew: "10 neue Wörter nach Häufigkeit",
  reviewOnly: (n: number) => "Nur wiederholen · " + n,
  nextReview: "Nächste Wiederholung",
  continueReading: "Weiterlesen",
  surahVerseOf: (s: number, a: number, n: number) => `Sure ${s} · Vers ${a} von ${n}`,
  quranArabic: "Koranarabisch",
  lessonArticle: "Der bestimmte Artikel",
  lesson1: "Lektion 1",
  fatihaWords: "Al-Fātiḥa Wort für Wort",
  fatihaDetail: "Sure 1 · 7 Verse",
  training: "Training",
  review: "Wiederholung",
  // Wörter
  words: "Wörter",
  wordsNote: (n: string) => `Alle ${n} Grundwörter des Korans, nach Häufigkeit sortiert.`,
  wordSearch: "Deutsch oder Arabisch suchen",
  all: "Alle",
  learned: "Gelernt",
  marked: "Gemerkt",
  emptyMarked: "Noch keine Wörter gemerkt. Tippe im Koran auf ein Wort und wähle „Zum Lernen merken“.",
  emptyLearned: "Noch keine Wörter gelernt. Starte ein Training unter Heute.",
  noHits: "Keine Treffer.",
  times: (n: string) => `${n} Mal`,
  learnedA11y: "gelernt",
  // Wort
  listen: "Aussprache anhören",
  root: "Wurzel",
  inQuran: (n: string) => `${n} × im Koran`,
  rank: (n: number) => "Rang " + n,
  lastRight: "Zuletzt richtig erkannt.",
  lastWrong: "Zuletzt falsch beantwortet.",
  markedRemove: "Gemerkt – entfernen",
  markToLearn: "Zum Lernen merken",
  occFirst: "Vorkommen · die ersten 60 Verse",
  occIn: (n: number) => `Vorkommen in ${n} ${n === 1 ? "Vers" : "Versen"}`,
  pos: { V: "Verb", N: "Nomen", P: "Partikel", PN: "Eigenname" } as Record<string, string>,
  // Training
  endTraining: "Training beenden",
  ofRight: (r: number, n: number) => `${r} von ${n} richtig`,
  wrongComeBack:
    "Diese Wörter hast du falsch beantwortet. Teste sie gleich noch einmal – sonst kommen sie in zehn Minuten wieder dran.",
  allRight: "Alles richtig. Die Wörter kommen nach und nach zur Wiederholung.",
  retestWrong: (n: number) => `Falsche Wörter nochmal testen · ${n}`,
  done: "Fertig",
  progress: (title: string, i: number, n: number) => `${title} · ${i} von ${n}`,
  question: "Was bedeutet das Wort?",
  next: "Weiter",
  result: "Ergebnis",
  showInQuran: "Wort im Koran ansehen",
  occurrences: (n: string) => `${n} Vorkommen`,
  right: "richtig",
  wrong: "falsch",
  // Lernen
  learn: "Lernen",
  lessonIntro:
    "Der Artikel al- (ال) steht direkt vor dem Hauptwort und wird mit ihm zusammengeschrieben. Arabisch liest man von rechts nach links.",
  aBook: "ein Buch · kitābun",
  theBook: "das Buch · al-kitābu",
  lessonQuestion: "Wie schreibt man „der Herr“?",
  hintWrong: "Hier fehlt der Artikel. Das heißt „ein Herr“.",
  hintRight: "Richtig! Vor r wird das l des Artikels nicht gesprochen: ar-rabb.",
  tryIt: "Ausprobieren",
  tryText:
    "Im ersten Vers der Al-Fātiḥa steht der Artikel vor ar-raḥmān und ar-raḥīm – auch hier vor r, also ohne gesprochenes l. Tippe auf die Wörter, um ihre Bedeutung zu sehen.",
  openFatiha: "Al-Fātiḥa öffnen",
  // Koran
  quran: "Koran",
  verseSearch: "In Versen suchen",
  bookmark: "Lesezeichen",
  more200: "Mehr als 200 Verse gefunden – die ersten 200:",
  found: (n: string) => `${n} Verse gefunden`,
  noVerses: "Keine Verse gefunden.",
  surahs114: "114 Suren",
  verses: (n: number) => `${n} Verse`,
  readCount: (n: number) => `${n} gelesen`,
  surahA11y: (n: number, name: string, v: number, done: boolean) =>
    `Sure ${n}, ${name}, ${v} Verse${done ? ", gelesen" : ""}`,
  // Leser
  surahMeta: (n: number, tr: string, v: number, place: string) => `Sure ${n} · ${tr} · ${v} Verse · ${place}`,
  places: { mecca: "mekkanisch", medina: "medinensisch" } as Record<string, string>,
  basmala: "Im Namen Allahs, des Allerbarmers, des Barmherzigen",
  tapHint: "Tippe auf ein Wort für Bedeutung, Grammatik und Aussprache.",
  stopRecitation: "Rezitation stoppen",
  playVerse: (a: number) => `Vers ${a} anhören`,
  removeBookmark: "Lesezeichen entfernen",
  setBookmark: "Lesezeichen setzen",
  wordN: (n: number) => "Wort " + n,
  playWord: "Wort anhören",
  baseForm: "Grundform",
  learnedMark: " · gelernt",
  allOccurrences: "Alle Vorkommen ansehen",
  // Profil
  profile: "Profil",
  statLearned: "Wörter gelernt",
  statMarked: "gemerkt",
  statVerses: "Verse gelesen",
  statSurahs: "Suren gelesen",
  coverage: "Textabdeckung",
  coverageText: (p: string) =>
    `Deine gelernten Wörter machen ${p} % des Korantexts aus. Der Fortschritt bleibt auf diesem Gerät.`,
  settings: "Einstellungen",
  language: "Sprache",
  sources: "Quellen",
  sourceText:
    "Arabischer Text, Wortgrenzen, Grundformen und Grammatik: Quranic Arabic Corpus (Morphologie 0.4, GNU GPL), bearbeitet von „quran-morphology“.\n\n" +
    "Deutsche Übersetzung: Frank Bubenheim und Nadeem Elyas, herausgegeben vom König-Fahd-Komplex zum Druck des Heiligen Qur’ân, bereitgestellt über QuranEnc.com. Serbische Übersetzung: Rowwad Translation Center (QuranEnc.com). Beide Texte werden unverändert wiedergegeben.\n\n" +
    "Wort-für-Wort-Bedeutungen und Grammatikhinweise sind automatisch erstellte Lernhilfen für die Grundformen. Sie geben nicht immer die Bedeutung im jeweiligen Vers wieder; maßgeblich ist die Übersetzung unter dem Vers.\n\n" +
    "Rezitation: Mishary Rashid Alafasy (everyayah.com), einzelne Wörter: quran.com. Beides wird online geladen. Die Aussprache der ersten zwölf Lernwörter ist synthetisch (Piper, Stimme Kareem) und offline verfügbar.\n\n" +
    "Schrift: Amiri Quran (SIL Open Font License).",
  // Audio, Speicher
  noPlayback: "Wiedergabe nicht möglich",
  noPlaybackText: "Die Rezitation wird online geladen. Prüfe deine Internetverbindung.",
  playbackFailed: "Wiedergabe fehlgeschlagen",
  tryAgain: "Bitte versuche es erneut.",
  saveFailed: "Speichern fehlgeschlagen",
  saveFailedText: "Der Fortschritt konnte nicht gespeichert werden.",
  // Einrichtung
  welcome: "Willkommen bei QuranLearn",
  chooseLanguage: "Wähle die Sprache der App. Du kannst sie später im Profil ändern.",
  continue: "Weiter",
  // Neu in 0.4
  streak: (n: number) => (n === 1 ? "1 Tag in Folge gelernt" : `${n} Tage in Folge gelernt`),
  daily: "Tägliche Auffrischung",
  dailyDetail: (n: number) => `${n} gelernte Wörter wiederholen`,
  dailyDone: "Heute schon aufgefrischt – nochmal?",
  hard: "Schwierige Wörter",
  hardDetail: (n: number) => `${n} Wörter, bei denen du Fehler gemacht hast`,
  repeatRound: "Ganze Runde nochmal",
  questionReverse: "Welches arabische Wort bedeutet das?",
  inQuranShort: "Wort im Koran ansehen",
  reminder: "Tägliche Erinnerung",
  reminderNote:
    "Erinnert dich jeden Tag zur gewählten Uhrzeit an die Auffrischung. Funktioniert ohne Internet.",
  reminderTitle: "QuranLearn",
  reminderBody: "Zeit für deine tägliche Auffrischung.",
  reminderDenied:
    "Benachrichtigungen sind nicht erlaubt. Erlaube sie in den Android-Einstellungen für QuranLearn.",
  hour: (h: number) => `${h}:00`,
  // Updates
  u: {
    failedDownload: "Download fehlgeschlagen. Prüfe Internetverbindung und freien Speicher.",
    loading: "Update wird geladen …",
    unverified: "Die Datei konnte nicht bestätigt werden. Installation abgebrochen.",
    comparing: "Prüfsumme wird verglichen …",
    noInstaller: "Android konnte die Installation nicht öffnen.",
    confirm: "Bestätige die Installation in Android.",
    blocked:
      "Falls Android die Installation blockiert hat, erlaube sie für QuranLearn und tippe erneut auf Aktualisieren.",
    openGithub: "GitHub öffnen",
    searching: "Suche nach Updates …",
    available: (v: string) => `Version ${v} ist verfügbar.`,
    availableTitle: "Update verfügbar",
    availableText: (v: string) => `QuranLearn ${v} herunterladen? Android fragt vor der Installation nach.`,
    later: "Später",
    update: "Aktualisieren",
    upToDate: "Du bist auf dem aktuellen Stand.",
    checkFailed: "Prüfung fehlgeschlagen. Versuche es später erneut.",
    autoFailed: "Automatische Prüfung nicht möglich.",
    daily: "Beim Start täglich nach Updates auf GitHub suchen",
    dailyA11y: "Automatische Update-Prüfung",
    search: "Nach Updates suchen",
  },
};

export type Strings = typeof de;

const sr: Strings = {
  tabs: ["Danas", "Reči", "Učenje", "Kur'an", "Profil"],
  loadError: "Podaci Kur'ana nisu mogli da se učitaju. Ponovo pokreni aplikaciju.",
  back: "Nazad",
  backTo: (x: string) => "Nazad na " + x,
  close: "Zatvori",
  clearSearch: "Obriši pretragu",
  today: "Danas",
  vocabulary: "Tvoj rečnik",
  ofWords: (n: string) => `od ${n} reči`,
  coverageLine: (p: string) => `Time razumeš ${p} % svih reči u Kur'anu.`,
  startTraining: "Započni vežbu",
  roundDetail: (n: number) => `Ponavljanja: ${n} + nove reči`,
  roundNew: "10 novih reči po učestalosti",
  reviewOnly: (n: number) => "Samo ponavljanje · " + n,
  nextReview: "Sledeće ponavljanje",
  continueReading: "Nastavi čitanje",
  surahVerseOf: (s: number, a: number, n: number) => `Sura ${s} · ajet ${a} od ${n}`,
  quranArabic: "Kur'anski arapski",
  lessonArticle: "Određeni član",
  lesson1: "Lekcija 1",
  fatihaWords: "El-Fatiha reč po reč",
  fatihaDetail: "Sura 1 · 7 ajeta",
  training: "Vežba",
  review: "Ponavljanje",
  words: "Reči",
  wordsNote: (n: string) => `Svih ${n} osnovnih reči Kur'ana, poređanih po učestalosti.`,
  wordSearch: "Traži na srpskom ili arapskom",
  all: "Sve",
  learned: "Naučene",
  marked: "Sačuvane",
  emptyMarked: "Još nema sačuvanih reči. U Kur'anu dodirni reč i izaberi „Sačuvaj za učenje“.",
  emptyLearned: "Još nema naučenih reči. Započni vežbu pod Danas.",
  noHits: "Nema rezultata.",
  times: (n: string) => `${n} puta`,
  learnedA11y: "naučena",
  listen: "Poslušaj izgovor",
  root: "Koren",
  inQuran: (n: string) => `${n} × u Kur'anu`,
  rank: (n: number) => "Mesto " + n,
  lastRight: "Poslednji put tačno.",
  lastWrong: "Poslednji put netačno.",
  markedRemove: "Sačuvano – ukloni",
  markToLearn: "Sačuvaj za učenje",
  occFirst: "Pojavljivanja · prvih 60 ajeta",
  occIn: (n: number) => `Pojavljivanja · ajeta: ${n}`,
  pos: { V: "Glagol", N: "Imenica", P: "Rečca", PN: "Vlastito ime" },
  endTraining: "Završi vežbu",
  ofRight: (r: number, n: number) => `${r} od ${n} tačno`,
  wrongComeBack: "Ove reči si pogrešio. Testiraj ih odmah još jednom – inače se vraćaju za deset minuta.",
  allRight: "Sve tačno. Reči će se postepeno vraćati na ponavljanje.",
  retestWrong: (n: number) => `Ponovo testiraj pogrešne reči · ${n}`,
  done: "Gotovo",
  progress: (title: string, i: number, n: number) => `${title} · ${i} od ${n}`,
  question: "Šta znači ova reč?",
  next: "Dalje",
  result: "Rezultat",
  showInQuran: "Vidi reč u Kur'anu",
  occurrences: (n: string) => `Pojavljivanja: ${n}`,
  right: "tačno",
  wrong: "netačno",
  learn: "Učenje",
  lessonIntro:
    "Član el- (ال) stoji odmah ispred imenice i piše se zajedno s njom. Arapski se čita sa desna na levo.",
  aBook: "neka knjiga · kitābun",
  theBook: "ta knjiga · al-kitābu",
  lessonQuestion: "Kako se piše „Gospodar“ sa članom?",
  hintWrong: "Ovde nedostaje član. To znači „neki gospodar“.",
  hintRight: "Tačno! Ispred r se l iz člana ne izgovara: ar-rabb.",
  tryIt: "Isprobaj",
  tryText:
    "U prvom ajetu El-Fatihe član stoji ispred ar-raḥmān i ar-raḥīm – i ovde ispred r, dakle bez izgovorenog l. Dodirni reči da vidiš njihovo značenje.",
  openFatiha: "Otvori El-Fatihu",
  quran: "Kur'an",
  verseSearch: "Pretraži ajete",
  bookmark: "Obeleživač",
  more200: "Pronađeno više od 200 ajeta – prvih 200:",
  found: (n: string) => `Pronađeno ajeta: ${n}`,
  noVerses: "Nema pronađenih ajeta.",
  surahs114: "114 sura",
  verses: (n: number) => `Ajeta: ${n}`,
  readCount: (n: number) => `pročitano: ${n}`,
  surahA11y: (n: number, name: string, v: number, done: boolean) =>
    `Sura ${n}, ${name}, ajeta: ${v}${done ? ", pročitana" : ""}`,
  surahMeta: (n: number, tr: string, v: number, place: string) =>
    `Sura ${n} · ${tr} · ajeta: ${v} · ${place}`,
  places: { mecca: "mekanska", medina: "medinska" },
  basmala: "U ime Allaha, Milostivog, Samilosnog",
  tapHint: "Dodirni reč za značenje, gramatiku i izgovor.",
  stopRecitation: "Zaustavi učenje",
  playVerse: (a: number) => `Poslušaj ajet ${a}`,
  removeBookmark: "Ukloni obeleživač",
  setBookmark: "Postavi obeleživač",
  wordN: (n: number) => "Reč " + n,
  playWord: "Poslušaj reč",
  baseForm: "Osnovni oblik",
  learnedMark: " · naučena",
  allOccurrences: "Sva pojavljivanja",
  profile: "Profil",
  statLearned: "naučenih reči",
  statMarked: "sačuvano",
  statVerses: "pročitanih ajeta",
  statSurahs: "pročitanih sura",
  coverage: "Pokrivenost teksta",
  coverageText: (p: string) =>
    `Tvoje naučene reči čine ${p} % teksta Kur'ana. Napredak ostaje na ovom uređaju.`,
  settings: "Podešavanja",
  language: "Jezik",
  sources: "Izvori",
  sourceText:
    "Arapski tekst, granice reči, osnovni oblici i gramatika: Quranic Arabic Corpus (morfologija 0.4, GNU GPL), obrada „quran-morphology“.\n\n" +
    "Srpski prevod: Centar za prevođenje Rowwad, preko QuranEnc.com. Nemački prevod: Frank Bubenheim i Nadeem Elyas, Kompleks kralja Fahda za štampanje Kur'ana (QuranEnc.com). Oba teksta se prenose neizmenjeno; srpski prevod je izvorno na ćirilici, latinica nastaje automatskom transliteracijom.\n\n" +
    "Značenja reč po reč i gramatičke napomene su automatski izrađena pomagala za osnovne oblike. Ne odgovaraju uvek značenju u datom ajetu; merodavan je prevod ispod ajeta.\n\n" +
    "Učenje Kur'ana: Mishary Rashid Alafasy (everyayah.com), pojedinačne reči: quran.com. Oboje se učitava preko interneta. Izgovor prvih dvanaest reči za učenje je sintetički (Piper, glas Kareem) i dostupan bez interneta.\n\n" +
    "Slova: Amiri Quran (SIL Open Font License).",
  noPlayback: "Reprodukcija nije moguća",
  noPlaybackText: "Učenje se učitava preko interneta. Proveri internet vezu.",
  playbackFailed: "Reprodukcija nije uspela",
  tryAgain: "Pokušaj ponovo.",
  saveFailed: "Čuvanje nije uspelo",
  saveFailedText: "Napredak nije mogao da se sačuva.",
  welcome: "Dobro došli u QuranLearn",
  chooseLanguage: "Izaberi jezik aplikacije. Kasnije ga možeš promeniti u profilu.",
  continue: "Dalje",
  streak: (n: number) => `Dana zaredom: ${n}`,
  daily: "Dnevno osvežavanje",
  dailyDetail: (n: number) => `Ponovi naučene reči: ${n}`,
  dailyDone: "Danas već osveženo – ponovo?",
  hard: "Teške reči",
  hardDetail: (n: number) => `Reči u kojima si grešio: ${n}`,
  repeatRound: "Ponovi celu rundu",
  questionReverse: "Koja arapska reč ovo znači?",
  inQuranShort: "Vidi reč u Kur'anu",
  reminder: "Dnevni podsetnik",
  reminderNote: "Svakog dana u izabrano vreme podseća te na osvežavanje. Radi i bez interneta.",
  reminderTitle: "QuranLearn",
  reminderBody: "Vreme je za tvoje dnevno osvežavanje.",
  reminderDenied: "Obaveštenja nisu dozvoljena. Dozvoli ih u podešavanjima Androida za QuranLearn.",
  hour: (h: number) => `${h}:00`,
  u: {
    failedDownload: "Preuzimanje nije uspelo. Proveri internet vezu i slobodan prostor.",
    loading: "Ažuriranje se preuzima …",
    unverified: "Datoteka nije mogla da se potvrdi. Instalacija je prekinuta.",
    comparing: "Proverava se kontrolni zbir …",
    noInstaller: "Android nije mogao da otvori instalaciju.",
    confirm: "Potvrdi instalaciju u Androidu.",
    blocked: "Ako je Android blokirao instalaciju, dozvoli je za QuranLearn i ponovo dodirni Ažuriraj.",
    openGithub: "Otvori GitHub",
    searching: "Traže se ažuriranja …",
    available: (v: string) => `Dostupna je verzija ${v}.`,
    availableTitle: "Dostupno ažuriranje",
    availableText: (v: string) => `Preuzeti QuranLearn ${v}? Android će pitati pre instalacije.`,
    later: "Kasnije",
    update: "Ažuriraj",
    upToDate: "Imaš najnoviju verziju.",
    checkFailed: "Provera nije uspela. Pokušaj kasnije.",
    autoFailed: "Automatska provera nije moguća.",
    daily: "Pri pokretanju jednom dnevno proveri ažuriranja na GitHubu",
    dailyA11y: "Automatska provera ažuriranja",
    search: "Proveri ažuriranja",
  },
};

/** Wandelt alle Texte (auch Funktionsergebnisse) in Ćirilica um. */
function cyrillic<T>(value: T): T {
  if (typeof value === "string") return toCyrillic(value) as T;
  if (typeof value === "function")
    return ((...args: unknown[]) =>
      toCyrillic(String((value as (...a: unknown[]) => unknown)(...args)))) as T;
  if (Array.isArray(value)) return value.map((v) => cyrillic(v)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cyrillic(v)])) as T;
  return value;
}

const TABLES: Record<Lang, Strings> = { de, "sr-Latn": sr, "sr-Cyrl": cyrillic(sr) };

type I18n = {
  lang: Lang;
  s: Strings;
  serbian: boolean;
  locale: string;
  /** Text aus den Daten (serbisch in Latinica) in die gewählte Schrift bringen. */
  sx: (latin: string) => string;
  /** Serbischer Vers (Ćirilica) in der gewählten Schrift. */
  verse: (de: string, srCyr: string) => string;
  /** Text aus den Daten: deutsch oder serbisch (Latinica in der Datenbank). */
  pick: (de: string, srLatin: string) => string;
  setLang: (lang: Lang) => void;
};

const I18nContext = createContext<I18n | null>(null);

export function readLang(): Lang | null {
  try {
    const v = Storage.getItemSync("lang-v1");
    return v === "de" || v === "sr-Latn" || v === "sr-Cyrl" ? v : null;
  } catch {
    return null;
  }
}

export function I18nProvider({
  lang,
  onChange,
  children,
}: {
  lang: Lang;
  onChange: (l: Lang) => void;
  children: React.ReactNode;
}) {
  const setLang = useCallback(
    (l: Lang) => {
      try {
        Storage.setItemSync("lang-v1", l);
      } catch {}
      onChange(l);
    },
    [onChange],
  );
  const value = useMemo<I18n>(() => {
    const cyr = lang === "sr-Cyrl";
    return {
      lang,
      s: TABLES[lang],
      serbian: lang !== "de",
      locale: lang === "de" ? "de-DE" : lang === "sr-Cyrl" ? "sr-Cyrl-RS" : "sr-Latn-RS",
      sx: cyr ? toCyrillic : (x: string) => x,
      verse: (d: string, s: string) => (lang === "de" ? d : cyr ? s : toLatin(s)),
      pick: (d: string, s: string) => (lang === "de" ? d : cyr ? toCyrillic(s) : s),
      setLang,
    };
  }, [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw Error("I18nProvider fehlt");
  return value;
}

export function useLangState() {
  return useState<Lang | null>(readLang);
}
