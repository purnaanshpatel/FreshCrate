"use client";

import { useState } from "react";
import { BEADS_COLORS, CABBAGE_COLORS } from "./crate-visuals";

type PartId = "reference" | "cabbage" | "beads" | "heat" | "control";

const PARTS: Record<
  PartId,
  { name: string; senses: string; plain: string; stages: { label: string; color: string }[]; limits: string[] }
> = {
  reference: {
    name: "White reference",
    senses: "Nothing — it never changes.",
    plain: "Shows what ‘white’ looks like in the current light, so the other colours can be judged fairly at dawn, under a tube light or in full sun.",
    stages: [{ label: "Always white", color: "#ffffff" }],
    limits: ["Only helps if it stays clean and dry."],
  },
  cabbage: {
    name: "Red cabbage disc",
    senses: "Carbon dioxide (CO₂)",
    plain: "Fruit breathes out carbon dioxide, faster when it is warm or ripening. Red cabbage juice changes colour as the air around it holds more of the gas.",
    stages: [
      { label: "0 · Blue-green", color: CABBAGE_COLORS[0] },
      { label: "1 · In between", color: CABBAGE_COLORS[1] },
      { label: "2 · Purple", color: CABBAGE_COLORS[2] },
    ],
    limits: ["In an open crate the gas may escape before the disc responds.", "Not yet tested against real crates."],
  },
  beads: {
    name: "Purple beads (potassium permanganate)",
    senses: "Ethylene, the ripening gas, and other reactive vapours",
    plain: "The beads turn from purple to brown as they react with ripening gas.",
    stages: [
      { label: "0 · Purple", color: BEADS_COLORS[0] },
      { label: "1 · Mixed", color: BEADS_COLORS[1] },
      { label: "2 · Brown", color: BEADS_COLORS[2] },
    ],
    limits: ["Also reacts to other vapours, so it is supporting evidence only.", "It absorbs some ethylene as well as sensing it.", "Handle with gloves; never eat test fruit."],
  },
  heat: {
    name: "Cocoa butter heat strip",
    senses: "Heat above about 34–38 °C",
    plain: "Cocoa butter melts and spreads if the crate gets very hot, and stays spread even after it cools.",
    stages: [
      { label: "Not spread", color: "var(--color-cocoa-0)" },
      { label: "Spread", color: "var(--color-cocoa-1)" },
    ],
    limits: ["On a very hot day every strip may spread, so it warns about heat but may not rank crates."],
  },
  control: {
    name: "Sealed control disc",
    senses: "Changes not caused by gas",
    plain: "A disc sealed away from the crate’s air. If it changes, something other than the fruit (light, damp, age) is affecting the patch.",
    stages: [
      { label: "Same", color: "var(--color-control-0)" },
      { label: "Changed", color: "var(--color-control-1)" },
    ],
    limits: ["If it changes, the whole crate goes to ‘Check crate’."],
  },
};

const ORDER: PartId[] = ["reference", "cabbage", "beads", "heat", "control"];

