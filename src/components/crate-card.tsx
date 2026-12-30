"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useIsPresent } from "motion/react";
import { ArrowRight, ChevronDown, Thermometer, Clock3, Scale } from "lucide-react";
import type { RankedCrate } from "@/domain/types";
import { CROP_WORDS, STATUS_WORDS, windowWords } from "@/lib/i18n";
import { useLang } from "@/lib/language";
import { clock, hoursAgo, pct } from "@/lib/format";
import { LifeRing, PatchMini, STATUS_STYLE, StatusIcon, stagesFromReadings } from "./crate-visuals";

/** Hours left as one big number and a unit, so every card lines up. */
function timeLeft(h: number | null): { value: string; unit: string } {
  if (h === null) return { value: "—", unit: "check first" };
  if (h <= 0) return { value: "0", unit: "hours left" };
  if (h >= 48) return { value: (h / 24).toFixed(1), unit: "days left" };
  return { value: h < 10 ? h.toFixed(1) : String(Math.round(h)), unit: "hours left" };
}

/**
 * One crate. Same structure for every crop and status:
 *   status + rank · big hours left
 *   life ring + crop and crate · arrival, temperature, weight
 *   patch picture · "Why?" toggle
 * Opening "Why?" grows only this card; its neighbours keep their height.
 */
export function CrateCard({ item, now, rank }: { item: RankedCrate; now: Date; rank: number }) {
  const { crate, result } = item;
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  // While a card animates out (e.g. moving to the check strip), hide the old copy
  // from screen readers and tests so each crate is only counted once.
  const present = useIsPresent();
  const s = STATUS_STYLE[result.status];
  const t = timeLeft(result.hoursLeft);
  const reasonsId = `why-${crate.id}`;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="card relative flex flex-col overflow-hidden"
      data-testid={present ? "crate-card" : undefined}
      data-crate={present ? crate.id : undefined}
      data-status={result.status}
      aria-hidden={present ? undefined : true}
      inert={!present}
    >
      {/* status band along the top */}
      <span aria-hidden className={`h-1.5 w-full ${result.status === "check-crate" ? "stripes" : s.solid}`} />

      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        {/* Row 1: status and hours left */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper-2 text-sm font-extrabold text-leaf-800" aria-label={`Position ${rank}`}>
              {rank}
            </span>
            <span className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 font-extrabold ${s.fg} ${s.bg}`} lang={lang}>
              <StatusIcon status={result.status} size={18} />
              <span className="truncate">{STATUS_WORDS[lang][result.status]}</span>
            </span>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[1.75rem] font-extrabold leading-none tabular-nums text-leaf-950">{t.value}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-leaf-600">{t.unit}</p>
          </div>
        </div>

        {/* Row 2: crop, crate and facts */}
        <div className="flex items-center gap-4">
          <div className="text-center">
            <LifeRing lifeUsed={result.lifeUsed} status={result.status} crop={crate.crop} size={64} />
            <p className="mt-1 text-xs font-bold tabular-nums text-leaf-600">{pct(result.lifeUsed)} used</p>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-xl font-extrabold text-leaf-950">
              <span lang={lang}>{CROP_WORDS[lang][crate.crop]}</span>
              <span className="font-semibold text-leaf-600"> · {crate.label}</span>
            </h3>
            <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm text-leaf-700">
              <li className="inline-flex items-center gap-1">
                <Clock3 size={14} aria-hidden /> {Math.round(hoursAgo(crate.arrivedAt, now))} h ago
              </li>
              <li className="inline-flex items-center gap-1">
                <Thermometer size={14} aria-hidden /> {result.currentCelsius} °C
              </li>
              <li className="inline-flex items-center gap-1">
                <Scale size={14} aria-hidden /> {crate.weightKg} kg
              </li>
            </ul>
          </div>
        </div>

        {/* Row 3: patch and reasons toggle */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-paper-3 pt-3">
          <PatchMini stages={stagesFromReadings(crate.readings)} size={104} title={`Patch of ${crate.label}`} />
          <button
            className="btn btn-ghost !min-h-11 !px-3 text-sm"
            aria-expanded={open}
            aria-controls={reasonsId}
            onClick={() => setOpen((o) => !o)}
          >
            Why?
            <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
        </div>
      </div>

      {open && (
        <div id={reasonsId} className="border-t border-paper-3 bg-paper/70 px-4 pb-4 pt-3 sm:px-5 animate-rise">
          <p className="font-bold text-leaf-950">
            {result.status === "check-crate" ? "Open and check before selling." : `${STATUS_WORDS.en[result.status]}. Sell ${windowWords(result.hoursLeft ?? 0)}.`}
          </p>
          <p className="text-sm text-leaf-600">
            {result.sellBy ? `Sell by ${clock(result.sellBy)} if it stays at ${result.currentCelsius} °C.` : "No sell-by time until the crate is checked."}
          </p>
          <ul className="mt-2 space-y-1">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex gap-2 text-[0.95rem] text-leaf-800">
                <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-wood-500" />
                <span>{r.text.charAt(0).toUpperCase() + r.text.slice(1)}</span>
              </li>
            ))}
          </ul>
          <Link href={`/mandi/${crate.id}`} className="btn btn-secondary mt-3 !min-h-11 text-sm">
            Open crate and read patch <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </motion.li>
  );
}
