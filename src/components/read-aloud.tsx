"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { LANGS, spokenLine } from "@/lib/i18n";
import { useLang } from "@/lib/language";
import { useMandi } from "@/lib/mandi-store";

/**
 * Reads the top three crates aloud, in the same order as the screen.
 * Never plays by itself. If the browser has no voice for the language,
 * the same words appear as large text instead.
 */
export function ReadAloud() {
  const { order } = useMandi();
  const { lang } = useLang();
  const [speaking, setSpeaking] = useState(false);
  const [fallback, setFallback] = useState<string[] | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  const lines = order.slice(0, 3).map((r, i) => spokenLine(r.crate.label, r.result.status, r.result.hoursLeft, i + 1, lang));

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  // A new language makes the shown words stale: clear them and stop speaking.
  useEffect(() => {
    window.speechSynthesis?.cancel();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFallback(null);
    setSpeaking(false);
  }, [lang]);

  function speak() {
    if (lines.length === 0) return;
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const target = LANGS.find((l) => l.id === lang)!.speech;
    const voice = synth?.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(target.slice(0, 2)));
    // No speech engine, or no voice for Hindi/Marathi on this device: show large text.
    if (!synth || (lang !== "en" && !voice)) {
      setFallback(lines);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(lines.join(" "));
    u.lang = target;
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => {
      setSpeaking(false);
      setFallback(lines);
    };
    utterRef.current = u;
    setSpeaking(true);
    setFallback(lines); // also show the words while speaking
    synth.speak(u);
  }

  function stop() {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={speaking ? stop : speak} disabled={lines.length === 0} aria-live="polite">
          {speaking ? <Square size={18} /> : <Volume2 size={20} />}
          {speaking ? "Stop" : "Read top 3 aloud"}
        </button>
        <span className="text-sm text-leaf-600">
          in <strong className="text-leaf-900">{LANGS.find((l) => l.id === lang)!.label}</strong> · change at the top
        </span>
      </div>
      {fallback && (
        <ol className="mt-4 space-y-1.5 text-xl font-bold leading-snug text-leaf-950 animate-rise" lang={lang}>
          {fallback.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      )}
      {lang !== "en" && <p className="mt-3 text-sm text-leaf-600">Hindi and Marathi wording is a draft, to be checked by a fluent speaker.</p>}
    </div>
  );
}
