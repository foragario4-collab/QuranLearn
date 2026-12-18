import React, { useCallback, useDeferredValue, useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useData, type Surah } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { formatCount, normalize } from "../text.ts";
import { Arabic, Button, Note, PAD, SearchField, Section, Title } from "../ui.tsx";

type Hit = { s: number; a: number; de: string; ar: string };

const SurahRow = React.memo(function SurahRow({
  surah,
  read,
  onOpen,
}: {
  surah: Surah;
  read: number;
  onOpen: (s: number) => void;
}) {
  const t = useTheme();
  const complete = read >= surah.verses;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sure ${surah.id}, ${surah.de}, ${surah.verses} Verse${complete ? ", gelesen" : ""}`}
      onPress={() => onOpen(surah.id)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingHorizontal: PAD,
        paddingVertical: 10,
        minHeight: 72,
        backgroundColor: pressed ? t.soft : t.bg,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: complete ? t.green : t.soft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {complete ? (
          <Ionicons name="checkmark" size={20} color={t.onGreen} />
        ) : (
          <Text style={{ color: t.ink, fontWeight: "600", fontSize: 15, fontVariant: ["tabular-nums"] }}>
            {surah.id}
          </Text>
        )}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 17, fontWeight: "600" }}>
          {surah.de}
        </Text>
        <Text numberOfLines={1} style={{ color: t.muted, fontSize: 14 }}>
          {surah.translit} · {surah.verses} Verse
          {read > 0 && !complete ? ` · ${read} gelesen` : ""}
        </Text>
      </View>
      <Arabic size={24}>{surah.ar}</Arabic>
    </Pressable>
  );
});

export function Quran() {
  const t = useTheme();
  const db = useSQLiteContext();
  const { surahs } = useData();
  const { read, lastRead, bookmark } = useStore();
  const { push } = useNav();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const q = normalize(deferred);
  const searching = q.length >= 2;

  const hits = useMemo(() => {
    if (!searching) return [] as Hit[];
    const like = "%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%";
    return db.getAllSync<Hit>(
      "SELECT s, a, de, ar FROM verses WHERE norm LIKE ? ESCAPE '\\' ORDER BY s, a LIMIT 200",
      [like],
    );
  }, [db, q, searching]);

  const open = useCallback((s: number) => push({ name: "reader", s }), [push]);
  const separator = () => (
    <View style={{ height: 1, backgroundColor: t.line, marginLeft: searching ? PAD : PAD + 54 }} />
  );

  const header = (
    <View style={{ padding: PAD, paddingBottom: 8, gap: 14 }}>
      <Title>Koran</Title>
      <SearchField value={query} onChange={setQuery} placeholder="In Versen suchen" />
      {!searching && (lastRead || bookmark) && (
        <View style={{ gap: 10 }}>
          {lastRead && (
            <Button
              icon="book"
              label="Weiterlesen"
              detail={`${surahs[lastRead.s - 1]?.de} · ${lastRead.s}:${lastRead.a}`}
              onPress={() => push({ name: "reader", s: lastRead.s, a: lastRead.a })}
            />
          )}
          {bookmark && (
            <Button
              icon="bookmark"
              label="Lesezeichen"
              detail={`${surahs[bookmark.s - 1]?.de} · ${bookmark.s}:${bookmark.a}`}
              onPress={() => push({ name: "reader", s: bookmark.s, a: bookmark.a })}
            />
          )}
        </View>
      )}
      {searching ? (
        <Note>
          {hits.length >= 200
            ? "Mehr als 200 Verse gefunden – die ersten 200:"
            : hits.length
              ? `${formatCount(hits.length)} Verse gefunden`
              : "Keine Verse gefunden."}
        </Note>
      ) : (
        <Section>114 Suren</Section>
      )}
    </View>
  );

  type Item = { kind: "surah"; surah: Surah } | { kind: "hit"; hit: Hit };
  const items: Item[] = searching
    ? hits.map((hit) => ({ kind: "hit", hit }))
    : surahs.map((surah) => ({ kind: "surah", surah }));

  return (
    <FlatList
      data={items}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={(i) => (i.kind === "surah" ? "s" + i.surah.id : i.hit.s + ":" + i.hit.a)}
      ListHeaderComponent={header}
      ItemSeparatorComponent={separator}
      initialNumToRender={14}
      contentContainerStyle={{ paddingBottom: 40 }}
      renderItem={({ item }) =>
        item.kind === "surah" ? (
          <SurahRow surah={item.surah} read={read[item.surah.id] ?? 0} onOpen={open} />
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => push({ name: "reader", s: item.hit.s, a: item.hit.a })}
            style={({ pressed }) => ({
              paddingHorizontal: PAD,
              paddingVertical: 12,
              gap: 6,
              backgroundColor: pressed ? t.soft : t.bg,
            })}
          >
            <Text style={{ color: t.green, fontWeight: "600", fontSize: 14 }}>
              {surahs[item.hit.s - 1]?.de} · {item.hit.s}:{item.hit.a}
            </Text>
            <Arabic size={22}>{shorten(item.hit.ar)}</Arabic>
            <Text numberOfLines={3} style={{ color: t.ink, fontSize: 16, lineHeight: 22 }}>
              {item.hit.de}
            </Text>
          </Pressable>
        )
      }
    />
  );
}

function shorten(ar: string) {
  if (ar.length <= 140) return ar;
  const cut = ar.lastIndexOf(" ", 140);
  return ar.slice(0, cut > 0 ? cut : 140) + " …";
}
