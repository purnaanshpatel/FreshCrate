"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle, Send, X } from "lucide-react";
import { useMandi } from "@/lib/mandi-store";
import { useLang } from "@/lib/language";
import { nextSuggestion, readyAnswer, SUGGESTED, summarise, type Answer, type QuestionId } from "@/lib/assistant-knowledge";

interface Msg {
  role: "user" | "bot";
  text: string;
  sources?: string[];
  action?: Answer["action"];
}

/**
 * Guided assistant. Never opens by itself; sits in the corner so it never
 * covers the page's main button. Suggested questions are answered instantly
 * from the engine; free text goes to the server route with a safe fallback.
 */
export function Assistant() {
  const m = useMandi();
  const { lang } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function askReady(id: QuestionId, label: string) {
    const a = readyAnswer(id, m.order);
    setMsgs((x) => [...x, { role: "user", text: label }, { role: "bot", ...a }]);
  }

  function doHotter() {
    const before = m.order[0]?.crate.label;
    const current = m.whatIfCelsius ?? Math.round(m.order[0]?.result.currentCelsius ?? 30);
    const next = Math.min(45, current + 5);
    m.setWhatIfCelsius(next);
    setMsgs((x) => [
      ...x,
      { role: "bot", text: `Done: the mandi is now ${next} °C from this moment on. Watch the board reorder.${before ? ` ${before} was first before the change.` : ""}`, sources: ["Freshness engine"], action: { label: "Open the board", href: "/mandi" } },
    ]);
    if (!path.startsWith("/mandi")) router.push("/mandi");
  }

  async function askFree(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim().slice(0, 300);
    if (!q || busy) return;
    setText("");
    setMsgs((x) => [...x, { role: "user", text: q }]);
    setBusy(true);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8_000);
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, page: path, lang, crates: summarise(m.order).slice(0, 100) }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({ fallback: true }));
      if (data.text) setMsgs((x) => [...x, { role: "bot", text: data.text, sources: data.sources }]);
      else throw new Error("fallback");
    } catch {
      setMsgs((x) => [
        ...x,
        { role: "bot", text: "I can’t answer free questions right now. Tap one of the questions below — those answers come straight from the crate board.", sources: ["Ready-made answers"] },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const suggestion = nextSuggestion(path);

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="btn btn-secondary fixed bottom-4 right-4 z-40 !rounded-full !pl-3.5 shadow-lift sm:bottom-6 sm:right-6"
          aria-haspopup="dialog"
        >
          <MessageCircle size={20} className="text-wood-700" /> Ask FreshCrate
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-label="FreshCrate assistant"
          className="fixed inset-x-2 bottom-2 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-3xl bg-card shadow-lift ring-1 ring-paper-3 animate-pop sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]"
        >
          <div className="flex items-center justify-between border-b border-paper-3 bg-paper-2 px-4 py-3">
            <div>
              <p className="font-extrabold text-leaf-950">Ask FreshCrate</p>
              <p className="text-xs text-leaf-600">Answers from the crate board and approved facts only</p>
            </div>
            <button className="btn btn-ghost !min-h-11 !px-3" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X size={20} />
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.length === 0 && (
              <p className="rounded-2xl bg-paper p-3 text-[0.97rem] text-leaf-800">
                Hi! I can explain the selling order, why a crate is urgent, and what is and isn’t proven yet. Pick a question to start.
              </p>
            )}
            {msgs.map((msg, i) =>
              msg.role === "user" ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-leaf-800 px-3.5 py-2 text-paper">
                  {msg.text}
                </p>
              ) : (
                <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-md bg-paper px-3.5 py-2.5">
                  <p className="whitespace-pre-line text-[0.97rem] text-leaf-900">{msg.text}</p>
                  {msg.sources && <p className="mt-1.5 text-xs font-semibold text-wood-700">Source: {msg.sources.join(", ")}</p>}
                  {msg.action &&
                    (msg.action.doHotter ? (
                      <button className="btn btn-primary mt-2 !min-h-10 text-sm" onClick={doHotter}>
                        {msg.action.label}
                      </button>
                    ) : msg.action.href ? (
                      <Link href={msg.action.href} className="btn btn-secondary mt-2 !min-h-10 text-sm" onClick={() => setOpen(false)}>
                        {msg.action.label} <ArrowRight size={16} />
                      </Link>
                    ) : null)}
                </div>
              ),
            )}
            {busy && <p className="w-fit animate-pulse rounded-2xl bg-paper px-3.5 py-2 text-leaf-600">Thinking…</p>}
          </div>

          <div className="border-t border-paper-3 p-3">
            <div className="flex gap-2 overflow-x-auto pb-2">
              {SUGGESTED.map((s) => (
                <button key={s.id} className="chip shrink-0 !min-h-10 whitespace-nowrap text-sm" onClick={() => askReady(s.id, s.text)}>
                  {s.text}
                </button>
              ))}
            </div>
            {suggestion && (
              <Link href={suggestion.href} onClick={() => setOpen(false)} className="mb-2 block text-sm font-semibold text-leaf-700 hover:underline">
                Next to explore: {suggestion.label} →
              </Link>
            )}
            <form onSubmit={askFree} className="flex gap-2">
              <label htmlFor="ask" className="sr-only">
                Your question
              </label>
              <input
                id="ask"
                value={text}
                maxLength={300}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ask a question…"
                className="min-h-11 flex-1 rounded-full bg-paper px-4 outline-none ring-1 ring-paper-3 focus:ring-2 focus:ring-leaf-500"
              />
              <button className="btn btn-primary !px-3.5" disabled={busy || !text.trim()} aria-label="Send">
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
