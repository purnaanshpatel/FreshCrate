/**
 * The demo mandi: eight crates of tomato, banana and mango.
 * Crates A–F are the spec's worked cases, so the board matches the acceptance tests.
 * All values are demo data, not measurements.
 */
import type { Crate, DotReading, Reading } from "@/domain/types";

const HOUR = 3_600_000;

function iso(base: number, hoursAgo: number) {
  return new Date(base - hoursAgo * HOUR).toISOString();
}

function dots(cabbage: number, beads: number, heat: number, control = 0): DotReading[] {
  return [
    { type: "cabbage", stage: cabbage, confidence: 1, readable: true },
    { type: "permanganate", stage: beads, confidence: 1, readable: true },
    { type: "heatStrip", stage: heat, confidence: 1, readable: true },
    { type: "control", stage: control, confidence: 1, readable: true },
  ];
}

function reading(base: number, hoursAgo: number, d: DotReading[], key: string): Reading {
  return { id: `seed-${key}`, takenAt: iso(base, hoursAgo), method: "manual-match", controlChanged: false, dots: d };
}

function crate(
  base: number,
  id: string,
  crop: Crate["crop"],
  hours: number,
  celsius: number,
  weightKg: number,
  readings: Reading[] = [],
): Crate {
  return {
    id,
    label: `Crate ${id}`,
    crop,
    weightKg,
    arrivedAt: iso(base, hours),
    state: "InStock",
    temperaturePeriods: [{ from: iso(base, hours), to: null, celsius, source: "demo" }],
    readings,
  };
}

export function seedDemoCrates(base: number): Crate[] {
  return [
    crate(base, "A", "tomato", 36, 15, 20),
    crate(base, "B", "tomato", 20, 35, 20),
    crate(base, "C", "tomato", 30, 30, 20),
    crate(base, "D", "tomato", 30, 30, 18, [reading(base, 1, dots(2, 0, 0), "D")]),
    crate(base, "E", "mango", 24, 25, 20, [reading(base, 2, dots(0, 0, 1), "E")]),
    crate(base, "F", "banana", 40, 30, 15),
    crate(base, "G", "banana", 12, 28, 15, [reading(base, 1, dots(1, 0, 0), "G")]),
    crate(base, "H", "mango", 10, 32, 20),
  ];
}
