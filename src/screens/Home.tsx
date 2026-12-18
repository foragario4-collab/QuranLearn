import React, { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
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

export function percent(share: number, locale: string) {
  return formatCount(Math.round(share * 1000) / 10, locale);
}

export function Home() {
  const t = useTheme();
  const { s, locale, pick } = useI18n();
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
    if (ids.length) push({ name: "train", ids, title: s.training });
  };
  const surah = lastRead ? surahs[lastRead.s - 1] : null;

  return (
    <Screen>
      <Title>{s.today}</Title>
      <Card style={{ gap: 12 }}>
        <Note>{s.vocabulary}</Note>
        <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 8 }}>
          <Text style={{ fontSize: 40, fontWeight: "700", color: t.ink, letterSpacing: -1 }}>
            {formatCount(known, locale)}
          </Text>
          <Text style={{ fontSize: 17, color: t.muted }}>
            {s.ofWords(formatCount(lemmas.length, locale))}
          </Text>
        </View>
        <Meter value={share} />
        <Note>{s.coverageLine(percent(share, locale))}</Note>
      </Card>
      <Button
        primary
        label={s.startTraining}
        detail={pending.length ? s.roundDetail(Math.min(pending.length, 30)) : s.roundNew}
        onPress={start}
      />
      {pending.length > 0 ? (
        <Button
          icon="refresh"
          label={s.reviewOnly(pending.length)}
          onPress={() => push({ name: "train", ids: pending.slice(0, 50), title: s.review })}
        />
      ) : (
        next && (
          <Note>
            {s.nextReview}{" "}
            {new Date(next).toLocaleString(locale, {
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
          <Section>{s.continueReading}</Section>
          <Button
            icon="book"
            label={pick(surah.de, surah.sr)}
            detail={s.surahVerseOf(surah.id, lastRead.a, surah.verses)}
            onPress={() => push({ name: "reader", s: lastRead.s, a: lastRead.a })}
          />
        </>
      )}
      <Section>{s.quranArabic}</Section>
      <Button icon="school" label={s.lessonArticle} detail={s.lesson1} onPress={() => setTab(2)} />
      <Button
        icon="reader"
        label={s.fatihaWords}
        detail={s.fatihaDetail}
        onPress={() => push({ name: "reader", s: 1 })}
      />
    </Screen>
  );
}