export function PatchModel() {
  const [active, setActive] = useState<PartId>("cabbage");
  const [stage, setStage] = useState(0);
  const part = PARTS[active];

  const pick = (id: PartId) => {
    setActive(id);
    setStage(0);
  };

  const cabbageFill = active === "cabbage" ? CABBAGE_COLORS[stage] : CABBAGE_COLORS[0];
  const beadsFill = active === "beads" ? BEADS_COLORS[stage] : BEADS_COLORS[0];
  const heatSpread = active === "heat" && stage === 1;
  const controlFill = active === "control" && stage === 1 ? "var(--color-control-1)" : "var(--color-control-0)";

  const ring = (id: PartId) => (active === id ? "var(--color-sun)" : "transparent");

  return (
    <div className="card overflow-hidden">
      <div className="grid md:grid-cols-[1.15fr_1fr]">
        <div className="relative bg-paper-2 p-6 sm:p-10">
          <p className="text-sm font-semibold text-leaf-600">Tap a part of the card</p>
          <svg viewBox="0 0 400 230" className="mt-4 w-full" role="group" aria-label="FreshCrate patch card">
            <rect x="6" y="6" width="388" height="218" rx="22" fill="#fffdf9" stroke="var(--color-paper-3)" strokeWidth="3" />
            <text x="28" y="44" fontSize="17" fontWeight="800" fill="var(--color-leaf-900)">FreshCrate</text>
            <text x="28" y="64" fontSize="11" fill="var(--color-leaf-600)">Hold beside the white dot to read</text>
            {/* QR placeholder */}
            <g opacity=".85">
              <rect x="326" y="24" width="48" height="48" rx="6" fill="none" stroke="var(--color-leaf-800)" strokeWidth="3" />
              <rect x="334" y="32" width="12" height="12" fill="var(--color-leaf-800)" />
              <rect x="354" y="32" width="12" height="12" fill="var(--color-leaf-800)" />
              <rect x="334" y="52" width="12" height="12" fill="var(--color-leaf-800)" />
              <rect x="354" y="54" width="6" height="6" fill="var(--color-leaf-800)" />
            </g>

            <Hit id="reference" label="White reference" onPick={pick} active={active}>
              <circle cx="60" cy="140" r="36" fill={ring("reference")} opacity=".5" />
              <circle cx="60" cy="140" r="26" fill="#fff" stroke="#d6d3cd" strokeWidth="2" />
            </Hit>
            <Hit id="cabbage" label="Red cabbage disc" onPick={pick} active={active}>
              <circle cx="142" cy="140" r="42" fill={ring("cabbage")} opacity=".5" />
              <circle cx="142" cy="140" r="32" fill={cabbageFill} style={{ transition: "fill .6s" }} />
            </Hit>
            <Hit id="beads" label="Purple beads" onPick={pick} active={active}>
              <circle cx="226" cy="140" r="40" fill={ring("beads")} opacity=".5" />
              <g fill={beadsFill} style={{ transition: "fill .6s" }}>
                {[[212, 126], [236, 124], [224, 145], [246, 147], [206, 152], [228, 164]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="10" />
                ))}
              </g>
            </Hit>
            <Hit id="heat" label="Cocoa butter heat strip" onPick={pick} active={active}>
              <rect x="268" y="102" width="62" height="76" rx="14" fill={ring("heat")} opacity=".5" />
              <rect
                x={heatSpread ? 274 : 286}
                y={heatSpread ? 112 : 116}
                width={heatSpread ? 50 : 26}
                height={heatSpread ? 56 : 48}
                rx={heatSpread ? 18 : 5}
                fill={heatSpread ? "var(--color-cocoa-1)" : "var(--color-cocoa-0)"}
                stroke="#cdb98a"
                strokeWidth="2"
                style={{ transition: "all .6s" }}
              />
            </Hit>
            <Hit id="control" label="Sealed control disc" onPick={pick} active={active}>
              <circle cx="360" cy="140" r="30" fill={ring("control")} opacity=".5" />
              <circle cx="360" cy="140" r="21" fill={controlFill} stroke="#a8afba" strokeWidth="2" strokeDasharray="4 3" style={{ transition: "fill .6s" }} />
            </Hit>
            <text x="200" y="210" textAnchor="middle" fontSize="11" fill="var(--color-leaf-600)">
              Dots have their own chemical colours. They never turn green, amber or red.
            </text>
          </svg>
          <div className="mt-4 flex flex-wrap gap-2 md:hidden">
            {ORDER.map((id) => (
              <button key={id} className="chip !min-h-11 text-sm" aria-pressed={active === id} onClick={() => pick(id)}>
                {PARTS[id].name.split(" (")[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8" aria-live="polite">
          <p className="eyebrow">Senses</p>
          <p className="mt-1 font-bold text-leaf-800">{part.senses}</p>
          <h3 className="mt-3 text-2xl font-extrabold">{part.name}</h3>
          <p className="mt-2 text-leaf-700">{part.plain}</p>

          {part.stages.length > 1 && (
            <>
              <p className="mt-5 text-sm font-bold text-leaf-900">Try the stages</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {part.stages.map((s, i) => (
                  <button
                    key={s.label}
                    aria-pressed={stage === i}
                    onClick={() => setStage(i)}
                    className="chip !min-h-11 text-sm"
                  >
                    <span aria-hidden className="h-5 w-5 rounded-full ring-2 ring-white" style={{ background: s.color }} />
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="mt-6 rounded-2xl border border-dashed border-wood-300 bg-wood-100/50 p-4">
            <p className="text-sm font-extrabold uppercase tracking-wide text-wood-900">Limits</p>
            <ul className="mt-2 space-y-1.5 text-[0.97rem] text-leaf-800">
              {part.limits.map((l) => (
                <li key={l} className="flex gap-2">
                  <span aria-hidden>—</span>
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Hit({
  id,
  label,
  active,
  onPick,
  children,
}: {
  id: PartId;
  label: string;
  active: PartId;
  onPick: (id: PartId) => void;
  children: React.ReactNode;
}) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={active === id}
      onClick={() => onPick(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick(id);
        }
      }}
      className="cursor-pointer outline-none [&:focus-visible>*:first-child]:fill-[var(--color-sun)]"
    >
      {children}
    </g>
  );
}
