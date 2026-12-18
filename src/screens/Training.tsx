import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useData, type Lemma } from "../data.tsx";
import { useStore } from "../store.tsx";
import { lemmaSource, useNav, type TrainMode } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
import { choices } from "../progress.ts";
import { feedback } from "../feedback.ts";
import { posName, shuffle } from "../text.ts";
import { Arabic, Back, Button, Card, IconButton, Meter, Note, PAD, Screen, Section, Title } from "../ui.tsx";

type Question = { id: number; reverse: boolean };

export function Training({ ids, title, mode }: { ids: number[]; title: string; mode: TrainMode }) {
  const t = useTheme();
  const { s, pick } = useI18n();
  const { byId, lemmas } = useData();
  const { answer: save, history, finishDaily } = useStore();
  const { pop, push } = useNav();
  const audio = useAudio();

  // Fragerichtung: neue Wörter immer Arabisch → Bedeutung, bereits geübte Wörter gemischt
  const plan = (list: number[]): Question[] =>
    shuffle(list).map((id) => {
      const l = byId.get(id);
      const known = !!l && !!history[l.ar];
      return { id, reverse: known && Math.random() < 0.5 };
    });

  const [round, setRound] = useState(ids);
  const [queue, setQueue] = useState<Question[]>(() => plan(ids));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);

  const done = index >= queue.length;
  const q = done ? undefined : queue[index];
  const lemma = q ? byId.get(q.id) : undefined;
  const meaning = (l: { de: string; sr?: string }) => pick(l.de, l.sr ?? l.de);
  const options = useMemo(
    () => (lemma ? choices(lemma, lemmas, Math.random, (e) => pick(e.de, e.sr ?? e.de)) : []),
    [lemma, index, lemmas, pick],
  );

  useEffect(() => {
    if (done && mode === "refresh") finishDaily();
  }, [done, mode, finishDaily]);

  function respond(id: number) {
    if (picked !== null || !lemma) return;
    setPicked(id);
    const right = id === lemma.id;
    if (right) setScore((n) => n + 1);
    else setWrong((w) => (w.includes(lemma.id) ? w : [...w, lemma.id]));
    save(lemma.ar, right, mode === "refresh" || mode === "hard");
  }

  function next() {
    audio.stop();
    setPicked(null);
    setIndex((i) => i + 1);
  }

  function restart(list: number[]) {
    audio.stop();
    setRound(list);
    setQueue(plan(list));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setWrong([]);
  }

  if (done) {
    return (
      <Screen>
        <Back label={s.today} onPress={pop} />
        <Title>{s.ofRight(score, queue.length)}</Title>
        <Meter value={queue.length ? score / queue.length : 0} />
        <Note>{wrong.length ? s.wrongComeBack : s.allRight}</Note>
        {wrong.length > 0 && (
          <>
            <Card style={{ gap: 0, paddingVertical: 6 }}>
              {wrong.map((id, i) => {
                const l = byId.get(id);
                if (!l) return null;
                return (
                  <View
                    key={id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      paddingVertical: 8,
                      borderTopWidth: i ? 1 : 0,
                      borderColor: t.line,
                    }}
                  >
                    <Text style={{ flex: 1, color: t.ink, fontSize: 16 }}>{meaning(l)}</Text>
                    <Arabic size={26}>{l.ar}</Arabic>
                  </View>
                );
              })}
            </Card>
            <Button primary label={s.retestWrong(wrong.length)} onPress={() => restart(wrong)} />
          </>
        )}
        <Button
          primary={wrong.length === 0}
          icon={wrong.length ? "repeat" : undefined}
          label={s.repeatRound}
          onPress={() => restart(round)}
        />
        <Button icon="checkmark" label={s.done} onPress={pop} />
      </Screen>
    );
  }
  if (!lemma || !q) return null;
  const key = "lemma:" + lemma.id;
  const answered = picked !== null;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 12, gap: 12 }}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}
        >
          <Back label={s.endTraining} onPress={pop} />
          <Text style={{ color: t.muted, fontSize: 15, fontVariant: ["tabular-nums"] }}>
            {title} · {index + 1} / {queue.length}
          </Text>
        </View>
        <Meter value={(index + (answered ? 1 : 0)) / queue.length} />
        <Prompt
          lemma={lemma}
          reverse={q.reverse}
          meaning={meaning(lemma)}
          playing={audio.current === key && audio.playing}
          loading={audio.current === key && audio.loading}
          onPlay={() => audio.play(key, lemmaSource(lemma, lemmas))}
          showAudio={!q.reverse || answered}
          pos={posName(lemma.pos, s.pos)}
          listen={s.listen}
        />
        <Section>{q.reverse ? s.questionReverse : s.question}</Section>
        <View style={{ gap: 10 }}>
          {options.map((id) => {
            const option = byId.get(id);
            if (!option) return null;
            const state = feedback(id, lemma.id, picked);
            const right = state === "right";
            const bad = state === "wrong";
            const label = q.reverse ? option.ar : meaning(option);
            const color = right || bad ? "#ffffff" : t.ink;
            return (
              <Pressable
                key={id}
                disabled={answered}
                accessibilityRole="button"
                accessibilityLabel={label + (right ? ", " + s.right : bad ? ", " + s.wrong : "")}
                onPress={() => respond(id)}
                style={({ pressed }) => ({
                  minHeight: 56,
                  justifyContent: "center",
                  paddingHorizontal: 18,
                  paddingVertical: q.reverse ? 0 : 13,
                  borderRadius: 16,
                  backgroundColor: right ? t.right : bad ? t.wrong : t.soft,
                  opacity: pressed && !answered ? 0.7 : 1,
                })}
              >
                {q.reverse ? (
                  <Arabic size={26} center color={color}>
                    {label}
                  </Arabic>
                ) : (
                  <Text style={{ color, fontWeight: "600", fontSize: 17 }}>{label}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View
        style={{
          flexDirection: "row",
          gap: 10,
          paddingHorizontal: PAD,
          paddingTop: 10,
          paddingBottom: 12,
          borderTopWidth: 1,
          borderColor: t.line,
          backgroundColor: t.bg,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={s.inQuranShort}
          accessibilityState={{ disabled: !answered }}
          disabled={!answered}
          onPress={() => push({ name: "word", id: lemma.id })}
          style={({ pressed }) => ({
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: t.soft,
            alignItems: "center",
            justifyContent: "center",
            opacity: !answered ? 0.4 : pressed ? 0.6 : 1,
          })}
        >
          <Ionicons name="book-outline" size={24} color={t.green} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Button
            primary
            disabled={!answered}
            label={index === queue.length - 1 ? s.result : s.next}
            onPress={next}
          />
        </View>
      </View>
    </View>
  );
}

function Prompt({
  lemma,
  reverse,
  meaning,
  playing,
  loading,
  onPlay,
  showAudio,
  pos,
  listen,
}: {
  lemma: Lemma;
  reverse: boolean;
  meaning: string;
  playing: boolean;
  loading: boolean;
  onPlay: () => void;
  showAudio: boolean;
  pos: string;
  listen: string;
}) {
  const t = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 2 }}>
      {reverse ? (
        <Text
          style={{
            color: t.ink,
            fontSize: 28,
            fontWeight: "700",
            textAlign: "center",
            letterSpacing: -0.4,
            paddingVertical: 20,
          }}
        >
          {meaning}
        </Text>
      ) : (
        <Arabic size={50} center>
          {lemma.ar}
        </Arabic>
      )}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 44 }}>
        {showAudio && (
          <IconButton
            icon={playing ? "volume-high" : "play-circle-outline"}
            busy={loading}
            label={listen}
            onPress={onPlay}
            size={28}
          />
        )}
        <Text style={{ color: t.muted, fontSize: 15 }}>{pos}</Text>
      </View>
    </View>
  );
}
