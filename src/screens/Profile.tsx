import React, { useEffect, useMemo, useRef } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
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
import { applyReminder } from "../reminder.ts";
import type { Reminder } from "../store.tsx";

const HOURS = [7, 12, 18, 21];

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
  const { history, marked, read, reminder, setReminder } = useStore();

  const apply = async (r: Reminder, quiet = false) => {
    try {
      const ok = await applyReminder(r.on, r.hour, s.reminderTitle, s.reminderBody, s.reminder);
      if (!ok) {
        setReminder({ ...r, on: false });
        if (!quiet) Alert.alert(s.reminder, s.reminderDenied);
        return;
      }
    } catch {
      if (!quiet) Alert.alert(s.reminder, s.reminderDenied);
    }
  };
  const change = (r: Reminder) => {
    setReminder(r);
    void apply(r);
  };
  // Bei Sprachwechsel den Erinnerungstext neu planen
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reminder.on) void apply(reminder, true);
  }, [lang]);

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
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ flex: 1, color: t.ink, fontSize: 17, fontWeight: "600" }}>{s.reminder}</Text>
          <Switch
            accessibilityLabel={s.reminder}
            value={reminder.on}
            onValueChange={(on) => change({ ...reminder, on })}
            trackColor={{ true: t.green }}
          />
        </View>
        <Note style={{ fontSize: 14, lineHeight: 20 }}>{s.reminderNote}</Note>
        {reminder.on && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            {HOURS.map((h) => {
              const active = reminder.hour === h;
              return (
                <Pressable
                  key={h}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => change({ ...reminder, hour: h })}
                  style={({ pressed }) => ({
                    flex: 1,
                    alignItems: "center",
                    paddingVertical: 10,
                    borderRadius: 12,
                    backgroundColor: active ? t.green : t.bg,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Text style={{ color: active ? t.onGreen : t.ink, fontSize: 16, fontWeight: "600" }}>
                    {s.hour(h)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </Card>
      <Updater visible={visible} green={t.green} ink={t.ink} soft={t.soft} text={s.u} />
      <Section>{s.sources}</Section>
      <Note style={{ fontSize: 14, lineHeight: 21 }}>{s.sourceText}</Note>
    </Screen>
  );
}
