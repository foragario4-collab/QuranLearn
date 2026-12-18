# QuranLearn

Koranarabisch für Deutsch- und Serbischsprachige – für Android und iOS, gebaut mit Expo SDK 54 und TypeScript. Beim ersten Start wählt man die Sprache: Deutsch, Srpski (latinica) oder Српски (ћирилица); im Profil lässt sie sich jederzeit ändern.

## Inhalt

- **Koran:** alle 114 Suren und 6.236 Verse mit arabischem Text, deutscher Übersetzung und Wort-für-Wort-Ansicht. Tippt man auf ein Wort, erscheinen Bedeutung, Grammatik, Grundform und Aussprache.
- **Wörter:** alle 4.763 Grundformen des Korans, sortiert nach Häufigkeit, mit Suche (Deutsch oder Arabisch, auch ohne Vokalzeichen) und allen Vorkommen.
- **Training:** Karteikarten-Prinzip. Fällige Wiederholungen kommen zuerst, dann gemerkte Wörter, dann neue Wörter nach Häufigkeit. Fehler werden nach zehn Minuten wieder fällig, richtige Antworten nach 1, 3, 7, 14 und dann jeweils 30 Tagen.
- **Lesen:** Weiterlesen an der letzten Stelle, ein Lesezeichen, gelesene Verse und Suren werden markiert. Wörter lassen sich direkt aus dem Vers ins Training übernehmen.
- **Suche** in allen Versen (Deutsch und Arabisch).
- **Rezitation** (Mishary Alafasy) Vers für Vers, auf Wunsch fortlaufend, und Aussprache einzelner Wörter. Beides wird online geladen. Die ersten zwölf Lernwörter haben zusätzlich eingebettete Offline-Clips (synthetisch, Piper).

Der Lernstand bleibt lokal auf dem Gerät. Der Fortschritt aus Version 0.1.x wird beim ersten Start übernommen.

## Start

Mit Node 22 im Projektordner `npm ci`, dann `npm start`. Prüfen mit `npm run check` (TypeScript) und `npm test`.

## Android-APK

Mit Node 22, JDK 17 und Android SDK: `npm ci`, `npm test`, `npm run check`, dann `npx expo prebuild --platform android --no-install` und im Ordner `android` `./gradlew :app:assembleRelease`. Die Testversion verwendet die Debug-Signatur des generierten Projekts. Keine Store-Version.

Der Workflow **Android Release** baut das APK bei jeder Änderung von `app.json` auf `main` oder manuell. Gibt es zur Version aus `app.json` noch kein Release, veröffentlicht er `QuranLearn.apk` und `SHA256SUMS.txt`. Für ein neues Update `version` und `android.versionCode` in `app.json` erhöhen.

## Updates (Android)

Unter Profil lässt sich die tägliche GitHub-Abfrage abschalten. Die App lädt ein Update nur auf Wunsch, vergleicht SHA-256 mit der veröffentlichten Prüfsumme und öffnet die Android-Installation. GitHub erhält dabei nur Netzwerkanfragen, keinen Lernstand.

## Daten und Quellen

Die Datenbank `assets/quran-v2.db` (SQLite) enthält Suren, Verse, Wörter, Grundformen und Vorkommen. Sie wird mit den Skripten in `tools/` erzeugt:

1. In `tools/data` die Dateien `morph.txt` ([quran-morphology](https://github.com/mustafa0x/quran-morphology), Commit `8f38b39`, Datei `quran-morphology.txt`) und `de.json` und `sr.json` ([quran-api](https://github.com/fawazahmed0/quran-api), Branch `1`, `editions/deu-frankbubenheima.json` und `editions/srp-rowwadtranslati.json`) ablegen.
2. In `tools/data` `python3 ../lemmas.py` und danach `python3 ../build_db.py` ausführen.
3. `quran-v2.db` nach `assets/` kopieren. Bei geänderten Daten Dateinamen und `DATABASE` in `App.tsx` auf eine neue Version setzen, damit installierte Apps die neue Datenbank übernehmen.

- Arabischer Text, Wortgrenzen, Grundformen und Grammatik: [Quranic Arabic Corpus](https://corpus.quran.com) Morphologie 0.4 (GNU GPL), überarbeitet in *quran-morphology*.
- Deutsche Übersetzung: Frank Bubenheim und Nadeem Elyas, König-Fahd-Komplex, bereitgestellt über [QuranEnc](https://quranenc.com/de/browse/german_bubenheim). Der Text wird unverändert wiedergegeben.
- Serbische Übersetzung: Rowwad Translation Center, bereitgestellt über QuranEnc (Ćirilica; Latinica per Transliteration).
- Deutsche und serbische Wortbedeutungen (`tools/data/gloss.json`, `tools/data/gloss_sr.json`) und Grammatikhinweise sind automatisch erstellte Lernhilfen für die Grundformen, keine Übersetzung im Kontext.
- Schrift: [Amiri Quran](https://fonts.google.com/specimen/Amiri+Quran) (SIL Open Font License).
- Rezitation: everyayah.com (Alafasy, 128 kbit/s), Wort-Audio: audio.qurancdn.com.
