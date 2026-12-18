import React, { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { buildRound, coverage, dueIds } from "../progress.ts";
import { formatCount } from "../text.ts";
import { Button, Card, Meter, Note, Screen, Section, Title } from "../ui.tsx";

export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function Home() {
  const t = useTheme();
  const { lemmas, surahs, total } = useData();
  const { history, marked, lastRead } = useStore();
  const { push, setTab } = useNav();
  const now = useNow();

  const known = useMemo(
    () => lemmas.filter((l) => (history[l.ar]?.level ?? 0) > 0).length,
    [lemmas, history],
  );
  const share = useMemo(() => coverage(lemmas, history, total), [lemmas, history, total]);
  const pending = useMemo(() => dueIds(lemmas, history, now), [lemmas, history, now]);
  const next = useMemo(() => {
    const times = Object.values(history)
      .map((h) => h.due)
      .filter((d) => d > now);
    return times.length ? Math.min(...times) : null;
  }, [history, now]);

  const start = () => {
    const ids = buildRound(lemmas, history, marked, Date.now());
    if (ids.length) push({ name: "train", ids, title: "Training" });
  };
  const surah = lastRead ? surahs[lastRead.s - 1] : null;

  return (
    <Screen>
      <Title>Heute</Title>
      <Card style={{ gap: 12 }}>
        <Note>Dein Wortschatz</Note>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
          <Text style={{ fontSize: 40, fontWeight: "700", color: t.ink, letterSpacing: -1 }}>
            {formatCount(known)}
          </Text>
          <Text style={{ fontSize: 17, color: t.muted }}>von {formatCount(lemmas.length)} Wörtern</Text>
        </View>
        <Meter value={share} />
        <Note>
          Damit verstehst du {Math.round(share * 1000) / 10} % aller Wörter im Koran.
        </Note>
      </Card>
      <Button
        primary
        label="Training starten"
        detail={
          pending.length
            ? `${Math.min(pending.length, 30)} Wiederholungen + neue Wörter`
            : "10 neue Wörter nach Häufigkeit"
        }
        onPress={start}
      />
      {pending.length > 0 ? (
        <Button
          icon="refresh"
          label={"Nur wiederholen · " + pending.length}
          onPress={() => push({ name: "train", ids: pending.slice(0, 50), title: "Wiederholung" })}
        />
      ) : (
        next && (
          <Note>
            Nächste Wiederholung{" "}
            {new Date(next).toLocaleString("de-DE", {
              weekday: "short",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Note>
        )
      )}
      {surah && lastRead && (
        <>
          <Section>Weiterlesen</Section>
          <Button
            icon="book"
            label={surah.de}
            detail={`Sure ${surah.id} · Vers ${lastRead.a} von ${surah.verses}`}
            onPress={() => push({ name: "reader", s: lastRead.s, a: lastRead.a })}
          />
        </>
      )}
      <Section>Koranarabisch</Section>
      <Button icon="school" label="Der bestimmte Artikel" detail="Lektion 1" onPress={() => setTab(2)} />
      <Button
        icon="reader"
        label="Al-Fātiḥa Wort für Wort"
        detail="Sure 1 · 7 Verse"
        onPress={() => push({ name: "reader", s: 1 })}
      />
    </Screen>
  );
}
