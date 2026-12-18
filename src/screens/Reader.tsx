import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Modal, Pressable, Text, View, type ViewToken } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSQLiteContext } from "expo-sqlite";
import { useData, type Verse, type Word } from "../data.tsx";
import { useStore } from "../store.tsx";
import { useNav } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { formatCount, verseAudio, wordAudio } from "../text.ts";
import { useI18n } from "../i18n.tsx";
import { Arabic, Back, Button, Card, IconButton, Note, PAD, Title } from "../ui.tsx";

type Row = { a: number; ar: string; text: string; words: Word[] };
type Selection = { a: number; w: number; word: Word };

const VerseItem = React.memo(function VerseItem({
  s,
  row,
  focus,
  selected,
  playing,
  loading,
  bookmarked,
  onWord,
  onPlay,
  onBookmark,
}: {
  s: number;
  row: Row;
  focus: boolean;
  selected: number | null;
  playing: boolean;
  loading: boolean;
  bookmarked: boolean;
  onWord: (a: number, w: number, word: Word) => void;
  onPlay: (a: number) => void;
  onBookmark: (a: number) => void;
}) {
  const t = useTheme();
  const { s: tx, serbian, sx } = useI18n();
  return (
    <View style={{ paddingHorizontal: PAD, paddingVertical: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View
          style={{
            minWidth: 36,
            height: 30,
            paddingHorizontal: 8,
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: focus ? t.green : t.soft,
          }}
        >
          <Text
            style={{
              color: focus ? t.onGreen : t.ink,
              fontSize: 14,
              fontWeight: "600",
              fontVariant: ["tabular-nums"],
            }}
          >
            {s}:{row.a}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <IconButton
          icon={playing ? "stop-circle" : "play-circle-outline"}
          busy={loading}
          label={playing ? tx.stopRecitation : tx.playVerse(row.a)}
          onPress={() => onPlay(row.a)}
        />
        <IconButton
          icon={bookmarked ? "bookmark" : "bookmark-outline"}
          label={bookmarked ? tx.removeBookmark : tx.setBookmark}
          onPress={() => onBookmark(row.a)}
        />
      </View>
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", rowGap: 6, columnGap: 2 }}>
        {row.words.map((word, i) => {
          const active = selected === i;
          const gloss = serbian ? sx(word[4]) : word[2];
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={gloss || tx.wordN(i + 1)}
              onPress={() => onWord(row.a, i, word)}
              style={({ pressed }) => ({
                alignItems: "center",
                paddingHorizontal: 6,
                paddingBottom: 6,
                borderRadius: 12,
                backgroundColor: active ? t.soft : pressed ? t.soft : "transparent",
                maxWidth: "100%",
              })}
            >
              <Arabic size={27} center color={active ? t.green : t.ink}>
                {word[0]}
              </Arabic>
              {!!gloss && (
                <Text
                  numberOfLines={2}
                  style={{ color: t.muted, fontSize: 12, lineHeight: 15, textAlign: "center", maxWidth: 112 }}
                >
                  {gloss}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: t.ink, fontSize: 16, lineHeight: 24 }}>{row.text}</Text>
    </View>
  );
});

function WordSheet({
  s,
  selection,
  onClose,
}: {
  s: number;
  selection: Selection | null;
  onClose: () => void;
}) {
  const t = useTheme();
  const { s: tx, serbian, sx, pick, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const { byId } = useData();
  const { marked, toggleMark, history } = useStore();
  const { push } = useNav();
  const audio = useAudio();
  const word = selection?.word;
  const lemma = word && word[1] >= 0 ? byId.get(word[1]) : undefined;
  const key = selection ? `w:${s}:${selection.a}:${selection.w}` : "";
  const isMarked = !!lemma && marked.includes(lemma.ar);
  const known = !!lemma && (history[lemma.ar]?.level ?? 0) > 0;
  const gloss = word ? (serbian ? sx(word[4]) : word[2]) : "";
  const grammar = word ? (serbian ? sx(word[5]) : word[3]) : "";

  return (
    <Modal
      visible={!!selection}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        accessibilityLabel={tx.close}
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.35)" }}
        onPress={onClose}
      />
      {selection && word && (
        <View
          style={{
            backgroundColor: t.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: PAD,
            paddingBottom: PAD + insets.bottom,
            gap: 14,
          }}
        >
          <View
            style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: t.line }}
          />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ color: t.muted, fontSize: 14 }}>
              {s}:{selection.a} · {tx.wordN(selection.w + 1)}
            </Text>
            <View style={{ flex: 1 }} />
            <IconButton icon="close" label={tx.close} onPress={onClose} color={t.muted} />
          </View>
          <Arabic size={46} center>
            {word[0]}
          </Arabic>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 }}>
            <IconButton
              icon={audio.current === key && audio.playing ? "volume-high" : "play-circle-outline"}
              busy={audio.current === key && audio.loading}
              label={tx.playWord}
              onPress={() => audio.play(key, wordAudio(s, selection.a, selection.w + 1))}
              size={30}
            />
            <View style={{ flexShrink: 1 }}>
              <Title size={24}>{gloss || "–"}</Title>
            </View>
          </View>
          {!!grammar && <Note style={{ textAlign: "center" }}>{grammar}</Note>}
          {lemma && (
            <Card style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: t.muted, fontSize: 13 }}>
                    {tx.baseForm}
                    {known ? tx.learnedMark : ""}
                  </Text>
                  <Text style={{ color: t.ink, fontSize: 17, fontWeight: "600" }}>
                    {pick(lemma.de, lemma.sr)}
                  </Text>
                  <Text style={{ color: t.muted, fontSize: 14 }}>
                    {tx.inQuran(formatCount(lemma.freq, locale))}
                  </Text>
                </View>
                <Arabic size={30}>{lemma.ar}</Arabic>
              </View>
            </Card>
          )}
          {lemma && (
            <View style={{ gap: 10 }}>
              <Button
                primary={!isMarked}
                icon={isMarked ? "bookmark" : "bookmark-outline"}
                label={isMarked ? tx.markedRemove : tx.markToLearn}
                onPress={() => toggleMark(lemma.ar)}
              />
              <Button
                icon="information-circle-outline"
                label={tx.allOccurrences}
                onPress={() => {
                  onClose();
                  push({ name: "word", id: lemma.id });
                }}
              />
            </View>
          )}
        </View>
      )}
    </Modal>
  );
}

