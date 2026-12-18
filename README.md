# QuranLearn

Deutscher Einstieg ins Koranarabische für iOS und Android mit Expo SDK 54 und TypeScript.

## Start

Mit Node 22 im Projektordner `npm install`, dann `npm start` ausführen. Einen kompatiblen Expo-Client oder Entwicklungsbuild verwenden. Für die Typprüfung `npm run check` ausführen. Die eigenständige Browserdemo QuranLearn.html hat einen getrennten Lernstand.

## Umfang

Die erste Runde enthält die ersten zehn Einträge der [Lemmaliste des Quranic Arabic Corpus](https://corpus.quran.com/lemmas.jsp). Die Quelle zählt Flexionsformen zusammen und führt Verben separat. Die Rangfolge gilt nur für diese Liste. Die deutschen Lernhilfen geben ausgewählte Bedeutungen wieder. [Al-Fātiḥa 1:2](https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=2) dient als Beispiel für die Wortansicht.

Ein Haken bedeutet mindestens eine richtige Antwort. Die App speichert die erkannten Wörter lokal in SQLite. Die Wiedergabe verwendet die arabische Systemstimme und ist keine Rezitation.
