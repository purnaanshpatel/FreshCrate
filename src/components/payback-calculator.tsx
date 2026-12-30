"use client";

import { useState } from "react";
import { calculateImpact, IMPACT_PRESETS, type ImpactInput } from "@/domain/impact-calculator";
import { rupees } from "@/lib/format";

type PresetKey = keyof typeof IMPACT_PRESETS;

export function PaybackCalculator() {
  const [preset, setPreset] = useState<PresetKey | null>("mango");
  const [input, setInput] = useState<ImpactInput>({ ...IMPACT_PRESETS.mango });
  const r = calculateImpact(input);

  const set = (k: keyof ImpactInput, v: number) => {
    setPreset(null);
    setInput((i) => ({ ...i, [k]: v }));
  };

  const fields: { k: keyof ImpactInput; label: string; min: number; max: number; step: number; fmt: (n: number) => string }[] = [
    { k: "weightKg", label: "Crate weight", min: 5, max: 50, step: 1, fmt: (n) => `${n} kg` },
    { k: "pricePerKg", label: "Price per kg", min: 5, max: 200, step: 1, fmt: (n) => rupees(n) },
    { k: "patchPrice", label: "Patch price per crate", min: 1, max: 30, step: 0.5, fmt: (n) => rupees(n, n % 1 ? 2 : 0) },
    { k: "shareSaved", label: "Share of crate saved (scenario)", min: 0, max: 0.3, step: 0.01, fmt: (n) => `${Math.round(n * 100)}%` },
  ];

  const pctBE = r.breakEvenShare * 100;
  const positive = r.netGain >= 0;

  return (
    <div className="card overflow-hidden">
      <div className="grid md:grid-cols-[1fr_1fr]">
        <div className="p-6 sm:p-8">
          <h2 className="text-2xl font-extrabold">Would it pay for itself?</h2>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Examples from the brief">
            {(Object.keys(IMPACT_PRESETS) as PresetKey[]).map((k) => (
              <button
                key={k}
                className="chip"
                aria-pressed={preset === k}
                onClick={() => {
                  setPreset(k);
                  setInput({ ...IMPACT_PRESETS[k] });
                }}
              >
                {IMPACT_PRESETS[k].label} example
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-5">
            {fields.map((f) => (
              <div key={f.k}>
                <div className="flex items-baseline justify-between">
                  <label htmlFor={f.k} className="font-semibold text-leaf-900">
                    {f.label}
                  </label>
                  <span className="font-extrabold tabular-nums text-leaf-950">{f.fmt(input[f.k])}</span>
                </div>
                <input
                  id={f.k}
                  type="range"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={input[f.k]}
                  onChange={(e) => set(f.k, Number(e.target.value))}
                  className="mt-2 w-full"
                  aria-valuetext={f.fmt(input[f.k])}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-leaf-900 p-6 text-paper sm:p-8" aria-live="polite">
          <p className="text-sm font-bold uppercase tracking-widest text-wood-300">Break-even</p>
          <p className="mt-2 text-5xl font-extrabold tabular-nums text-paper">{r.breakEvenKg < 10 ? r.breakEvenKg.toFixed(2) : r.breakEvenKg.toFixed(1)} kg</p>
          <p className="mt-1 text-leaf-100">
            Saving just <strong className="text-paper">{pctBE.toFixed(1)}%</strong> of the crate covers the patch.
          </p>

          {/* break-even bar */}
          <div className="mt-5 h-4 overflow-hidden rounded-full bg-leaf-800" aria-hidden>
            <div className="h-full rounded-full bg-wood-300 transition-all duration-500" style={{ width: `${Math.min(100, pctBE * 4)}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-xs text-leaf-300" aria-hidden>
            <span>0%</span>
            <span>25% of crate</span>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4">
            <Out k="Crate value" v={rupees(r.crateValue)} />
            <Out k="Value saved" v={rupees(r.valueSaved)} />
            <Out k="Patch cost" v={rupees(input.patchPrice, input.patchPrice % 1 ? 2 : 0)} />
            <Out k="Net gain" v={`${positive ? "+" : "−"}${rupees(Math.abs(r.netGain))}`} highlight={positive ? "text-wood-300" : "text-now-bg"} />
          </dl>
          <p className="mt-6 text-sm text-leaf-300">“Share saved” is a scenario you choose, not a measured result.</p>
        </div>
      </div>
    </div>
  );
}

function Out({ k, v, highlight }: { k: string; v: string; highlight?: string }) {
  return (
    <div className="rounded-2xl bg-leaf-800/70 p-4">
      <dt className="text-sm text-leaf-300">{k}</dt>
      <dd className={`text-2xl font-extrabold tabular-nums ${highlight ?? "text-paper"}`}>{v}</dd>
    </div>
  );
}