export function Reader({ s, a }: { s: number; a?: number }) {
  const t = useTheme();
  const { s: tx, pick, verse } = useI18n();
  const db = useSQLiteContext();
  const { surahs } = useData();
  const { bookmark, setBookmark, setLastRead, markRead } = useStore();
  const { pop } = useNav();
  const audio = useAudio();
  const surah = surahs[s - 1];
  const list = useRef<FlatList<Row>>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [continuous, setContinuous] = useState(false);

  const rows = useMemo<Row[]>(
    () =>
      db
        .getAllSync<Verse>("SELECT s, a, ar, de, sr, words FROM verses WHERE s = ? ORDER BY a", [s])
        .map((v) => ({ a: v.a, ar: v.ar, text: verse(v.de, v.sr), words: JSON.parse(v.words) as Word[] })),
    [db, s, verse],
  );

  // Zum gewünschten Vers springen
  useEffect(() => {
    if (!a || a <= 1) return;
    const timer = setTimeout(() => list.current?.scrollToIndex({ index: a - 1, animated: false }), 60);
    return () => clearTimeout(timer);
  }, [a]);

  // Lesestand merken
  const progress = useRef({ setLastRead, markRead, s });
  progress.current = { setLastRead, markRead, s };
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken<Row>[] }) => {
    const seen = viewableItems.filter((v) => v.isViewable && v.item).map((v) => (v.item as Row).a);
    if (!seen.length) return;
    const p = progress.current;
    p.setLastRead({ s: p.s, a: Math.min(...seen) });
    p.markRead(p.s, Math.max(...seen));
  }).current;
  const viewConfig = useRef({ itemVisiblePercentThreshold: 60, minimumViewTime: 400 }).current;

  // Fortlaufende Rezitation
  const playVerse = useCallback(
    (verse: number) => {
      audio.play(`v:${s}:${verse}`, verseAudio(s, verse));
    },
    [audio, s],
  );
  const onPlay = useCallback(
    (verse: number) => {
      const key = `v:${s}:${verse}`;
      setContinuous(audio.current !== key);
      playVerse(verse);
    },
    [audio, s, playVerse],
  );
  useEffect(() => {
    if (!continuous || !audio.finished) return;
    const done = audio.finished.split("#")[0];
    const m = /^v:(\d+):(\d+)$/.exec(done);
    if (!m || Number(m[1]) !== s) return;
    const next = Number(m[2]) + 1;
    if (next > rows.length) {
      setContinuous(false);
      return;
    }
    playVerse(next);
    list.current?.scrollToIndex({ index: next - 1, animated: true, viewPosition: 0.1 });
  }, [audio.finished]);
  const stop = audio.stop;
  useEffect(() => () => stop(), [stop]);

  const onWord = useCallback(
    (verse: number, w: number, word: Word) => setSelection({ a: verse, w, word }),
    [],
  );
  const onBookmark = useCallback(
    (verse: number) => {
      const same = bookmark && bookmark.s === s && bookmark.a === verse;
      setBookmark(same ? null : { s, a: verse });
    },
    [bookmark, s, setBookmark],
  );

  if (!surah) return null;
  const header = (
    <View style={{ padding: PAD, paddingTop: 8, paddingBottom: 4, gap: 10 }}>
      <Back label={tx.back} onPress={pop} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Title size={28}>{pick(surah.de, surah.sr)}</Title>
          <Note>
            {tx.surahMeta(surah.id, surah.translit, surah.verses, tx.places[surah.place] ?? surah.place)}
          </Note>
        </View>
        <Arabic size={30}>{surah.ar}</Arabic>
      </View>
      {s !== 1 && s !== 9 && (
        <Card style={{ alignItems: "center", gap: 2, marginTop: 6 }}>
          <Arabic size={28} center>
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </Arabic>
          <Note style={{ textAlign: "center", fontSize: 15 }}>{tx.basmala}</Note>
        </Card>
      )}
      <Note style={{ fontSize: 14 }}>{tx.tapHint}</Note>
    </View>
  );

  return (
    <>
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(r) => String(r.a)}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: t.line, marginHorizontal: PAD }} />
        )}
        initialNumToRender={Math.min(20, Math.max(8, (a ?? 1) + 2))}
        maxToRenderPerBatch={8}
        windowSize={9}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewConfig}
        onScrollToIndexFailed={(info) => {
          list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
          setTimeout(() => list.current?.scrollToIndex({ index: info.index, animated: false }), 120);
        }}
        contentContainerStyle={{ paddingBottom: 60 }}
        renderItem={({ item }) => {
          const key = `v:${s}:${item.a}`;
          return (
            <VerseItem
              s={s}
              row={item}
              focus={item.a === a}
              selected={selection && selection.a === item.a ? selection.w : null}
              playing={audio.current === key}
              loading={audio.current === key && audio.loading}
              bookmarked={!!bookmark && bookmark.s === s && bookmark.a === item.a}
              onWord={onWord}
              onPlay={onPlay}
              onBookmark={onBookmark}
            />
          );
        }}
      />
      <WordSheet s={s} selection={selection} onClose={() => setSelection(null)} />
    </>
  );
}
