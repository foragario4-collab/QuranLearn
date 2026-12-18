import React, { useMemo } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { lemmaSource, useNav } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { formatCount, posName } from "../text.ts";
import { Arabic, Back, Button, Chip, IconButton, Note, PAD, Section, Title } from "../ui.tsx";

type Hit = { s: number; a: number; w: number; de: string };

export function WordDetail({ id }: { id: number }) {
  const t = useTheme();
  const db = useSQLiteContext();
  const { byId, lemmas, surahs } = useData();
  const { history, marked, toggleMark } = useStore();
  const { pop, push } = useNav();
  const audio = useAudio();
  const lemma = byId.get(id);

  const hits = useMemo(
    () =>
      db.getAllSync<Hit>(
        `SELECT o.s, o.a, MIN(o.w) AS w, v.de FROM occ o JOIN verses v ON v.s = o.s AND v.a = o.a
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
          <Back label="Zurück" onPress={pop} />
          <Arabic size={58} center>
            {lemma.ar}
          </Arabic>
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 }}>
            <IconButton
              icon={audio.current === key && audio.playing ? "volume-high" : "play-circle-outline"}
              busy={audio.current === key && audio.loading}
              label="Aussprache anhören"
              onPress={() => audio.play(key, lemmaSource(lemma, lemmas))}
              size={30}
            />
            <Arabic size={22} color={t.muted}>
              {lemma.form}
            </Arabic>
          </View>
          <Title size={28}>{lemma.de}</Title>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Chip label={posName(lemma.pos)} />
            {!!lemma.root && <Chip label={"Wurzel " + lemma.root.split("").join(" ")} />}
            <Chip label={formatCount(lemma.freq) + " × im Koran"} />
            <Chip label={"Rang " + (lemma.id + 1)} />
          </View>
          {h && (
            <Note>
              {h.level > 0 ? "Zuletzt richtig erkannt. " : "Zuletzt falsch beantwortet. "}
              Nächste Wiederholung{" "}
              {new Date(h.due).toLocaleString("de-DE", {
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
            label={isMarked ? "Gemerkt – entfernen" : "Zum Lernen merken"}
            onPress={() => toggleMark(lemma.ar)}
          />
          <Section>{hits.length >= 60 ? "Vorkommen · die ersten 60 Verse" : `Vorkommen in ${hits.length} ${hits.length === 1 ? "Vers" : "Versen"}`}</Section>
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.line, marginLeft: PAD }} />}
      renderItem={({ item }) => (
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
            {surahs[item.s - 1]?.de} · {item.s}:{item.a}
          </Text>
          <Text numberOfLines={3} style={{ color: t.ink, fontSize: 16, lineHeight: 22 }}>
            {item.de}
          </Text>
        </Pressable>
      )}
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}
