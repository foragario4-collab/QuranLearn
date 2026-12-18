import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
import { coverage } from "../progress.ts";
import { formatCount } from "../text.ts";
import { Card, Meter, Note, Screen, Section, Title } from "../ui.tsx";
import { Updater } from "../Updater.tsx";
import { percent } from "./Home.tsx";
import { LanguagePicker } from "./Setup.tsx";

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
  const { s, locale, lang, setLang } = useI18n();
  const { lemmas, surahs, total } = useData();
  const { history, marked, read } = useStore();

  const known = useMemo(
    () => lemmas.filter((l) => (history[l.ar]?.level ?? 0) > 0).length,
    [lemmas, history],
  );
  const share = useMemo(() => coverage(lemmas, history, total), [lemmas, history, total]);
  const verses = useMemo(() => Object.values(read).reduce((a, b) => a + b, 0), [read]);
  const finished = useMemo(() => surahs.filter((x) => (read[x.id] ?? 0) >= x.verses).length, [surahs, read]);

  return (
    <Screen>
      <Title>{s.profile}</Title>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat value={formatCount(known, locale)} label={s.statLearned} />
        <Stat value={formatCount(marked.length, locale)} label={s.statMarked} />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat value={formatCount(verses, locale)} label={s.statVerses} />
        <Stat value={`${finished} / 114`} label={s.statSurahs} />
      </View>
      <Card>
        <Note>{s.coverage}</Note>
        <Meter value={share} />
        <Note>{s.coverageText(percent(share, locale))}</Note>
      </Card>
      <Section>{s.settings}</Section>
      <Note style={{ fontSize: 15 }}>{s.language}</Note>
      <LanguagePicker value={lang} onChange={setLang} />
      <Updater visible={visible} green={t.green} ink={t.ink} soft={t.soft} text={s.u} />
      <Section>{s.sources}</Section>
      <Note style={{ fontSize: 14, lineHeight: 21 }}>{s.sourceText}</Note>
    </Screen>
  );
}
