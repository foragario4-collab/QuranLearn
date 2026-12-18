import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ARABIC, useTheme } from "./theme.tsx";
import { useI18n } from "./i18n.tsx";

export const PAD = 22;

export function Title({ children, size = 34 }: { children: React.ReactNode; size?: number }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{ fontWeight: "700", fontSize: size, letterSpacing: size > 28 ? -1 : -0.4, color: t.ink }}
    >
      {children}
    </Text>
  );
}

export function Note({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ color: t.muted, fontSize: 16, lineHeight: 23 }, style]}>{children}</Text>;
}

export function Section({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Text
      style={{
        color: t.muted,
        fontSize: 13,
        fontWeight: "600",
        letterSpacing: 0.6,
        textTransform: "uppercase",
        marginTop: 10,
      }}
    >
      {children}
    </Text>
  );
}

export function Arabic({
  children,
  size = 28,
  color,
  style,
  center,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  center?: boolean;
}) {
  const t = useTheme();
  return (
    <Text
      style={[
        {
          fontFamily: ARABIC,
          fontSize: size,
          color: color ?? t.ink,
          writingDirection: "rtl",
          textAlign: center ? "center" : "right",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  primary,
  icon,
  detail,
  disabled,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  detail?: string;
  disabled?: boolean;
}) {
  const t = useTheme();
  const color = primary ? t.onGreen : t.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? label + ", " + detail : label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderRadius: 16,
        backgroundColor: primary ? t.green : t.soft,
        opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: primary ? "center" : "flex-start",
        gap: 12,
      })}
    >
      {icon && <Ionicons name={icon} size={21} color={primary ? t.onGreen : t.green} />}
      <View style={{ flexShrink: 1, alignItems: primary ? "center" : "flex-start" }}>
        <Text style={{ color, fontWeight: "600", fontSize: 17 }}>{label}</Text>
        {!!detail && (
          <Text
            style={{
              color: primary ? t.onGreen : t.muted,
              fontSize: 14,
              marginTop: 2,
              opacity: primary ? 0.85 : 1,
            }}
          >
            {detail}
          </Text>
        )}
      </View>
      {!primary && <View style={{ flex: 1 }} />}
      {!primary && <Ionicons name="chevron-forward" size={18} color={t.muted} />}
    </Pressable>
  );
}

export function Meter({ value }: { value: number }) {
  const t = useTheme();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={{ backgroundColor: t.soft, borderRadius: 6, height: 9, overflow: "hidden" }}
    >
      <View style={{ backgroundColor: t.green, height: 9, width: `${pct}%`, borderRadius: 6 }} />
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ backgroundColor: t.soft, borderRadius: 20, padding: 18, gap: 10 }, style]}>
      {children}
    </View>
  );
}

export function Chip({ label }: { label: string }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.soft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Text style={{ color: t.ink, fontSize: 14 }}>{label}</Text>
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
  busy,
  size = 24,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  color?: string;
  busy?: boolean;
  size?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.5 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={color ?? t.green} />
      ) : (
        <Ionicons name={icon} size={size} color={color ?? t.green} />
      )}
    </Pressable>
  );
}

export function Back({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={s.backTo(label)}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        paddingVertical: 8,
        paddingRight: 12,
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Ionicons name="chevron-back" size={24} color={t.green} />
      <Text style={{ color: t.green, fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: PAD, paddingBottom: 40, gap: 16 }}
    >
      {children}
    </ScrollView>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: t.soft,
        borderRadius: 13,
        paddingHorizontal: 12,
        gap: 8,
      }}
    >
      <Ionicons name="search" size={18} color={t.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel={placeholder}
        style={{ flex: 1, paddingVertical: 13, color: t.ink, fontSize: 17 }}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={s.clearSearch}
          hitSlop={10}
          onPress={() => onChange("")}
        >
          <Ionicons name="close-circle" size={18} color={t.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: t.soft, borderRadius: 12, padding: 3 }}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.key)}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 10,
              alignItems: "center",
              backgroundColor: active ? t.bg : "transparent",
            }}
          >
            <Text
              style={{ color: active ? t.ink : t.muted, fontWeight: active ? "600" : "400", fontSize: 15 }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
