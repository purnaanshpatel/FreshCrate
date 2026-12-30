"use client";

import { useState } from "react";
import { Check, HelpCircle } from "lucide-react";
import { CROP_PROFILES } from "@/config/demo-settings";
import { freshnessEngine } from "@/domain/freshness-engine";
import type { Crate, DotReading, DotType, FreshnessResult } from "@/domain/types";
import { useMandi } from "@/lib/mandi-store";
import { withWhatIf } from "@/domain/what-if";
import { BEADS_COLORS, CABBAGE_COLORS, PatchMini, StatusBadge } from "./crate-visuals";
import { hoursLabel, pct } from "@/lib/format";

type Choice = number | "unsure";

interface Part {
  type: DotType;
  name: string;
  plain: string;
  options: { label: string; color: string; shape?: "dot" | "strip" }[];
}

const PARTS: Part[] = [
  {
    type: "cabbage",
    name: "Red cabbage disc",
    plain: "Shows carbon dioxide, the gas fruit breathes out.",
    options: [
      { label: "Blue-green", color: CABBAGE_COLORS[0] },
      { label: "In between", color: CABBAGE_COLORS[1] },
      { label: "Purple", color: CABBAGE_COLORS[2] },
    ],
  },
  {
    type: "permanganate",
    name: "Purple beads",
    plain: "React to ripening gas (ethylene) and some other vapours.",
    options: [
      { label: "Purple", color: BEADS_COLORS[0] },
      { label: "Mixed", color: BEADS_COLORS[1] },
      { label: "Brown", color: BEADS_COLORS[2] },
    ],
  },
  {
    type: "heatStrip",
    name: "Cocoa butter heat strip",
    plain: "Spreads if the crate got hotter than about 34 °C.",
    options: [
      { label: "Not spread", color: "var(--color-cocoa-0)", shape: "strip" },
      { label: "Spread", color: "var(--color-cocoa-1)", shape: "strip" },
    ],
  },
  {
    type: "control",
    name: "Sealed control disc",
    plain: "Sealed from the air. If it changed, the patch itself may be faulty.",
    options: [
      { label: "Same", color: "var(--color-control-0)" },
      { label: "Changed", color: "var(--color-control-1)" },
    ],
  },
];

