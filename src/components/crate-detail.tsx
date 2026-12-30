"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, PackageCheck, ScanLine, Trash2 } from "lucide-react";
import { CROP_PROFILES } from "@/config/demo-settings";
import type { FreshnessResult } from "@/domain/types";
import { useMandi } from "@/lib/mandi-store";
import { CROP_WORDS, STATUS_WORDS, windowWords } from "@/lib/i18n";
import { useLang } from "@/lib/language";
import { clock, hoursAgo, hoursLabel, pct } from "@/lib/format";
import { LifeRing, PatchMini, STATUS_STYLE, StatusBadge, stagesFromReadings } from "./crate-visuals";
import { PatchReader } from "./patch-reader";
import { DemoLabel } from "./site-chrome";

export function CrateDetail({ id }: { id: string }) {
  const m = useMandi();
  const { lang } = useLang();
  const [reading, setReading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (!m.ready) return <div className="mx-auto h-96 max-w-4xl animate-pulse px-4 pt-10" aria-busy="true" />;

  const item = m.find(id);
  const stored = m.crates.find((c) => c.id === id);

  if (!stored) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold">This crate is not in the mandi</h1>
        <p className="mt-2 text-leaf-700">It may have been removed. Reset the demo to bring it back.</p>
        <Link className="btn btn-primary mt-6" href="/mandi">
          Back to the mandi
        </Link>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto text-go" size={48} />
        <h1 className="mt-3 text-3xl font-extrabold">
          {stored.label} is marked {stored.state === "Sold" ? "sold" : "discarded"}
        </h1>
        <div className="mt-6 flex justify-center gap-3">
          <button className="btn btn-secondary" onClick={() => m.setState(id, "InStock")}>
            Undo
          </button>
          <Link className="btn btn-primary" href="/mandi">
            Back to the mandi
          </Link>
        </div>
      </div>
    );
  }

  const { crate, result } = item;
  const position = m.order.findIndex((r) => r.crate.id === id) + 1;
  const profile = CROP_PROFILES[crate.crop];
  const s = STATUS_STYLE[result.status];

  function onSaved(before: FreshnessResult, after: FreshnessResult) {
    setReading(false);
    const moved = before.status !== after.status ? ` Status changed from ${STATUS_WORDS.en[before.status]} to ${STATUS_WORDS.en[after.status]}.` : "";
    setToast(`Reading saved.${moved}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => setToast(null), 5000);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/mandi" className="btn btn-ghost -ml-3">
          <ArrowLeft size={18} /> All crates
        </Link>
        <DemoLabel />
      </div>

      {toast && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-2xl bg-leaf-900 px-4 py-3 font-semibold text-paper animate-pop">
          <CheckCircle2 size={20} /> {toast}
        </div>
      )}

      {/* Hero */}
      <section className={`mt-4 overflow-hidden rounded-3xl ${result.status === "check-crate" ? "stripes" : s.bg}`}>
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr_auto] md:items-center">
          <LifeRing lifeUsed={result.lifeUsed} status={result.status} crop={crate.crop} size={128} />
          <div>
            <StatusBadge status={result.status} size="lg" lang={lang} />
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
              <span lang={lang}>{CROP_WORDS[lang][crate.crop]}</span> · {crate.label}
            </h1>
            <p className={`mt-2 text-xl font-bold ${s.fg}`}>
              {result.status === "check-crate" ? "Open and check before selling." : `Sell ${windowWords(result.hoursLeft ?? 0)}.`}
              {lang !== "en" && result.hoursLeft !== null && result.status !== "check-crate" && (
                <span lang={lang} className="block text-lg">
                  {windowWords(result.hoursLeft, lang)}
                </span>
              )}
            </p>
            <p className="mt-1 text-leaf-700">
              Number {position} of {m.order.length} in today’s order
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-1">
            <Stat label="Hours left" value={hoursLabel(result.hoursLeft)} />
            <Stat label="Life used" value={pct(result.lifeUsed)} />
          </dl>
        </div>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <section className="card p-6">
          <h2 className="text-xl font-extrabold">Why this advice</h2>
          <ul className="mt-3 space-y-2">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-wood-500" />
                <span className="text-leaf-800">{r.text.charAt(0).toUpperCase() + r.text.slice(1)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-2xl bg-paper-2 p-4 text-sm text-leaf-700">
            <p className="font-bold text-leaf-900">How it is worked out</p>
            <p className="mt-1">
              Time in the crate, sped up by heat (×2 for every 10 °C above 20 °C), compared with an expected life of{" "}
              {profile.expectedLifeHours} hours at 20 °C for {crate.crop}s. Patch colours can only add urgency. These values are
              placeholders for the demo.
            </p>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="font-extrabold">Patch</h2>
            <div className="mt-3 grid place-items-center rounded-xl bg-paper p-3">
              <PatchMini stages={stagesFromReadings(crate.readings)} size={240} title={`Latest patch reading for ${crate.label}`} />
            </div>
            <p className="mt-2 text-sm text-leaf-600">
              {crate.readings.length === 0 ? "Not read yet. Time and heat alone set the order." : `${crate.readings.length} reading(s) saved.`}
            </p>
            <button className="btn btn-primary mt-4 w-full" onClick={() => setReading((r) => !r)} aria-expanded={reading}>
              <ScanLine size={18} /> {reading ? "Close patch reader" : "Read this patch"}
            </button>
          </div>
          <div className="card p-5 text-[0.95rem]">
            <dl className="space-y-2">
              <Row k="Arrived" v={`${clock(crate.arrivedAt)} (${Math.round(hoursAgo(crate.arrivedAt, m.now))} h ago)`} />
              <Row k="Temperature now" v={`${result.currentCelsius} °C`} />
              <Row k="Weight" v={`${crate.weightKg} kg`} />
              {result.sellBy && <Row k="Sell by" v={clock(result.sellBy)} />}
            </dl>
            <div className="mt-4 flex gap-2">
              <button className="btn btn-secondary flex-1 !px-3" onClick={() => m.setState(id, "Sold")}>
                <PackageCheck size={18} /> Mark sold
              </button>
              <button className="btn btn-ghost !px-3" onClick={() => m.setState(id, "Discarded")} aria-label="Mark discarded">
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {reading && (
        <div className="mt-6 animate-rise">
          <PatchReader crate={stored} onSaved={onSaved} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card/80 px-4 py-3 text-center shadow-card">
      <dt className="text-sm font-semibold text-leaf-600">{label}</dt>
      <dd className="text-2xl font-extrabold tabular-nums text-leaf-950">{value}</dd>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-leaf-600">{k}</dt>
      <dd className="text-right font-semibold text-leaf-900">{v}</dd>
    </div>
  );
}
