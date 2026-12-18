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
import * as Speech from "expo-speech";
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
  const dark = useColorScheme() === "dark";
  const [bg, ink, muted, green, soft] = dark
    ? ["#121714", "#fff", "#acbbb0", "#9adaae", "#202a23"]
    : ["#fff", "#141917", "#636c66", "#26623e", "#f2f5f3"];
  const [tab, go] = useState(0);
  const [query, search] = useState("");
  const [word, pick] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [options, setOptions] = useState(() => choices(0));
  const [score, count] = useState(0);
  const [known, save] = useState<number[]>(() =>
    JSON.parse(Storage.getItemSync("known") || "[]"),
  );
  const [lesson, check] = useState("");
  const [part, select] = useState(0);
  function question(i: number) {
    pick(i);
    setAnswer(null);
    setOptions(choices(i));
    go(i === data.length ? 7 : 5);
  }
  function respond(j: number) {
    if (answer !== null) return;
    setAnswer(j);
    if (j !== word) return;
    count(score + 1);
    const next = Array.from(new Set([...known, word]));
    save(next);
    try {
      Storage.setItemSync("known", JSON.stringify(next));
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
  const start = () => {
    count(0);
    question(0);
  };
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
        <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
        <ScrollView
          key={tab + "-" + word}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 23, gap: 16 }}
        >
          {tab < 5 && title(tabs[tab])}
          {tab === 0 && (
            <>
              {note("Dein Wortschatz")}
              {title(known.length + " von " + data.length)}
              {meter(known.length)}
              {note("Wörter mindestens einmal richtig erkannt")}
              {button("Training starten", start, true)}
              <View style={{ height: 12 }} />
              {note("Koranarabisch")}
              {button("01    Der bestimmte Artikel", () => go(2))}
              {button("02    Al-Fātiḥa · Vers 2", () => go(3))}
            </>
          )}
          {tab === 1 && (
            <>
              {note("Nach Häufigkeit · Auswahl ohne Verben")}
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
                "Quelle der Häufigkeiten · Quranic Arabic Corpus, Lemmas by Frequency. Die Kurzangaben zeigen eine mögliche Bedeutung. Die Aussprache nutzt die Systemstimme.",
              )}
            </>
          )}
          {(tab === 5 || tab === 6) && (
            <>
              {button(tab === 5 ? "×    Training beenden" : "‹    Wörter", () =>
                go(tab === 5 ? 0 : 1),
              )}
              {tab === 5 && note(word + 1 + " von " + data.length)}
              {tab === 5 && meter(word + 1)}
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
              <Pressable
                onPress={() =>
                  Speech.speak(data[word][0], {
                    language: "ar-SA",
                    rate: 0.8,
                    onError: () => Alert.alert("Audio nicht verfügbar"),
                  })
                }
              >
                <Text
                  style={{
                    fontSize: 20,
                    color: green,
                    textAlign: "center",
                    padding: 10,
                  }}
                >
                  <Ionicons name="volume-high" size={21} />　{data[word][3]}
                </Text>
              </Pressable>
              {tab === 6 ? (
                title(data[word][1])
              ) : (
                <>
                  {note("Was bedeutet das Wort?")}
                  {options.map((j) =>
                    button(
                      (answer !== null && j === word
                        ? "✓  "
                        : answer === j
                          ? "×  "
                          : "") + data[j][1],
                      () => respond(j),
                    ),
                  )}
                  {answer !== null &&
                    button(
                      word === data.length - 1 ? "Ergebnis" : "Weiter",
                      () => question(word + 1),
                      true,
                    )}
                </>
              )}
            </>
          )}
          {tab === 7 && (
            <>
              {title(score + " von " + data.length + " richtig")}
              {button("Noch einmal", start, true)}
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
