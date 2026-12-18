import { Updater } from "./Updater";
import { update, due, type History } from "./review";
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  useColorScheme,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import Storage from "expo-sqlite/kv-store";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from "expo-audio";
import { feedback } from "./feedback";
const clips = [
  require("./audio/0.mp3"),
  require("./audio/1.mp3"),
  require("./audio/2.mp3"),
  require("./audio/3.mp3"),
  require("./audio/4.mp3"),
  require("./audio/5.mp3"),
  require("./audio/6.mp3"),
  require("./audio/7.mp3"),
  require("./audio/8.mp3"),
  require("./audio/9.mp3"),
  require("./audio/10.mp3"),
  require("./audio/11.mp3"),
];
function Pronunciation({ index, color }: { index: number; color: string }) {
  const player = useAudioPlayer(clips[index]);
  const status = useAudioPlayerStatus(player);
  async function play() {
    try {
      await setAudioModeAsync({ playsInSilentMode: true });
      await player.seekTo(0);
      player.play();
    } catch {
      Alert.alert("Wiedergabe fehlgeschlagen", "Bitte versuche es erneut.");
    }
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Aussprache anhören"
      onPress={play}
      style={({ pressed }) => ({
        opacity: pressed ? 0.5 : 1,
        alignSelf: "center",
        padding: 12,
      })}
    >
      <Text style={{ fontSize: 20, color }}>
        <Ionicons
          name={status.playing ? "volume-high" : "play-circle-outline"}
          size={24}
        />
        　{data[index][3]}
      </Text>
    </Pressable>
  );
}
import { data } from "./words";

const tabs = ["Heute", "Wörter", "Lernen", "Koran", "Profil"];
const icons = [
  "home-outline",
  "book-outline",
  "school-outline",
  "reader-outline",
  "person-outline",
] as const;
const verse = [
  ["الْحَمْدُ", "das Lob"],
  ["لِلَّهِ", "Allah gebührt"],
  ["رَبِّ", "Herr"],
  ["الْعَالَمِينَ", "der Welten"],
];
function choices(i: number) {
  const a = [i, (i + 1) % data.length, (i + 4) % data.length];
  for (let j = 2; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [a[j], a[k]] = [a[k], a[j]];
  }
  return a;
}
const normalize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();

