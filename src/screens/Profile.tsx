import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useTheme } from "../theme.tsx";
import { coverage } from "../progress.ts";
import { formatCount } from "../text.ts";
import { Card, Meter, Note, Screen, Section, Title } from "../ui.tsx";
import { Updater } from "../Updater.tsx";

function Stat({ value, label }: { value: string; label: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.soft, borderRadius: 18, padding: 14, gap: 2 }}>
      <Text style={{ color: t.ink, fontSize: 24, fontWeight: "700", letterSpacing: -0.5 }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

export function Profile({ visible }: { visible: boolean }) {
  const t = useTheme();
  const { lemmas, surahs, total } = useData();
  const { history, marked, read } = useStore();

  const known = useMemo(() => lemmas.filter((l) => (history[l.ar]?.level ?? 0) > 0).length, [lemmas, history]);
  const share = useMemo(() => coverage(lemmas, history, total), [lemmas, history, total]);
  const verses = useMemo(() => Object.values(read).reduce((a, b) => a + b, 0), [read]);
  const finished = useMemo(() => surahs.filter((s) => (read[s.id] ?? 0) >= s.verses).length, [surahs, read]);

  return (
    <Screen>
      <Title>Profil</Title>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat value={formatCount(known)} label="Wörter gelernt" />
        <Stat value={formatCount(marked.length)} label="gemerkt" />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat value={formatCount(verses)} label="Verse gelesen" />
        <Stat value={`${finished} / 114`} label="Suren gelesen" />
      </View>
      <Card>
        <Note>Textabdeckung</Note>
        <Meter value={share} />
        <Note>
          Deine gelernten Wörter machen {Math.round(share * 1000) / 10} % des Korantexts aus. Der Fortschritt
          bleibt auf diesem Gerät.
        </Note>
      </Card>
      <Updater visible={visible} green={t.green} ink={t.ink} soft={t.soft} />
      <Section>Quellen</Section>
      <Note style={{ fontSize: 14, lineHeight: 21 }}>
        Arabischer Text, Wortgrenzen, Grundformen und Grammatik: Quranic Arabic Corpus (Morphologie 0.4,
        GNU GPL), bearbeitet von „quran-morphology“.
        {"\n\n"}
        Deutsche Übersetzung: Frank Bubenheim und Nadeem Elyas, herausgegeben vom König-Fahd-Komplex zum Druck
        des Heiligen Qur’ân, bereitgestellt über QuranEnc.com. Der Text wird unverändert wiedergegeben.
        {"\n\n"}
        Wort-für-Wort-Bedeutungen und Grammatikhinweise sind automatisch erstellte Lernhilfen für die
        Grundformen. Sie geben nicht immer die Bedeutung im jeweiligen Vers wieder; maßgeblich ist die
        Übersetzung unter dem Vers.
        {"\n\n"}
        Rezitation: Mishary Rashid Alafasy (everyayah.com), einzelne Wörter: quran.com. Beides wird online
        geladen. Die Aussprache der ersten zwölf Lernwörter ist synthetisch (Piper, Stimme Kareem) und
        offline verfügbar.
        {"\n\n"}
        Schrift: Amiri Quran (SIL Open Font License).
      </Note>
    </Screen>
  );
}
