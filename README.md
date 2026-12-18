# QuranLearn

Deutscher Einstieg ins Koranarabische für iOS und Android mit Expo SDK 54 und TypeScript.

## Start

Mit Node 22 im Projektordner `npm install`, dann `npm start` ausführen. Einen kompatiblen Expo-Client oder Entwicklungsbuild verwenden. Für die Typprüfung `npm run check` ausführen. Die eigenständige Browserdemo QuranLearn.html hat einen getrennten Lernstand.

## Umfang

Die erste Runde kombiniert die zehn häufigsten Einträge der [Lemmaliste des Quranic Arabic Corpus](https://corpus.quran.com/lemmas.jsp). Die Quelle zählt Flexionsformen zusammen und führt Verben separat. Hinzu kommen die zwei häufigsten [Verben](https://corpus.quran.com/verbs.jsp), nach Häufigkeit einsortiert. Die deutschen Lernhilfen geben ausgewählte Bedeutungen wieder. [Al-Fātiḥa 1:2](https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=2) dient als Beispiel für die Wortansicht.

Ein Haken markiert eine zuletzt richtige Antwort. Fehler werden nach zehn Minuten fällig, richtige Antworten nach 1, 3, 7, 14 und dann jeweils 30 Tagen. Die App speichert die erkannten Wörter lokal in SQLite. Die Wiedergabe verwendet lokal eingebettete synthetische Sprachclips (Piper, [Kareem](https://huggingface.co/rhasspy/piper-voices/tree/main/ar/ar_JO/kareem/medium)) und ist keine Rezitation.

## Android-Testversion

Mit Node 22, JDK 17 und Android SDK nach npm ci zuerst npm test und npm run check ausführen. Dann mit npx expo prebuild --platform android --no-install das Android-Projekt erzeugen und im Ordner android mit ./gradlew :app:assembleRelease die APK bauen. Die Testversion verwendet die Debug-Signatur des generierten Projekts. Keine Store-Version.

## Updates ab Android 0.1.2

Unter Profil lässt sich die tägliche GitHub-Abfrage beim Start abschalten. Die manuelle Suche bleibt verfügbar. Die App lädt die APK nur auf Wunsch, vergleicht SHA-256 mit der veröffentlichten Prüfsumme und öffnet die Android-Installation. GitHub erhält dabei Netzwerkanfragen ohne Lernstand. Updates benötigen weiterhin eine Bestätigung. Neue Releases müssen QuranLearn.apk und SHA256SUMS.txt enthalten und eine höhere Versionsnummer und einen höheren versionCode verwenden.
