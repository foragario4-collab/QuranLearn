import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "../theme.tsx";
import { LANGS, type Lang } from "../i18n.tsx";
import { Arabic, Button, Note, PAD, Title } from "../ui.tsx";

export function LanguagePicker({ value, onChange }: { value: Lang | null; onChange: (l: Lang) => void }) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ backgroundColor: t.soft, borderRadius: 18, overflow: "hidden" }}
    >
      {LANGS.map((l, i) => {
        const active = l.key === value;
        return (
          <Pressable
            key={l.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={l.label}
            onPress={() => onChange(l.key)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              minHeight: 56,
              paddingHorizontal: 18,
              borderTopWidth: i ? 1 : 0,
              borderColor: t.line,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text style={{ flex: 1, color: t.ink, fontSize: 17, fontWeight: active ? "600" : "400" }}>
              {l.label}
            </Text>
            <Ionicons
              name={active ? "radio-button-on" : "radio-button-off"}
              size={22}
              color={active ? t.green : t.muted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const TEXT: Record<Lang, { title: string; note: string; go: string }> = {
  de: {
    title: "Willkommen bei QuranLearn",
    note: "Wähle die Sprache der App. Du kannst sie später im Profil ändern.",
    go: "Weiter",
  },
  "sr-Latn": {
    title: "Dobro došli u QuranLearn",
    note: "Izaberi jezik aplikacije. Kasnije ga možeš promeniti u profilu.",
    go: "Dalje",
  },
  "sr-Cyrl": {
    title: "Добро дошли у QuranLearn",
    note: "Изабери језик апликације. Касније га можеш променити у профилу.",
    go: "Даље",
  },
};

/** Erster Start: Sprache wählen. */
export function Setup({ onDone }: { onDone: (l: Lang) => void }) {
  const [choice, setChoice] = useState<Lang>("de");
  const text = TEXT[choice];
  return (
    <View style={{ flex: 1, padding: PAD, justifyContent: "center", gap: 22 }}>
      <Arabic size={44} center>
        بِسْمِ ٱللَّهِ
      </Arabic>
      <Title size={30}>{text.title}</Title>
      <Note>{text.note}</Note>
      <LanguagePicker value={choice} onChange={setChoice} />
      <Button primary label={text.go} onPress={() => onDone(choice)} />
    </View>
  );
}
