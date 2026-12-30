import type { Crate } from "./types";

/**
 * "What if" temperature: from `fromMs` onwards, every crate is kept at `celsius`.
 * Returns new crates; the stored crates are never changed. null = keep each
 * crate's recorded temperatures.
 */
export function withWhatIf(crates: Crate[], fromMs: number, celsius: number | null): Crate[] {
  if (celsius === null) return crates;
  const from = new Date(fromMs).toISOString();
  return crates.map((c) => ({
    ...c,
    temperaturePeriods: [
      ...c.temperaturePeriods.map((p) => (p.to === null || Date.parse(p.to) > fromMs ? { ...p, to: from } : p)),
      { from, to: null, celsius, source: "manual" as const },
    ],
  }));
}
