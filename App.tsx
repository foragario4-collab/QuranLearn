import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Pressable, StatusBar, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { SQLiteProvider, deleteDatabaseSync } from "expo-sqlite";
import Storage from "expo-sqlite/kv-store";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFonts, AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran";
import { ThemeProvider, useTheme } from "./src/theme.tsx";
import { I18nProvider, useI18n, useLangState } from "./src/i18n.tsx";
import { Setup } from "./src/screens/Setup.tsx";
import { DataProvider } from "./src/data.tsx";
import { StoreProvider } from "./src/store.tsx";
import { AudioProvider } from "./src/audio.tsx";
import { NavContext, type Nav, type Route } from "./src/nav.tsx";
import { Home } from "./src/screens/Home.tsx";
import { Words } from "./src/screens/Words.tsx";
import { Learn } from "./src/screens/Learn.tsx";
import { Quran } from "./src/screens/Quran.tsx";
import { Profile } from "./src/screens/Profile.tsx";
import { Reader } from "./src/screens/Reader.tsx";
import { WordDetail } from "./src/screens/WordDetail.tsx";
import { Training } from "./src/screens/Training.tsx";

const ICONS = ["home", "book", "school", "reader", "person"] as const;

// Neue Dateinamen bei geänderten Daten, damit Android die neue Datenbank übernimmt.
const DATABASE = "quran-v3.db";
const OLD_DATABASES = ["quran-v1.db", "quran-v2.db"];

class Boundary extends React.Component<{ children: React.ReactNode; text: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Message text={this.props.text} /> : this.props.children;
  }
}

function Message({ text }: { text?: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 }}>
      {text ? (
        <Text style={{ color: t.ink, fontSize: 17, textAlign: "center", lineHeight: 24 }}>{text}</Text>
      ) : (
        <ActivityIndicator color={t.green} size="large" />
      )}
    </View>
  );
}

function TabBar({ tab, onChange }: { tab: number; onChange: (i: number) => void }) {
  const t = useTheme();
  const { s } = useI18n();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        paddingTop: 8,
        paddingBottom: 6,
        borderTopWidth: 1,
        borderColor: t.line,
        backgroundColor: t.bg,
      }}
    >
      {ICONS.map((icon, i) => {
        const active = tab === i;
        const color = active ? t.green : t.muted;
        const label = s.tabs[i];
        return (
          <Pressable
            key={icon}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => onChange(i)}
            style={{ alignItems: "center", flex: 1, gap: 3, paddingVertical: 2 }}
          >
            <Ionicons name={active ? icon : (`${icon}-outline` as const)} size={23} color={color} />
            <Text numberOfLines={1} style={{ fontSize: 11, color, fontWeight: active ? "600" : "400" }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type Entry = { key: number; route: Route };

function Main() {
  const [tab, setTabState] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0, 4]));
  const [stack, setStack] = useState<Entry[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    // Alte Datenbank-Kopien früherer Versionen entfernen
    for (const name of OLD_DATABASES) {
      try {
        deleteDatabaseSync(name);
      } catch {}
    }
  }, []);

  const setTab = useCallback((i: number) => {
    setTabState(i);
    setVisited((v) => (v.has(i) ? v : new Set(v).add(i)));
  }, []);
  const push = useCallback((route: Route) => {
    counter.current += 1;
    const key = counter.current;
    setStack((s) => [...s, { key, route }]);
  }, []);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.length) {
        pop();
        return true;
      }
      if (tab !== 0) {
        setTab(0);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, tab, pop, setTab]);

  const nav = useMemo<Nav>(() => ({ tab, setTab, push, pop }), [tab, setTab, push, pop]);
  const screens = [<Home />, <Words />, <Learn />, <Quran />, <Profile visible={tab === 4} />];

  return (
    <NavContext.Provider value={nav}>
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, display: stack.length ? "none" : "flex" }}>
          {screens.map((screen, i) =>
            visited.has(i) ? (
              <View key={i} style={{ flex: 1, display: tab === i ? "flex" : "none" }}>
                {screen}
              </View>
            ) : null,
          )}
        </View>
        {stack.map((entry, i) => (
          <View key={entry.key} style={{ flex: 1, display: i === stack.length - 1 ? "flex" : "none" }}>
            {entry.route.name === "reader" ? (
              <Reader s={entry.route.s} a={entry.route.a} />
            ) : entry.route.name === "word" ? (
              <WordDetail id={entry.route.id} />
            ) : (
              <Training ids={entry.route.ids} title={entry.route.title} mode={entry.route.mode} />
            )}
          </View>
        ))}
      </View>
      {!stack.length && <TabBar tab={tab} onChange={setTab} />}
    </NavContext.Provider>
  );
}

function Shell() {
  const t = useTheme();
  const [loaded, error] = useFonts({ AmiriQuran_400Regular });
  const [lang, setLang] = useLangState();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar barStyle={t.dark ? "light-content" : "dark-content"} />
      {!loaded && !error ? (
        <Message />
      ) : !lang ? (
        <Setup
          onDone={(l) => {
            try {
              Storage.setItemSync("lang-v1", l);
            } catch {}
            setLang(l);
          }}
        />
      ) : (
        <I18nProvider lang={lang} onChange={setLang}>
          <Loaded />
        </I18nProvider>
      )}
    </SafeAreaView>
  );
}

function Loaded() {
  const { s } = useI18n();
  return (
    <Boundary text={s.loadError}>
      <Suspense fallback={<Message />}>
        <SQLiteProvider
          databaseName={DATABASE}
          assetSource={{ assetId: require("./assets/quran-v3.db") }}
          options={{ enableChangeListener: false }}
          useSuspense
        >
          <DataProvider>
            <StoreProvider>
              <AudioProvider>
                <Main />
              </AudioProvider>
            </StoreProvider>
          </DataProvider>
        </SQLiteProvider>
      </Suspense>
    </Boundary>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Shell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
