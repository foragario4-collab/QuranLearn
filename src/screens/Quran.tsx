import React, { useCallback, useDeferredValue, useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSQLiteContext } from "expo-sqlite";
import { useData, type Surah } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { formatCount, normalize } from "../text.ts";
import { useI18n } from "../i18n.tsx";
import { Arabic, Button, Note, PAD, SearchField, Section, Title } from "../ui.tsx";

type Hit = { s: number; a: number; de: string; sr: string; ar: string };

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
  const { s, pick } = useI18n();
  const complete = read >= surah.verses;
  const name = pick(surah.de, surah.sr);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={s.surahA11y(surah.id, name, surah.verses, complete)}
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
          {name}
        </Text>
        <Text numberOfLines={1} style={{ color: t.muted, fontSize: 14 }}>
          {surah.translit} · {s.verses(surah.verses)}
          {read > 0 && !complete ? " · " + s.readCount(read) : ""}
        </Text>
      </View>
      <Arabic size={24}>{surah.ar}</Arabic>
    </Pressable>
  );
});

export function Quran() {
  const t = useTheme();
  const { s, locale, pick, verse } = useI18n();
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
      "SELECT s, a, de, sr, ar FROM verses WHERE norm LIKE ? ESCAPE '\\' ORDER BY s, a LIMIT 200",
      [like],
    );
  }, [db, q, searching]);

  const open = useCallback((n: number) => push({ name: "reader", s: n }), [push]);
  const surahName = (n: number) => {
    const x = surahs[n - 1];
    return x ? pick(x.de, x.sr) : "";
  };
  const separator = () => (
    <View style={{ height: 1, backgroundColor: t.line, marginLeft: searching ? PAD : PAD + 54 }} />
  );

  const header = (
    <View style={{ padding: PAD, paddingBottom: 8, gap: 14 }}>
      <Title>{s.quran}</Title>
      <SearchField value={query} onChange={setQuery} placeholder={s.verseSearch} />
      {!searching && (lastRead || bookmark) && (
        <View style={{ gap: 10 }}>
          {lastRead && (
            <Button
              icon="book"
              label={s.continueReading}
              detail={`${surahName(lastRead.s)} · ${lastRead.s}:${lastRead.a}`}
              onPress={() => push({ name: "reader", s: lastRead.s, a: lastRead.a })}
            />
          )}
          {bookmark && (
            <Button
              icon="bookmark"
              label={s.bookmark}
              detail={`${surahName(bookmark.s)} · ${bookmark.s}:${bookmark.a}`}
              onPress={() => push({ name: "reader", s: bookmark.s, a: bookmark.a })}
            />
          )}
        </View>
      )}
      {searching ? (
        <Note>
          {hits.length >= 200
            ? s.more200
            : hits.length
              ? s.found(formatCount(hits.length, locale))
              : s.noVerses}
        </Note>
      ) : (
        <Section>{s.surahs114}</Section>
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
              {surahName(item.hit.s)} · {item.hit.s}:{item.hit.a}
            </Text>
            <Arabic size={22}>{shorten(item.hit.ar)}</Arabic>
            <Text numberOfLines={3} style={{ color: t.ink, fontSize: 16, lineHeight: 22 }}>
              {verse(item.hit.de, item.hit.sr)}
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
