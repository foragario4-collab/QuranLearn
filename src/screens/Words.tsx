import React, { useCallback, useDeferredValue, useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useData, type Lemma } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { formatCount, normalize } from "../text.ts";
import { Arabic, Note, PAD, SearchField, Segments, Title } from "../ui.tsx";

type Filter = "all" | "known" | "marked";

const Row = React.memo(function Row({
  lemma,
  known,
  marked,
  onOpen,
}: {
  lemma: Lemma;
  known: boolean;
  marked: boolean;
  onOpen: (id: number) => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lemma.de}, ${lemma.freq} Mal${known ? ", gelernt" : ""}`}
      onPress={() => onOpen(lemma.id)}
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
      <Text style={{ color: t.muted, fontSize: 14, width: 38, fontVariant: ["tabular-nums"] }}>
        {lemma.id + 1}
      </Text>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={2} style={{ color: t.ink, fontSize: 17, fontWeight: "600" }}>
          {lemma.de}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ color: t.muted, fontSize: 14 }}>{formatCount(lemma.freq)} ×</Text>
          {known && <Ionicons name="checkmark-circle" size={15} color={t.green} />}
          {marked && <Ionicons name="bookmark" size={14} color={t.green} />}
        </View>
      </View>
      <Arabic size={26} style={{ maxWidth: "45%" }}>
        {lemma.ar}
      </Arabic>
    </Pressable>
  );
});

export function Words() {
  const t = useTheme();
  const { lemmas } = useData();
  const { history, marked } = useStore();
  const { push } = useNav();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const deferred = useDeferredValue(query);

  const list = useMemo(() => {
    const q = normalize(deferred);
    const mark = new Set(marked);
    return lemmas.filter(
      (l) =>
        (!q || l.norm.includes(q)) &&
        (filter === "all" ||
          (filter === "known" && (history[l.ar]?.level ?? 0) > 0) ||
          (filter === "marked" && mark.has(l.ar))),
    );
  }, [lemmas, deferred, filter, history, marked]);

  const open = useCallback((id: number) => push({ name: "word", id }), [push]);
  const markedSet = useMemo(() => new Set(marked), [marked]);

  return (
    <FlatList
      data={list}
      keyExtractor={(l) => String(l.id)}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={14}
      windowSize={11}
      ItemSeparatorComponent={() => (
        <View style={{ height: 1, backgroundColor: t.line, marginLeft: PAD + 52 }} />
      )}
      ListHeaderComponent={
        <View style={{ padding: PAD, paddingBottom: 12, gap: 14 }}>
          <Title>Wörter</Title>
          <Note>
            Alle {formatCount(lemmas.length)} Grundwörter des Korans, nach Häufigkeit sortiert.
          </Note>
          <SearchField value={query} onChange={setQuery} placeholder="Deutsch oder Arabisch suchen" />
          <Segments<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { key: "all", label: "Alle" },
              { key: "known", label: "Gelernt" },
              { key: "marked", label: "Gemerkt" },
            ]}
          />
        </View>
      }
      ListEmptyComponent={
        <View style={{ padding: PAD }}>
          <Note>
            {filter === "marked"
              ? "Noch keine Wörter gemerkt. Tippe im Koran auf ein Wort und wähle „Zum Lernen merken“."
              : filter === "known"
                ? "Noch keine Wörter gelernt. Starte ein Training unter Heute."
                : "Keine Treffer."}
          </Note>
        </View>
      }
      renderItem={({ item }) => (
        <Row
          lemma={item}
          known={(history[item.ar]?.level ?? 0) > 0}
          marked={markedSet.has(item.ar)}
          onOpen={open}
        />
      )}
    />
  );
}
