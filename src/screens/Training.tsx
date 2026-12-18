import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { lemmaSource, useNav } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
import { choices } from "../progress.ts";
import { feedback } from "../feedback.ts";
import { formatCount, posName, shuffle } from "../text.ts";
import { Arabic, Back, Button, Card, IconButton, Meter, Note, Screen, Section, Title } from "../ui.tsx";

export function Training({ ids, title }: { ids: number[]; title: string }) {
  const t = useTheme();
  const { s, locale, pick } = useI18n();
  const { byId, lemmas } = useData();
  const { answer: save } = useStore();
  const { pop, push } = useNav();
  const audio = useAudio();

  const [queue, setQueue] = useState(() => shuffle(ids));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);

  const done = index >= queue.length;
  const lemma = done ? undefined : byId.get(queue[index]);
  const options = useMemo(
    () => (lemma ? choices(lemma, lemmas, Math.random, (e) => pick(e.de, e.sr ?? e.de)) : []),
    [lemma, index, lemmas, pick],
  );

  function respond(id: number) {
    if (picked !== null || !lemma) return;
    setPicked(id);
    const right = id === lemma.id;
    if (right) setScore((n) => n + 1);
    else setWrong((w) => (w.includes(lemma.id) ? w : [...w, lemma.id]));
    save(lemma.ar, right);
  }

  function next() {
    audio.stop();
    setPicked(null);
    setIndex((i) => i + 1);
  }

  function restart(list: number[]) {
    setQueue(shuffle(list));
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
                    <Text style={{ flex: 1, color: t.ink, fontSize: 16 }}>{pick(l.de, l.sr)}</Text>
                    <Arabic size={26}>{l.ar}</Arabic>
                  </View>
                );
              })}
            </Card>
            <Button primary label={s.retestWrong(wrong.length)} onPress={() => restart(wrong)} />
          </>
        )}
        <Button icon="checkmark" label={s.done} onPress={pop} />
      </Screen>
    );
  }
  if (!lemma) return null;
  const key = "lemma:" + lemma.id;

  return (
    <Screen>
      <Back label={s.endTraining} onPress={pop} />
      <Note>{s.progress(title, index + 1, queue.length)}</Note>
      <Meter value={(index + (picked !== null ? 1 : 0)) / queue.length} />
      <View style={{ alignItems: "center", paddingVertical: 6 }}>
        <Arabic size={60} center>
          {lemma.ar}
        </Arabic>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <IconButton
            icon={audio.current === key && audio.playing ? "volume-high" : "play-circle-outline"}
            busy={audio.current === key && audio.loading}
            label={s.listen}
            onPress={() => audio.play(key, lemmaSource(lemma, lemmas))}
            size={30}
          />
          <Text style={{ color: t.muted, fontSize: 15 }}>{posName(lemma.pos, s.pos)}</Text>
        </View>
      </View>
      <Section>{s.question}</Section>
      {options.map((id) => {
        const option = byId.get(id);
        if (!option) return null;
        const state = feedback(id, lemma.id, picked);
        const right = state === "right";
        const bad = state === "wrong";
        const label = pick(option.de, option.sr);
        return (
          <Pressable
            key={id}
            disabled={picked !== null}
            accessibilityRole="button"
            accessibilityLabel={label + (right ? ", " + s.right : bad ? ", " + s.wrong : "")}
            onPress={() => respond(id)}
            style={({ pressed }) => ({
              minHeight: 56,
              justifyContent: "center",
              paddingHorizontal: 18,
              paddingVertical: 14,
              borderRadius: 16,
              backgroundColor: right ? t.right : bad ? t.wrong : t.soft,
              opacity: pressed && picked === null ? 0.7 : 1,
            })}
          >
            <Text style={{ color: right || bad ? "#ffffff" : t.ink, fontWeight: "600", fontSize: 17 }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
      {picked !== null && (
        <>
          <Button primary label={index === queue.length - 1 ? s.result : s.next} onPress={next} />
          <Button
            icon="book-outline"
            label={s.showInQuran}
            detail={s.occurrences(formatCount(lemma.freq, locale))}
            onPress={() => push({ name: "word", id: lemma.id })}
          />
        </>
      )}
    </Screen>
  );
}
