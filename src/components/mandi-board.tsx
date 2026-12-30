"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup } from "motion/react";
import { Clock3, FastForward, RotateCcw, Thermometer, Trash2 } from "lucide-react";
import type { CropType } from "@/config/demo-settings";
import { CROP_PLURAL, CROP_WORDS } from "@/lib/i18n";
import { useMandi, type CropFilter } from "@/lib/mandi-store";
import { clock } from "@/lib/format";
import { CrateCard } from "./crate-card";
import { DemoLabel } from "./site-chrome";
import { ReadAloud } from "./read-aloud";
import { CropIcon, StatusBadge } from "./crate-visuals";

const CROPS: CropType[] = ["tomato", "banana", "mango"];

export function MandiBoard() {
  const m = useMandi();
  const [crop, setCrop] = useState<CropFilter>("all");
  const [announce, setAnnounce] = useState("");
  const firstId = m.order[0]?.crate.id;
  const prevFirst = useRef<string | undefined>(undefined);

  // Tell screen-reader users when the top crate changes.
  useEffect(() => {
    if (prevFirst.current && firstId && prevFirst.current !== firstId) {
      setAnnounce(`Order updated. ${m.find(firstId)?.crate.label} is now first.`);
    }
    prevFirst.current = firstId;
  }, [firstId, m]);

  /** Loading or resetting the mandi shows every crate again. */
  const reset = () => {
    setCrop("all");
    m.resetDemo();
  };

  const filter = (list: typeof m.order) => (crop === "all" ? list : list.filter((r) => r.crate.crop === crop));
  const check = filter(m.board.checkStrip);
  const selling = filter(m.board.sellingOrder);

  const counts = useMemo(() => {
    const c = { "sell-now": 0, "sell-soon": 0, "can-wait": 0, "check-crate": 0 };
    m.order.forEach((r) => c[r.result.status]++);
    return c;
  }, [m.order]);

  if (!m.ready) return <BoardSkeleton />;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Try the mandi</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">Today’s selling order</h1>
          <p className="mt-2 max-w-xl text-leaf-700">
            Most urgent crate first. Move time forward or make it hotter, and watch the crates change places.
          </p>
        </div>
        <DemoLabel />
      </div>

      {/* Summary strip */}
      <div className="mt-6 flex flex-wrap gap-2" aria-label="Summary">
        {(["sell-now", "sell-soon", "can-wait", "check-crate"] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-2">
            <StatusBadge status={s} size="sm" />
            <span className="font-extrabold tabular-nums text-leaf-900">{counts[s]}</span>
          </span>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Controls */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Demo controls">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <label htmlFor="time" className="flex items-center gap-2 font-bold text-leaf-950">
                <Clock3 size={20} className="text-wood-700" /> Time
              </label>
              <span data-testid="time-offset" className="rounded-full bg-paper-2 px-2.5 py-0.5 text-sm font-bold tabular-nums text-leaf-800">
                {m.offsetHours === 0 ? "Now" : `+${m.offsetHours} h`}
              </span>
            </div>
            <input
              id="time"
              type="range"
              min={0}
              max={48}
              step={1}
              value={m.offsetHours}
              onChange={(e) => m.setOffsetHours(Number(e.target.value))}
              className="mt-4 w-full"
              aria-valuetext={`${m.offsetHours} hours from now, ${clock(m.now)}`}
            />
            <div className="mt-1 flex justify-between text-xs font-semibold text-leaf-600">
              <span>Now</span>
              <span>+24 h</span>
              <span>+48 h</span>
            </div>
            <p className="mt-2 text-sm text-leaf-700">Demo clock: {clock(m.now)}</p>
            <div className="mt-3 flex gap-2">
              <button className="btn btn-secondary flex-1 !px-3" onClick={() => m.setOffsetHours(Math.min(48, m.offsetHours + 12))}>
                <FastForward size={18} /> +12 hours
              </button>
              <button className="btn btn-ghost !px-3" onClick={() => m.setOffsetHours(0)} aria-label="Back to now" disabled={m.offsetHours === 0}>
                <RotateCcw size={18} />
              </button>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <label htmlFor="temp" className="flex items-center gap-2 font-bold text-leaf-950">
                <Thermometer size={20} className="text-wood-700" /> Mandi temperature
              </label>
              <span data-testid="temp-value" className="rounded-full bg-paper-2 px-2.5 py-0.5 text-sm font-bold tabular-nums text-leaf-800">
                {m.whatIfCelsius === null ? "As recorded" : `${m.whatIfCelsius} °C`}
              </span>
            </div>
            <input
              id="temp"
              type="range"
              min={5}
              max={45}
              step={1}
              value={m.whatIfCelsius ?? 30}
              onChange={(e) => m.setWhatIfCelsius(Number(e.target.value))}
              className={`mt-4 w-full transition-opacity ${m.whatIfCelsius === null ? "opacity-45" : ""}`}
              aria-valuetext={m.whatIfCelsius === null ? "As recorded" : `${m.whatIfCelsius} degrees`}
            />
            <div className="mt-1 flex justify-between text-xs font-semibold text-leaf-600">
              <span>5 °C</span>
              <span>Cool room · Hot shed</span>
              <span>45 °C</span>
            </div>
            <p className="mt-2 text-sm text-leaf-700">
              {m.whatIfCelsius === null
                ? "Each crate keeps its own recorded temperature."
                : "From now on, every crate is kept at this temperature."}
            </p>
            {m.whatIfCelsius !== null && m.whatIfCelsius < 10 && (
              <p className="mt-2 text-sm font-semibold text-soon">Below 10 °C, tomatoes can suffer chilling injury.</p>
            )}
            {m.whatIfCelsius !== null && (
              <button className="btn btn-ghost mt-2 !min-h-10 !px-3 text-sm" onClick={() => m.setWhatIfCelsius(null)}>
                <RotateCcw size={16} /> Use recorded temperatures
              </button>
            )}
          </div>

          <ReadAloud />
        </aside>

        {/* Board */}
        <section aria-label="Crate board">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by crop">
              <button className="chip" aria-pressed={crop === "all"} onClick={() => setCrop("all")}>
                All <span className="opacity-70">{m.order.length}</span>
              </button>
              {CROPS.map((c) => (
                <button key={c} className="chip" aria-pressed={crop === c} onClick={() => setCrop(c)}>
                  <CropIcon crop={c} size={20} /> {CROP_WORDS.en[c]}
                </button>
              ))}
            </div>
          </div>

          <p className="sr-only" aria-live="polite">
            {announce}
          </p>

          {m.order.length === 0 ? (
            <EmptyAll onLoad={reset} />
          ) : check.length + selling.length === 0 ? (
            <div className="card mt-6 grid place-items-center gap-3 p-10 text-center">
              <p className="text-xl font-bold text-leaf-950">No {crop !== "all" ? CROP_PLURAL[crop] : "crates"} in this list</p>
              <button className="btn btn-secondary" onClick={() => setCrop("all")}>
                Clear filter
              </button>
            </div>
          ) : (
            <LayoutGroup>
              {check.length > 0 && (
                <div className="mt-6 rounded-3xl stripes p-3 sm:p-4">
                  <h2 className="flex items-center gap-2 px-1 pb-3 text-lg font-extrabold text-check">
                    Open and check first <span className="text-sm font-semibold">({check.length})</span>
                  </h2>
                  <ul className="grid items-start gap-3 md:grid-cols-2">
                    <AnimatePresence mode="popLayout">
                      {check.map((r) => (
                        <CrateCard key={r.crate.id} item={r} now={m.now} rank={r.position} />
                      ))}
                    </AnimatePresence>
                  </ul>
                </div>
              )}
              <h2 className="mt-7 px-1 text-lg font-extrabold text-leaf-950">Selling order</h2>
              <ul className="mt-3 grid items-start gap-3 md:grid-cols-2">
                <AnimatePresence mode="popLayout">
                  {selling.map((r) => (
                    <CrateCard key={r.crate.id} item={r} now={m.now} rank={r.position} />
                  ))}
                </AnimatePresence>
              </ul>
            </LayoutGroup>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-paper-3 pt-5">
            <p className="text-sm text-leaf-600">
              {m.persistent ? "Changes are saved in this browser only." : "Browser storage is blocked: changes last until you close this page."}
            </p>
            <div className="flex gap-2">
              <button className="btn btn-ghost text-sm" onClick={reset}>
                <RotateCcw size={16} /> Reset demo
              </button>
              {m.order.length > 0 && (
                <button className="btn btn-ghost text-sm" onClick={m.clearAll}>
                  <Trash2 size={16} /> Remove all
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyAll({ onLoad }: { onLoad: () => void }) {
  return (
    <div className="card mt-6 grid place-items-center gap-4 p-12 text-center">
      <div className="slats h-16 w-24 rounded-xl" aria-hidden />
      <p className="text-xl font-bold text-leaf-950">No crates in the mandi</p>
      <button className="btn btn-primary" onClick={onLoad}>
        Load demo mandi
      </button>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6" aria-busy="true" aria-label="Loading the demo mandi">
      <div className="h-10 w-72 animate-pulse rounded-xl bg-paper-2" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="h-80 animate-pulse rounded-2xl bg-paper-2" />
        <div className="grid gap-3 xl:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-paper-2" />
          ))}
        </div>
      </div>
    </div>
  );
}
