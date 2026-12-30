"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw, Sun, Snowflake } from "lucide-react";
import { CROP_PROFILES } from "@/config/demo-settings";
import { seedDemoCrates } from "@/data/demo-crates";
import { freshnessEngine } from "@/domain/freshness-engine";
import { hoursLabel, pct } from "@/lib/format";
import { StatusBadge } from "./crate-visuals";

/** A wooden crate of tomatoes, drawn so A and B look the same. */
export function CrateArt({ className = "" }: { className?: string }) {
  const fruit = [
    [22, 26], [42, 22], [62, 27], [82, 23], [102, 26],
    [32, 38], [52, 36], [72, 38], [92, 36],
  ];
  return (
    <svg viewBox="0 0 124 86" className={className} aria-hidden>
      {fruit.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="11" fill="#d9442f" />
          <circle cx={x - 3} cy={y - 3} r="3" fill="#fff" opacity=".22" />
          <path d={`M${x - 3} ${y - 10}l3 2 3-2`} stroke="#3d7253" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <rect x="4" y="40" width="116" height="42" rx="5" fill="var(--color-wood-500)" />
      <rect x="4" y="53" width="116" height="2.5" fill="var(--color-wood-700)" opacity=".5" />
      <rect x="4" y="67" width="116" height="2.5" fill="var(--color-wood-700)" opacity=".5" />
      <rect x="10" y="46" width="22" height="14" rx="3" fill="#fffdf9" opacity=".92" />
      <circle cx="16" cy="53" r="3.2" fill="var(--color-cabbage-0)" />
      <circle cx="25" cy="53" r="3.2" fill="#fff" stroke="#ddd" strokeWidth=".8" />
    </svg>
  );
}

export function ABReveal() {
  const [guess, setGuess] = useState<"A" | "B" | null>(null);

  const { a, b } = useMemo(() => {
    const base = Date.UTC(2027, 0, 7, 1, 0); // fixed example morning
    const crates = seedDemoCrates(base);
    const now = new Date(base);
    const ev = (id: string) => {
      const c = crates.find((x) => x.id === id)!;
      return { crate: c, result: freshnessEngine.evaluate(c, CROP_PROFILES[c.crop], now) };
    };
    return { a: ev("A"), b: ev("B") };
  }, []);

  const revealed = guess !== null;
  const right = guess === "B";

  const options = [
    { id: "A" as const, arrived: "Arrived 36 hours ago", where: "Kept in the cool back room", icon: Snowflake, data: a },
    { id: "B" as const, arrived: "Arrived 20 hours ago", where: "Kept under the tin roof", icon: Sun, data: b },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="p-6 sm:p-8">
        <p className="eyebrow">Your turn</p>
        <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">Two crates look the same. Which do you sell first?</h2>
        <p className="mt-2 max-w-2xl text-leaf-700">
          Both are tomatoes from the same farm. Looking, touching and smelling tell you little. Pick one.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {options.map((o) => {
            const chosen = guess === o.id;
            const isAnswer = o.id === "B";
            return (
              <button
                key={o.id}
                disabled={revealed}
                onClick={() => setGuess(o.id)}
                className={`group relative rounded-3xl p-5 text-left transition-all ${
                  revealed
                    ? isAnswer
                      ? "bg-now-bg ring-2 ring-now"
                      : "bg-paper-2"
                    : "bg-paper-2 hover:-translate-y-1 hover:bg-wood-100 hover:shadow-lift"
                } ${chosen ? "outline outline-3 outline-offset-2 outline-leaf-800" : ""}`}
                aria-pressed={chosen}
              >
                <div className="flex items-start justify-between">
                  <span className="text-5xl font-extrabold text-leaf-950">{o.id}</span>
                  {chosen && <span className="rounded-full bg-leaf-900 px-2.5 py-1 text-xs font-bold text-paper">Your pick</span>}
                </div>
                <CrateArt className="mx-auto mt-2 w-full max-w-[220px] transition-transform group-hover:scale-[1.03]" />
                <p className="mt-3 font-bold text-leaf-950">{o.arrived}</p>
                <p className="flex items-center gap-1.5 text-leaf-700">
                  <o.icon size={16} aria-hidden /> {o.where}
                </p>
                {revealed && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 animate-pop">
                    <StatusBadge status={o.data.result.status} size="sm" />
                    <span className="text-sm font-bold tabular-nums text-leaf-900">
                      {pct(o.data.result.lifeUsed)} used · {hoursLabel(o.data.result.hoursLeft)} left
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          {revealed && (
            <div className="mt-6 rounded-3xl bg-leaf-900 p-6 text-paper animate-rise">
              <p className="text-2xl font-extrabold text-paper">{right ? "Right. Sell crate B first." : "Most people pick A. Sell crate B first."}</p>
              <p className="mt-2 max-w-3xl text-leaf-100">
                Crate B arrived later, but it sat at 35 °C, where tomatoes age almost three times as fast as at 20 °C. It has used{" "}
                {pct(b.result.lifeUsed)} of its life. Crate A, kept cool at 15 °C, has used only {pct(a.result.lifeUsed)}.{" "}
                <strong className="text-paper">First in, first out gets this wrong.</strong>
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/mandi" className="btn bg-paper text-leaf-950 hover:bg-wood-100">
                  See the full mandi <ArrowRight size={18} />
                </Link>
                <button className="btn text-paper hover:bg-leaf-800" onClick={() => setGuess(null)}>
                  <RotateCcw size={18} /> Try again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