export function PatchReader({ crate, onSaved }: { crate: Crate; onSaved: (before: FreshnessResult, after: FreshnessResult) => void }) {
  const m = useMandi();
  const [choices, setChoices] = useState<Partial<Record<DotType, Choice>>>({});
  const [checked, setChecked] = useState(false);
  const complete = PARTS.every((p) => choices[p.type] !== undefined);

  const draftDots: DotReading[] = PARTS.filter((p) => choices[p.type] !== undefined).map((p) => {
    const c = choices[p.type]!;
    return c === "unsure"
      ? { type: p.type, stage: 0, confidence: 0, readable: false }
      : { type: p.type, stage: c, confidence: 1, readable: true };
  });

  const { before, after } = (() => {
    const profile = CROP_PROFILES[crate.crop];
    const [base] = withWhatIf([crate], m.seededAt, m.whatIfCelsius);
    const b = freshnessEngine.evaluate(base, profile, m.now);
    const draft = {
      ...base,
      readings: [
        ...base.readings,
        {
          id: "draft",
          takenAt: m.now.toISOString(),
          method: "manual-match" as const,
          controlChanged: choices.control === 1,
          dots: draftDots,
          supersedesEarlier: checked,
        },
      ],
    };
    return { before: b, after: freshnessEngine.evaluate(draft, profile, m.now) };
  })();

  const stage = (t: DotType) => {
    const c = choices[t];
    return c === undefined ? null : c === "unsure" ? -1 : c;
  };

  function save() {
    m.addReading(crate.id, { method: "manual-match", controlChanged: choices.control === 1, dots: draftDots, supersedesEarlier: checked });
    onSaved(before, after);
  }

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[1fr_300px]">
        <div className="p-5 sm:p-6">
          <h2 className="text-2xl font-extrabold">Read this patch</h2>
          <p className="mt-1 text-leaf-700">
            Hold the patch next to the <strong>white reference dot</strong> to judge the light. For each part, tap the colour that matches best.
          </p>

          <ol className="mt-5 space-y-5">
            {PARTS.map((p, i) => (
              <li key={p.type}>
                <fieldset>
                  <legend className="flex items-baseline gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-leaf-800 text-xs font-bold text-paper">{i + 1}</span>
                    <span className="font-bold text-leaf-950">{p.name}</span>
                  </legend>
                  <p className="ml-8 text-sm text-leaf-600">{p.plain}</p>
                  <div className="ml-8 mt-2 flex flex-wrap gap-2">
                    {p.options.map((o, stageIdx) => {
                      const selected = choices[p.type] === stageIdx;
                      return (
                        <button
                          key={o.label}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setChoices((c) => ({ ...c, [p.type]: stageIdx }))}
                          className={`flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-2 font-semibold transition-all ${
                            selected
                              ? "bg-leaf-900 text-paper shadow-lift"
                              : "bg-paper text-leaf-900 shadow-[inset_0_0_0_1.5px_var(--color-paper-3)] hover:shadow-[inset_0_0_0_1.5px_var(--color-leaf-300)]"
                          }`}
                        >
                          <span
                            aria-hidden
                            className={`${o.shape === "strip" ? "h-4 w-7 rounded" : "h-7 w-7 rounded-full"} ring-2 ring-white/70`}
                            style={{ background: o.color }}
                          />
                          {o.label}
                          {selected && <Check size={16} aria-hidden />}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={choices[p.type] === "unsure"}
                      onClick={() => setChoices((c) => ({ ...c, [p.type]: "unsure" }))}
                      className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2 font-semibold transition-all ${
                        choices[p.type] === "unsure" ? "bg-check text-white" : "bg-paper text-check shadow-[inset_0_0_0_1.5px_var(--color-paper-3)]"
                      }`}
                    >
                      <HelpCircle size={18} aria-hidden /> Not sure
                    </button>
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl bg-paper-2 p-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-leaf-700" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span>
              <span className="font-bold text-leaf-950">I opened the crate and checked it by hand</span>
              <span className="block text-sm text-leaf-600">This replaces earlier readings. Without it, a dot that already changed colour still counts.</span>
            </span>
          </label>
        </div>

        {/* Live preview */}
        <div className="border-t border-paper-3 bg-paper-2/70 p-5 sm:p-6 md:border-l md:border-t-0">
          <p className="eyebrow">Live preview</p>
          <div className="mt-3 grid place-items-center rounded-2xl bg-card p-4">
            <PatchMini
              size={240}
              stages={{ cabbage: stage("cabbage"), beads: stage("permanganate"), heat: stage("heatStrip"), control: stage("control") }}
              title="Your reading"
            />
          </div>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-sm font-semibold text-leaf-600">Now</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <StatusBadge status={before.status} size="sm" />
                <span className="text-sm font-semibold tabular-nums">
                  {pct(before.lifeUsed)} · {hoursLabel(before.hoursLeft)}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-leaf-600">With this reading</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2" aria-live="polite">
                <StatusBadge status={after.status} size="sm" />
                <span className="text-sm font-semibold tabular-nums">
                  {pct(after.lifeUsed)} · {hoursLabel(after.hoursLeft)}
                </span>
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-leaf-600">Patch colours can make a crate more urgent, never less.</p>
          <button className="btn btn-primary mt-5 w-full" disabled={!complete} onClick={save}>
            Save reading
          </button>
          {!complete && <p className="mt-2 text-center text-sm text-leaf-600">Choose all four parts to save.</p>}
        </div>
      </div>
    </div>
  );
}
