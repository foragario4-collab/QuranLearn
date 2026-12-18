import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioSource,
} from "expo-audio";
import { useI18n } from "./i18n.tsx";

type Audio = {
  /** Spielt eine Quelle ab; erneutes Tippen auf dieselbe Quelle stoppt sie. */
  play: (key: string, source: AudioSource) => void;
  stop: () => void;
  current: string | null;
  playing: boolean;
  loading: boolean;
  finished: string | null;
};

const AudioContext = createContext<Audio | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { s } = useI18n();
  const text = useRef(s);
  text.current = s;
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [current, setCurrent] = useState<string | null>(null);
  const [finished, setFinished] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const ready = useRef(false);
  const currentRef = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (status.playing) setWaiting(false);
  }, [status.playing]);

  useEffect(() => {
    if (status.didJustFinish && currentRef.current) {
      setFinished(currentRef.current + "#" + Date.now());
      currentRef.current = null;
      setCurrent(null);
    }
  }, [status.didJustFinish]);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    try {
      player.pause();
    } catch {}
    currentRef.current = null;
    setCurrent(null);
    setWaiting(false);
  }, [player]);

  const play = useCallback(
    (key: string, source: AudioSource) => {
      if (currentRef.current === key) {
        stop();
        return;
      }
      void (async () => {
        try {
          if (!ready.current) {
            await setAudioModeAsync({ playsInSilentMode: true });
            ready.current = true;
          }
          if (timer.current) clearTimeout(timer.current);
          currentRef.current = key;
          setCurrent(key);
          setWaiting(true);
          player.replace(source);
          player.play();
          timer.current = setTimeout(() => {
            if (currentRef.current === key && !player.playing) {
              stop();
              Alert.alert(text.current.noPlayback, text.current.noPlaybackText);
            }
          }, 15000);
        } catch {
          stop();
          Alert.alert(text.current.playbackFailed, text.current.tryAgain);
        }
      })();
    },
    [player, stop],
  );

  const value = useMemo<Audio>(
    () => ({
      play,
      stop,
      current,
      playing: !!current && status.playing,
      loading: !!current && waiting && !status.playing,
      finished,
    }),
    [play, stop, current, status.playing, waiting, finished],
  );
  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const value = useContext(AudioContext);
  if (!value) throw Error("AudioProvider fehlt");
  return value;
}
