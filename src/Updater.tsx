import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
  Switch,
} from "react-native";
import Storage from "expo-sqlite/kv-store";
import * as FS from "expo-file-system/legacy";
import { File } from "expo-file-system";
import { digest, CryptoDigestAlgorithm } from "expo-crypto";
import { startActivityAsync } from "expo-intent-launcher";
import { expo } from "../app.json";
import { project, releases, newer, checksum } from "./releases.ts";
import type { Strings } from "./i18n.tsx";

async function request(url: string) {
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(url, {
      signal: c.signal,
      headers: { "Cache-Control": "no-cache" },
    });
    if (!r.ok) throw Error("http");
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}
export function Updater({
  visible,
  green,
  ink,
  soft,
  text,
}: {
  visible: boolean;
  green: string;
  ink: string;
  soft: string;
  text: Strings["u"];
}) {
  const tx = useRef(text);
  tx.current = text;
  const [auto, toggle] = useState(
    () => Storage.getItemSync("automatic") !== "off",
  );
  const [tag, setTag] = useState("");
  const [info, status] = useState("");
  const [busy, working] = useState(false);
  const lock = useRef(false);
  async function install(version: string) {
    if (lock.current || !newer(version, expo.version)) return;
    lock.current = true;
    working(true);
    const base = releases + "/download/" + version + "/";
    const path = FS.cacheDirectory + "QuranLearn-" + version + ".apk";
    let stage = tx.current.failedDownload;
    try {
      status(tx.current.loading);
      const expected = checksum(await request(base + "SHA256SUMS.txt"));
      const result = await FS.downloadAsync(base + "QuranLearn.apk", path);
      if (result.status !== 200) throw Error();
      stage = tx.current.unverified;
      status(tx.current.comparing);
      const hash = await digest(
        CryptoDigestAlgorithm.SHA256,
        await new File(path).bytes(),
      );
      const actual = Array.from(new Uint8Array(hash), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("");
      if (actual !== expected) throw Error();
      stage = tx.current.noInstaller;
      const uri = await FS.getContentUriAsync(path);
      status(tx.current.confirm);
      await startActivityAsync("android.intent.action.VIEW", {
        data: uri,
        type: "application/vnd.android.package-archive",
        flags: 1,
      });
      status(tx.current.blocked);
    } catch {
      await FS.deleteAsync(path, { idempotent: true }).catch(() => {});
      status(stage);
      Alert.alert("Update", stage, [
        { text: "OK" },
        {
          text: tx.current.openGithub,
          onPress: () => void Linking.openURL(releases),
        },
      ]);
    } finally {
      lock.current = false;
      working(false);
    }
  }
  async function check(manual: boolean) {
    if (lock.current) return;
    lock.current = true;
    working(true);
    status(tx.current.searching);
    try {
      const r = JSON.parse(
        await request(
          "https://api.github.com/repos/" + project + "/releases/latest",
        ),
      );
      const v = r.tag_name;
      if (
        !/^v\d+\.\d+\.\d+$/.test(v) ||
        r.draft ||
        r.prerelease ||
        !["QuranLearn.apk", "SHA256SUMS.txt"].every((n) =>
          r.assets.some((a: { name: string }) => a.name === n),
        )
      )
        throw Error();
      Storage.setItemSync("lastUpdateCheck", String(Date.now()));
      if (newer(v, expo.version)) {
        setTag(v);
        status(tx.current.available(v.slice(1)));
        Alert.alert(tx.current.availableTitle, tx.current.availableText(v.slice(1)), [
          { text: tx.current.later },
          { text: tx.current.update, onPress: () => void install(v) },
        ]);
      } else {
        setTag("");
        status(tx.current.upToDate);
      }
    } catch {
      status(
        manual ? tx.current.checkFailed : tx.current.autoFailed,
      );
    } finally {
      lock.current = false;
      working(false);
    }
  }
  useEffect(() => {
    // Heruntergeladene Update-Dateien früherer Starts entfernen
    if (Platform.OS !== "android" || !FS.cacheDirectory) return;
    const dir = FS.cacheDirectory;
    FS.readDirectoryAsync(dir)
      .then((names) =>
        Promise.all(
          names
            .filter((n) => /^QuranLearn-v[\d.]+\.apk$/.test(n))
            .map((n) => FS.deleteAsync(dir + n, { idempotent: true })),
        ),
      )
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (
      Platform.OS === "android" &&
      auto &&
      Date.now() - Number(Storage.getItemSync("lastUpdateCheck") || 0) >=
        86400000
    )
      void check(false);
  }, [auto]);
  if (!visible || Platform.OS !== "android") return null;
  return (
    <View
      style={{ gap: 12, backgroundColor: soft, padding: 16, borderRadius: 18 }}
    >
      <Text style={{ fontWeight: "700", fontSize: 19, color: ink }}>
        QuranLearn {expo.version}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ color: ink, flex: 1 }}>
          {text.daily}
        </Text>
        <Switch
          accessibilityLabel={text.dailyA11y}
          value={auto}
          onValueChange={(v) => {
            Storage.setItemSync("automatic", v ? "on" : "off");
            toggle(v);
          }}
        />
      </View>
      {!!info && (
        <Text accessibilityLiveRegion="polite" style={{ color: ink }}>
          {info}
        </Text>
      )}
      {!busy && (
        <Pressable
          accessibilityRole="button"
          onPress={() => (tag ? install(tag) : check(true))}
        >
          <Text
            style={{
              paddingVertical: 12,
              fontWeight: "600",
              fontSize: 17,
              color: green,
            }}
          >
            {tag ? text.update : text.search}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
