import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useNav } from "../nav.tsx";
import { useTheme } from "../theme.tsx";
import { useI18n } from "../i18n.tsx";
import { Arabic, Button, Card, Note, Screen, Section, Title } from "../ui.tsx";

const OPTIONS = [
  { ar: "رَبٌّ", right: false },
  { ar: "الرَّبُّ", right: true },
];

export function Learn() {
  const t = useTheme();
  const { s } = useI18n();
  const { push } = useNav();
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <Screen>
      <Title>{s.learn}</Title>
      <Section>{s.lesson1}</Section>
      <Title size={26}>{s.lessonArticle}</Title>
      <Note>{s.lessonIntro}</Note>
      <Card style={{ gap: 4 }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}
        >
          <Text style={{ color: t.ink, fontSize: 17, flexShrink: 1 }}>{s.aBook}</Text>
          <Arabic size={30}>كِتَابٌ</Arabic>
        </View>
        <View style={{ height: 1, backgroundColor: t.line }} />
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}
        >
          <Text style={{ color: t.ink, fontSize: 17, flexShrink: 1 }}>{s.theBook}</Text>
          <Arabic size={30}>الْكِتَابُ</Arabic>
        </View>
      </Card>
      <Note>{s.lessonQuestion}</Note>
      {OPTIONS.map((o, i) => {
        const chosen = picked === i;
        const bg = chosen ? (o.right ? t.right : t.wrong) : picked !== null && o.right ? t.right : t.soft;
        const white = chosen || (picked !== null && o.right);
        return (
          <Pressable
            key={o.ar}
            accessibilityRole="button"
            accessibilityLabel={o.ar + (chosen ? ", " + (o.right ? s.right : s.wrong) : "")}
            onPress={() => setPicked(i)}
            style={({ pressed }) => ({
              borderRadius: 16,
              paddingHorizontal: 18,
              paddingVertical: 6,
              backgroundColor: bg,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Arabic size={30} center color={white ? "#ffffff" : t.ink}>
              {o.ar}
            </Arabic>
          </Pressable>
        );
      })}
      {picked !== null && (
        <Note style={{ color: OPTIONS[picked].right ? t.green : t.wrong, fontWeight: "600" }}>
          {OPTIONS[picked].right ? s.hintRight : s.hintWrong}
        </Note>
      )}
      <Section>{s.tryIt}</Section>
      <Note>{s.tryText}</Note>
      <Button primary label={s.openFatiha} onPress={() => push({ name: "reader", s: 1, a: 1 })} />
    </Screen>
  );
}
