import React, { useMemo } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { lemmaSource, useNav } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
import { formatCount, posName } from "../text.ts";
import { Arabic, Back, Button, Chip, IconButton, Note, PAD, Section, Title } from "../ui.tsx";

type Hit = { s: number; a: number; w: number; de: string; sr: string };

export function WordDetail({ id }: { id: number }) {
  const t = useTheme();
  const db = useSQLiteContext();
  const { s: text, locale, pick, verse } = useI18n();
  const { byId, lemmas, surahs } = useData();
  const { history, marked, toggleMark } = useStore();
  const { pop, push } = useNav();
  const audio = useAudio();
  const lemma = byId.get(id);

  const hits = useMemo(
    () =>
      db.getAllSync<Hit>(
        `SELECT o.s, o.a, MIN(o.w) AS w, v.de, v.sr FROM occ o JOIN verses v ON v.s = o.s AND v.a = o.a
         WHERE o.lemma = ? GROUP BY o.s, o.a ORDER BY o.s, o.a LIMIT 60`,
        [id],
      ),
    [db, id],
  );

  if (!lemma) return null;
  const h = history[lemma.ar];
  const isMarked = marked.includes(lemma.ar);
  const key = "lemma:" + lemma.id;

  return (
    <FlatList
      data={hits}
      keyExtractor={(x) => x.s + ":" + x.a}
      ListHeaderComponent={
        <View style={{ padding: PAD, paddingTop: 8, gap: 16 }}>
          <Back label={text.back} onPress={pop} />
          <Arabic size={58} center>
            {lemma.ar}
          </Arabic>
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 }}>
            <IconButton
              icon={audio.current === key && audio.playing ? "volume-high" : "play-circle-outline"}
              busy={audio.current === key && audio.loading}
              label={text.listen}
              onPress={() => audio.play(key, lemmaSource(lemma, lemmas))}
              size={30}
            />
            <Arabic size={22} color={t.muted}>
              {lemma.form}
            </Arabic>
          </View>
          <Title size={28}>{pick(lemma.de, lemma.sr)}</Title>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Chip label={posName(lemma.pos, text.pos)} />
            {!!lemma.root && <Chip label={text.root + " " + lemma.root.split("").join(" ")} />}
            <Chip label={text.inQuran(formatCount(lemma.freq, locale))} />
            <Chip label={text.rank(lemma.id + 1)} />
          </View>
          {h && (
            <Note>
              {h.level > 0 ? text.lastRight : text.lastWrong} {text.nextReview}{" "}
              {new Date(h.due).toLocaleString(locale, {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
              .
            </Note>
          )}
          <Button
            primary={!isMarked}
            icon={isMarked ? "bookmark" : "bookmark-outline"}
            label={isMarked ? text.markedRemove : text.markToLearn}
            onPress={() => toggleMark(lemma.ar)}
          />
          <Section>{hits.length >= 60 ? text.occFirst : text.occIn(hits.length)}</Section>
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.line, marginLeft: PAD }} />}
      renderItem={({ item }) => {
        const surah = surahs[item.s - 1];
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => push({ name: "reader", s: item.s, a: item.a })}
            style={({ pressed }) => ({
              paddingHorizontal: PAD,
              paddingVertical: 12,
              gap: 4,
              backgroundColor: pressed ? t.soft : t.bg,
            })}
          >
            <Text style={{ color: t.green, fontWeight: "600", fontSize: 14 }}>
              {surah ? pick(surah.de, surah.sr) : ""} · {item.s}:{item.a}
            </Text>
            <Text numberOfLines={3} style={{ color: t.ink, fontSize: 16, lineHeight: 22 }}>
              {verse(item.de, item.sr)}
            </Text>
          </Pressable>
        );
      }}
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}