export default function App() {
  const scroll = React.useRef<ScrollView>(null);
  const dark = useColorScheme() === "dark";
  const [bg, ink, muted, green, soft] = dark
    ? ["#121714", "#fff", "#acbbb0", "#9adaae", "#202a23"]
    : ["#fff", "#141917", "#636c66", "#26623e", "#f2f5f3"];
  const [tab, go] = useState(0);
  const [query, search] = useState("");
  const [word, pick] = useState(0);
  React.useEffect(
    () => scroll.current?.scrollTo({ y: 0, animated: false }),
    [tab, word],
  );
  const [answer, setAnswer] = useState<number | null>(null);
  const [options, setOptions] = useState(() => choices(0));
  const [score, count] = useState(0);
  const keys = data.map((row) => row[0]);
  const [history, save] = useState<History>(() => {
    const stored = Storage.getItemSync("review-v1");
    if (stored) return JSON.parse(stored);
    const old: number[] = JSON.parse(Storage.getItemSync("known") || "[]");
    const original = keys.filter((k) => k !== "قَالَ" && k !== "كَانَ");
    return Object.fromEntries(
      old
        .filter((i) => original[i])
        .map((i) => [original[i], { level: 1, due: 0 }]),
    );
  });
  const [now, tick] = useState(Date.now);
  React.useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const pending = due(keys, history, now);
  const known = keys
    .map((_, i) => i)
    .filter((i) => history[keys[i]]?.level > 0);
  const [queue, setQueue] = useState(keys.map((_, i) => i));
  const [position, setPosition] = useState(0);
  const [lesson, check] = useState("");
  const [part, select] = useState(0);
  function question(index: number, round = queue) {
    if (index >= round.length) {
      go(7);
      return;
    }
    const i = round[index];
    setPosition(index);
    pick(i);
    setAnswer(null);
    setOptions(choices(i));
    go(5);
  }
  function respond(j: number) {
    if (answer !== null) return;
    setAnswer(j);
    if (j === word) count(score + 1);
    const next = update(history, keys[word], j === word, Date.now());
    tick(Date.now());
    save(next);
    try {
      Storage.setItemSync("review-v1", JSON.stringify(next));
    } catch {
      Alert.alert("Fortschritt konnte nicht gespeichert werden.");
    }
  }
  const title = (s: string) => (
    <Text
      style={{ fontWeight: "700", fontSize: 34, letterSpacing: -1, color: ink }}
    >
      {s}
    </Text>
  );
  const note = (s: string) => (
    <Text style={{ color: muted, fontSize: 16, lineHeight: 24 }}>{s}</Text>
  );
  const button = (s: string, onPress: () => void, primary = false) => (
    <Pressable
      key={s}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        padding: 18,
        borderRadius: 16,
        backgroundColor: primary ? green : soft,
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <Text
        style={{
          color: primary ? bg : ink,
          fontWeight: "600",
          fontSize: 17,
          textAlign: primary ? "center" : "left",
        }}
      >
        {s}
      </Text>
    </Pressable>
  );
  const meter = (n: number) => (
    <View style={{ backgroundColor: soft, borderRadius: 6, height: 9 }}>
      <View
        style={{
          backgroundColor: green,
          borderRadius: 6,
          height: 9,
          width: `${(100 * n) / data.length}%`,
        }}
      />
    </View>
  );
  const run = (round: number[]) => {
    count(0);
    setQueue(round);
    question(0, round);
  };
  const start = () => run(keys.map((_, i) => i));
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
        <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 23, gap: 16 }}
        >
          {tab < 5 && title(tabs[tab])}
          <Updater visible={tab === 4} green={green} ink={ink} soft={soft} />
          {tab === 0 && (
            <>
              {note("Dein Wortschatz")}
              {title(known.length + " von " + data.length)}
              {meter(known.length)}
              {note("Wörter zuletzt richtig erkannt")}
              {button("Training starten", start, true)}
              {pending.length > 0 &&
                button("Jetzt wiederholen · " + pending.length, () =>
                  run(pending),
                )}
              {Object.keys(history).length > 0 &&
                !pending.length &&
                note(
                  "Nächste Wiederholung am " +
                    new Date(
                      Math.min(...Object.values(history).map((h) => h.due)),
                    ).toLocaleString("de-DE"),
                )}
              <View style={{ height: 12 }} />
              {note("Koranarabisch")}
              {button("01    Der bestimmte Artikel", () => go(2))}
              {button("02    Al-Fātiḥa · Vers 2", () => go(3))}
            </>
          )}
          {tab === 1 && (
            <>
              {note("Nach Häufigkeit · inklusive Verben")}
              <TextInput
                value={query}
                onChangeText={search}
                placeholder="Suchen"
                placeholderTextColor={muted}
                style={{
                  padding: 14,
                  backgroundColor: soft,
                  color: ink,
                  fontSize: 17,
                  borderRadius: 13,
                }}
              />
              {data.map(
                ([ar, de, n, latin], i) =>
                  normalize([ar, de, latin].join(" ")).includes(
                    normalize(query),
                  ) && (
                    <Pressable
                      key={ar}
                      onPress={() => {
                        pick(i);
                        go(6);
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 15,
                        paddingBottom: 12,
                        borderBottomWidth: 0.5,
                        borderColor: soft,
                      }}
                    >
                      {note(String(i + 1))}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: ink,
                            fontSize: 19,
                            fontWeight: "600",
                          }}
                        >
                          {de}
                        </Text>
                        {note(
                          n.toLocaleString("de-DE") +
                            " × " +
                            (known.includes(i) ? "✓" : ""),
                        )}
                      </View>
                      <Text style={{ fontSize: 32, color: ink }}>{ar}</Text>
                    </Pressable>
                  ),
              )}
            </>
          )}
          {tab === 2 && (
            <>
              {note("Lektion 1")}
              {title("Der Artikel")}
              {note(
                "Der Artikel al- steht direkt vor dem Hauptwort. Vergleiche die ersten beiden Buchstaben von rechts.",
              )}
              <Text style={{ fontSize: 25, color: ink }}>
                ein Buch　　 كِتَابٌ
              </Text>
              <Text style={{ fontSize: 25, color: ink }}>
                das Buch　　 الْكِتَابُ
              </Text>
              {note("Wie schreibst du „der Herr“?")}
              {button("رَبٌّ", () =>
                check("Der Artikel fehlt. Versuche es erneut."),
              )}
              {button("الرَّبُّ", () =>
                check(
                  "Richtig! Vor r klingt das l des Artikels wie ein zweites r.",
                ),
              )}
              {note(lesson)}
              {button("Zum Vers", () => go(3), true)}
            </>
          )}
          {tab === 3 && (
            <>
              {note("Al-Fātiḥa · 1:2 · Tippe auf ein Wort")}
              <View
                style={{
                  flexDirection: "row-reverse",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                {verse.map(([ar], i) => (
                  <Pressable key={ar} onPress={() => select(i)}>
                    <Text
                      style={{
                        fontSize: 32,
                        color: i === part ? green : ink,
                        backgroundColor: i === part ? soft : bg,
                      }}
                    >
                      {ar}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {title(verse[part][1])}
              {note(
                "Sinngemäß bedeutet der Vers „Alles Lob gebührt Allah, dem Herrn der Welten.“",
              )}
            </>
          )}
          {tab === 4 && (
            <>
              {note(
                known.length +
                  " von " +
                  data.length +
                  " Wörtern erkannt. Dein Fortschritt bleibt auf diesem Gerät.",
              )}
              {meter(known.length)}
              {note(
                "Quelle der Häufigkeiten · Quranic Arabic Corpus, Lemmas by Frequency und Verb Concordance. Die Kurzangaben zeigen eine mögliche Bedeutung. Die Aussprache ist synthetisch und offline verfügbar.",
              )}
            </>
          )}
          {(tab === 5 || tab === 6) && (
            <>
              {button(tab === 5 ? "×    Training beenden" : "‹    Wörter", () =>
                go(tab === 5 ? 0 : 1),
              )}
              {tab === 5 && note(position + 1 + " von " + queue.length)}
              {tab === 5 &&
                meter((data.length * (position + 1)) / queue.length)}
              <Text
                style={{
                  fontSize: 70,
                  color: ink,
                  textAlign: "center",
                  marginVertical: 14,
                }}
              >
                {data[word][0]}
              </Text>
              <Pronunciation index={word} color={green} />
              {tab === 6 ? (
                title(data[word][1])
              ) : (
                <>
                  {note("Was bedeutet das Wort?")}
                  {options.map((j) => {
                    const state = feedback(j, word, answer);
                    const right = state === "right",
                      wrong = state === "wrong";
                    return (
                      <Pressable
                        key={j}
                        disabled={answer !== null}
                        accessibilityRole="button"
                        accessibilityLabel={
                          data[j][1] +
                          (right ? ", richtig" : wrong ? ", falsch" : "")
                        }
                        onPress={() => respond(j)}
                        style={({ pressed }) => ({
                          padding: 18,
                          borderRadius: 16,
                          backgroundColor: right
                            ? "#128044"
                            : wrong
                              ? "#C32D38"
                              : soft,
                          opacity: pressed && answer === null ? 0.75 : 1,
                          shadowColor: right ? "#20c86b" : "#ff394b",
                          shadowOpacity: right || wrong ? 0.4 : 0,
                          shadowRadius: 10,
                          shadowOffset: { width: 0, height: 2 },
                          elevation: right || wrong ? 6 : 0,
                        })}
                      >
                        <Text
                          style={{
                            color: right || wrong ? "white" : ink,
                            fontWeight: "600",
                            fontSize: 17,
                          }}
                        >
                          {(right ? "✓  " : wrong ? "✕  " : "") + data[j][1]}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {answer !== null &&
                    button(
                      position === queue.length - 1 ? "Ergebnis" : "Weiter",
                      () => question(position + 1),
                      true,
                    )}
                </>
              )}
            </>
          )}
          {tab === 7 && (
            <>
              {title(score + " von " + queue.length + " richtig")}
              {button("Noch einmal", () => run(queue), true)}
              {button("Zu Heute", () => go(0))}
            </>
          )}
        </ScrollView>
        {tab < 5 && (
          <View
            style={{
              flexDirection: "row",
              paddingVertical: 10,
              borderTopWidth: 1,
              borderColor: soft,
            }}
          >
            {tabs.map((t, i) => (
              <Pressable
                key={t}
                onPress={() => go(i)}
                style={{ alignItems: "center", flex: 1, gap: 4 }}
              >
                <Ionicons
                  name={icons[i]}
                  size={23}
                  color={tab === i ? green : muted}
                />
                <Text
                  style={{ fontSize: 12, color: tab === i ? green : muted }}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
