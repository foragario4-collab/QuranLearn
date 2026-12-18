import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useData } from "../data.tsx";
import { useStore } from "../store.tsx";
import { lemmaSource, useNav } from "../nav.tsx";
import { useAudio } from "../audio.tsx";
import { useTheme } from "../theme.tsx";
import { choices } from "../progress.ts";
import { feedback } from "../feedback.ts";
import { posName, shuffle } from "../text.ts";
import { Arabic, Back, Button, IconButton, Meter, Note, Screen, Title } from "../ui.tsx";

export function Training({ ids, title }: { ids: number[]; title: string }) {
  const t = useTheme();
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
    () => (lemma ? choices(lemma, lemmas) : []),
    [lemma, index, lemmas],
  );

  function respond(id: number) {
    if (picked !== null || !lemma) return;
    setPicked(id);
    const right = id === lemma.id;
    if (right) setScore((s) => s + 1);
    else setWrong((w) => [...w, lemma.id]);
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
        <Back label="Heute" onPress={pop} />
        <Title>
          {score} von {queue.length} richtig
        </Title>
        <Meter value={queue.length ? score / queue.length : 0} />
        <Note>
          {wrong.length
            ? "Falsche Antworten kommen in zehn Minuten wieder dran."
            : "Alles richtig. Die Wörter kommen nach und nach zur Wiederholung."}
        </Note>
        {wrong.length > 0 && (
          <Button primary label="Fehler wiederholen" onPress={() => restart(wrong)} />
        )}
        <Button icon="checkmark" label="Fertig" onPress={pop} />
      </Screen>
    );
  }
  if (!lemma) return null;
  const key = "lemma:" + lemma.id;

  return (
    <Screen>
      <Back label="Training beenden" onPress={pop} />
      <Note>
        {title} · {index + 1} von {queue.length}
      </Note>
      <Meter value={(index + (picked !== null ? 1 : 0)) / queue.length} />
      <View style={{ alignItems: "center", paddingVertical: 6 }}>
        <Arabic size={60} center>
          {lemma.ar}
        </Arabic>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <IconButton
            icon={audio.current === key && audio.playing ? "volume-high" : "play-circle-outline"}
            busy={audio.current === key && audio.loading}
            label="Aussprache anhören"
            onPress={() => audio.play(key, lemmaSource(lemma, lemmas))}
            size={30}
          />
          <Text style={{ color: t.muted, fontSize: 15 }}>{posName(lemma.pos)}</Text>
        </View>
      </View>
      <Note>Was bedeutet das Wort?</Note>
      {options.map((id) => {
        const option = byId.get(id);
        if (!option) return null;
        const state = feedback(id, lemma.id, picked);
        const right = state === "right";
        const bad = state === "wrong";
        return (
          <Pressable
            key={id}
            disabled={picked !== null}
            accessibilityRole="button"
            accessibilityLabel={option.de + (right ? ", richtig" : bad ? ", falsch" : "")}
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
              {(right ? "✓  " : bad ? "✕  " : "") + option.de}
            </Text>
          </Pressable>
        );
      })}
      {picked !== null && (
        <>
          <Button
            primary
            label={index === queue.length - 1 ? "Ergebnis" : "Weiter"}
            onPress={next}
          />
          <Button
            icon="book-outline"
            label="Wort im Koran ansehen"
            detail={lemma.freq + " Vorkommen"}
            onPress={() => push({ name: "word", id: lemma.id })}
          />
        </>
      )}
    </Screen>
  );
}
