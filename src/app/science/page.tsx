import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, X } from "lucide-react";
import { PatchModel } from "@/components/patch-model";
import { DemoLabel, Placeholder } from "@/components/site-chrome";
import { CROP_PROFILES, ENGINE_SETTINGS } from "@/config/demo-settings";

export const metadata: Metadata = { title: "Science" };

const COMPARE: { row: string; look: 0 | 1 | 2; single: 0 | 1 | 2; fc: 0 | 1 | 2 }[] = [
  { row: "Sees inside the crate, not just the top layer", look: 0, single: 1, fc: 1 },
  { row: "Accounts for heat the crate went through", look: 0, single: 1, fc: 2 },
  { row: "Combines time, heat and gas on one card", look: 0, single: 0, fc: 2 },
  { row: "Gives a selling order across many crates", look: 0, single: 0, fc: 2 },
  { row: "Warns when the indicator itself may be faulty", look: 0, single: 0, fc: 2 },
  { row: "Needs no phone or training", look: 2, single: 2, fc: 1 },
];

function Mark({ v }: { v: 0 | 1 | 2 }) {
  if (v === 2) return <span className="inline-flex items-center gap-1 font-bold text-go"><Check size={18} /> Yes</span>;
  if (v === 1) return <span className="inline-flex items-center gap-1 font-bold text-soon"><Minus size={18} /> Partly</span>;
  return <span className="inline-flex items-center gap-1 font-bold text-check"><X size={18} /> No</span>;
}

export default function SciencePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Science</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">What the card senses, and what it cannot</h1>
          <p className="mt-3 max-w-2xl text-lg text-leaf-700">Five parts, each simple and cheap. Together they turn a crate’s hidden history into colours a phone can read.</p>
        </div>
        <DemoLabel />
      </div>

      <div className="mt-8">
        <PatchModel />
      </div>

      <section className="mt-16" aria-labelledby="rules">
        <h2 id="rules" className="text-3xl font-extrabold">From colours to a selling order</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            { n: 1, t: "Heat factor", f: "2 ^ ((°C − 20) ÷ 10)", p: "Each 10 °C above 20 °C doubles the speed of ageing. At 30 °C a crate ages twice as fast; at 10 °C, half as fast." },
            { n: 2, t: "Effective age", f: "hours × heat factor", p: "Each period at a different temperature is added up separately." },
            { n: 3, t: "Time share", f: "effective age ÷ expected life", p: `Expected life at 20 °C: tomato ${CROP_PROFILES.tomato.expectedLifeHours} h, banana ${CROP_PROFILES.banana.expectedLifeHours} h, mango ${CROP_PROFILES.mango.expectedLifeHours} h (demo values).` },
            { n: 4, t: "Patch adjustment", f: `up to +${ENGINE_SETTINGS.patch.cap * 100}%`, p: "Cabbage or beads at stage 1 add 10%, at stage 2 add 25%. A spread heat strip adds 10%." },
            { n: 5, t: "Life used", f: "time share + patch", p: "Under 50% can wait, 50–80% sell soon, 80–100% sell now, 100% or more: check crate." },
            { n: 6, t: "Hours left", f: "(1 − life used) × life ÷ heat", p: "Assumes the crate stays at today’s temperature. Never below zero." },
          ].map((r) => (
            <div key={r.n} className="card p-5">
              <span className="text-sm font-extrabold text-wood-700">Rule {r.n}</span>
              <h3 className="mt-1 text-lg font-extrabold">{r.t}</h3>
              <p className="mt-2 rounded-lg bg-leaf-900 px-3 py-2 font-mono text-sm text-paper">{r.f}</p>
              <p className="mt-3 text-[0.97rem] text-leaf-700">{r.p}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-3xl text-sm text-leaf-600">
          The doubling per 10 °C is a starting assumption. It is close to UC Davis figures for mature-green tomatoes, whose respiration rises
          from 6–9 to 14–21 mL CO₂/kg·h between 10 and 20 °C. All other values are placeholders until the team’s tests replace them.
        </p>
      </section>

      <section className="mt-16" aria-labelledby="compare">
        <h2 id="compare" className="text-3xl font-extrabold">How it compares</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-paper-3 bg-card">
          <table className="w-full min-w-[620px] text-left">
            <caption className="sr-only">FreshCrate compared with current ways of choosing a crate</caption>
            <thead className="bg-paper-2 text-sm">
              <tr>
                <th className="p-4 font-bold">What it does</th>
                <th className="p-4 font-bold">Look, touch, smell</th>
                <th className="p-4 font-bold">Single freshness label</th>
                <th className="p-4 font-bold text-leaf-950">FreshCrate</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((c) => (
                <tr key={c.row} className="border-t border-paper-3">
                  <td className="p-4 font-semibold text-leaf-900">{c.row}</td>
                  <td className="p-4"><Mark v={c.look} /></td>
                  <td className="p-4"><Mark v={c.single} /></td>
                  <td className="bg-leaf-100/40 p-4"><Mark v={c.fc} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3">
          <Placeholder>Team to add prices and crate suitability of named labels, after a prior-art search</Placeholder>
        </p>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <p className="eyebrow">Proposed addition</p>
          <h2 className="mt-1 text-2xl font-extrabold">The arrival ring</h2>
          <p className="mt-2 text-leaf-700">A small printed ring marked with one colour per weekday. It shows how long a crate has been in stock without a phone, and gives the app its start time when the QR code is not scanned.</p>
          <div className="mt-4 flex gap-1.5" aria-hidden>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
              <span key={d} className="grid h-10 flex-1 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: `hsl(${200 + i * 22} 35% 42%)` }}>
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <p className="eyebrow">Open questions</p>
          <h2 className="mt-1 text-2xl font-extrabold">Physical design still to settle</h2>
          <ul className="mt-3 space-y-2 text-leaf-700">
            <li><strong className="text-leaf-900">Visibility:</strong> the card hangs under the cover. A clear window, or the QR code outside, may be needed.</li>
            <li><strong className="text-leaf-900">Open crates:</strong> gas may escape. If so, time and heat still give a usable order.</li>
            <li><strong className="text-leaf-900">Hot days:</strong> every heat strip may spread at once.</li>
          </ul>
        </div>
      </section>

      <div className="mt-12 flex justify-center">
        <Link href="/mandi" className="btn btn-primary !px-6 text-lg">
          Try it on the crate board <ArrowRight size={20} />
        </Link>
      </div>
    </div>
  );
}
