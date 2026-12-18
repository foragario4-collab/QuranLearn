import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { Arabic, Button, Card, Note, Screen, Section, Title } from "../ui.tsx";

const OPTIONS = [
  { ar: "رَبٌّ", right: false, hint: "Hier fehlt der Artikel. Das heißt „ein Herr“." },
  {
    ar: "الرَّبُّ",
    right: true,
    hint: "Richtig! Vor r wird das l des Artikels nicht gesprochen: ar-rabb.",
  },
];

export function Learn() {
  const t = useTheme();
  const { push } = useNav();
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <Screen>
      <Title>Lernen</Title>
      <Section>Lektion 1</Section>
      <Title size={26}>Der bestimmte Artikel</Title>
      <Note>
        Der Artikel al- (ال) steht direkt vor dem Hauptwort und wird mit ihm zusammengeschrieben.
        Arabisch liest man von rechts nach links.
      </Note>
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: t.ink, fontSize: 17 }}>ein Buch · kitābun</Text>
          <Arabic size={30}>كِتَابٌ</Arabic>
        </View>
        <View style={{ height: 1, backgroundColor: t.line }} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: t.ink, fontSize: 17 }}>das Buch · al-kitābu</Text>
          <Arabic size={30}>الْكِتَابُ</Arabic>
        </View>
      </Card>
      <Note>Wie schreibt man „der Herr“?</Note>
      {OPTIONS.map((o, i) => {
        const chosen = picked === i;
        const bg = chosen ? (o.right ? t.right : t.wrong) : t.soft;
        return (
          <Pressable
            key={o.ar}
            accessibilityRole="button"
            accessibilityLabel={o.ar + (chosen ? (o.right ? ", richtig" : ", falsch") : "")}
            onPress={() => setPicked(i)}
            style={({ pressed }) => ({
              borderRadius: 16,
              paddingHorizontal: 18,
              paddingVertical: 6,
              backgroundColor: bg,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Arabic size={30} center color={chosen ? "#ffffff" : t.ink}>
              {o.ar}
            </Arabic>
          </Pressable>
        );
      })}
      {picked !== null && (
        <Note style={{ color: OPTIONS[picked].right ? t.green : t.wrong, fontWeight: "600" }}>
          {OPTIONS[picked].hint}
        </Note>
      )}
      <Section>Ausprobieren</Section>
      <Note>
        Im ersten Vers der Al-Fātiḥa steht der Artikel vor ar-raḥmān und ar-raḥīm – auch hier vor r,
        also ohne gesprochenes l. Tippe auf die Wörter, um ihre Bedeutung zu sehen.
      </Note>
      <Button primary label="Al-Fātiḥa öffnen" onPress={() => push({ name: "reader", s: 1, a: 1 })} />
    </Screen>
  );
}
