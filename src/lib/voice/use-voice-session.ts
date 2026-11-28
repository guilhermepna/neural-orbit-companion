import { useEffect, useRef, useState } from "react";
import { useJarvis } from "@/lib/jarvis-store";
import { createMicMeter, createWebSpeechInput, createWebSpeechOutput, isRecognitionSupported, toSpeakable, type SpeechInput } from "./speech";
import type { OrbState } from "@/components/jarvis/NeuralOrb";

export function useVoiceSession() {
  const [state, setState] = useState<OrbState>("idle");
  const [active, setActive] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const threadId = useRef<string | null>(null);
  const levelRef = useRef(0);
  const rec = useRef<SpeechInput | null>(null);
  const output = useRef<ReturnType<typeof createWebSpeechOutput>>(null);
  const meter = useRef<Awaited<ReturnType<typeof createMicMeter>>>(null);
  const running = useRef(false);
  const generation = useRef(0);
  const processing = useRef(false);
  const listenRef = useRef<() => void>(() => {});
  const stop = () => {
    running.current = false; generation.current += 1; processing.current = false;
    rec.current?.abort(); output.current?.cancel(); meter.current?.close(); meter.current = null;
    if (threadId.current) useJarvis.getState().stop(threadId.current);
    levelRef.current = 0; setActive(false); setState("idle");
  };
  useEffect(() => {
    output.current = createWebSpeechOutput();
    let raf = 0;
    const tick = () => { if (meter.current) levelRef.current = meter.current.read(); raf = requestAnimationFrame(tick); };
    tick();
    return () => { running.current = false; generation.current += 1; rec.current?.abort(); output.current?.cancel(); meter.current?.close(); if (threadId.current) useJarvis.getState().stop(threadId.current); cancelAnimationFrame(raf); };
  }, []);
  listenRef.current = () => {
    if (!running.current) return;
    setState("listening"); processing.current = false;
    rec.current = createWebSpeechInput({
      onInterim: setTranscript,
      onFinal: (text) => {
        if (!running.current || processing.current || !text) return;
        processing.current = true; rec.current?.stop(); setTranscript(text); setState("thinking");
        const token = generation.current;
        const id = threadId.current;
        if (!id) return;
        void useJarvis.getState().sendMessage(id, text, { mode: "voice" }).then((answer) => {
          if (!running.current || token !== generation.current) return;
          if (!answer) { setError("Não foi possível obter uma resposta. Tente novamente."); stop(); return; }
          setReply(answer); setState("speaking");
          if (output.current) output.current.speak(toSpeakable(answer), { onEnd: () => { if (token === generation.current) listenRef.current(); } });
          else listenRef.current();
        });
      },
      onError: (code) => { if (code === "aborted") return; setError(code === "not-allowed" ? "Permita o acesso ao microfone para conversar por voz." : code === "no-speech" ? "Não ouvi sua voz. Tente novamente." : "O reconhecimento de voz não está disponível. Você pode continuar no chat."); stop(); },
      onEnd: () => { if (running.current && !processing.current) listenRef.current(); },
    });
    rec.current?.start();
  };
  const start = async () => {
    if (running.current) return;
    setError("");
    if (!isRecognitionSupported()) { setError("Este navegador não oferece reconhecimento de voz. Abra no Chrome ou Edge, ou continue no chat."); return; }
    running.current = true;
    const token = ++generation.current;
    try {
      const nextMeter = await createMicMeter();
      if (!running.current || token !== generation.current) { nextMeter?.close(); return; }
      meter.current = nextMeter;
      if (!nextMeter) { setError("O microfone não está disponível neste navegador."); stop(); return; }
      if (!threadId.current) threadId.current = useJarvis.getState().createThread("voice");
      setActive(true); listenRef.current();
    } catch { setError("Não foi possível acessar o microfone. Confira a permissão do navegador."); stop(); }
  };
  return { state, active, transcript, reply, error, levelRef, start, stop, threadId };
}