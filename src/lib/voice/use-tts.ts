import { useCallback, useEffect, useRef, useState } from "react";
import { createWebSpeechOutput, toSpeakable, type SpeechOutput } from "./speech";

/** Plays one message at a time aloud; returns the id currently speaking. */
export function useTts() {
  const out = useRef<SpeechOutput | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  useEffect(() => {
    out.current = createWebSpeechOutput();
    return () => out.current?.cancel();
  }, []);
  const toggle = useCallback(
    (id: string, text: string) => {
      const o = out.current;
      if (!o) return false;
      if (speakingId === id) {
        o.cancel();
        setSpeakingId(null);
        return true;
      }
      setSpeakingId(id);
      o.speak(toSpeakable(text), { onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)) });
      return true;
    },
    [speakingId],
  );
  return { speakingId, toggle, supported: () => out.current !== null };
}
