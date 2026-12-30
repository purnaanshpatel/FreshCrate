/**
 * Input checks from the spec's "Input checks" table.
 * Used before a crate or reading is saved, in the browser and (pilot) the database.
 */
import { CROP_PROFILES, INPUT_LIMITS, type CropType } from "@/config/demo-settings";
import type { Crate } from "./types";

const HOUR = 3_600_000;
const PLURAL: Record<CropType, string> = { tomato: "tomatoes", banana: "bananas", mango: "mangoes" };

export interface CheckResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export interface NewCrateInput {
  crop: CropType;
  arrivedAt: string;
  celsius: number;
  weightKg: number;
  qrCode?: string;
}

export function checkNewCrate(input: NewCrateInput, now: Date, existing: Crate[] = []): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const arrived = Date.parse(input.arrivedAt);

  if (Number.isNaN(arrived)) errors.push("Arrival time is not a valid date.");
  else {
    if (arrived > now.getTime()) errors.push("Arrival time cannot be in the future.");
    if (now.getTime() - arrived > INPUT_LIMITS.maxArrivalAgeDays * 24 * HOUR) errors.push("Arrival time must be within the last 30 days.");
  }

  if (!Number.isFinite(input.celsius) || input.celsius < INPUT_LIMITS.minCelsius || input.celsius > INPUT_LIMITS.maxCelsius) {
    errors.push("Temperature must be between 0 and 50 °C.");
  } else {
    const chill = CROP_PROFILES[input.crop].chillWarnBelowCelsius;
    if (chill !== null && input.celsius < chill) warnings.push(`Below ${chill} °C, ${PLURAL[input.crop]} can suffer chilling injury.`);
  }

  if (!Number.isFinite(input.weightKg) || input.weightKg <= INPUT_LIMITS.minWeightKgExclusive || input.weightKg > INPUT_LIMITS.maxWeightKg) {
    errors.push("Weight must be more than 0 and up to 100 kg.");
  }

  if (input.qrCode) {
    const active = existing.find(
      (c) => c.patch?.qrCode === input.qrCode && (c.state === "Registered" || c.state === "InStock" || c.state === "NeedsCheck"),
    );
    if (active) errors.push(`QR code is already on ${active.label}. One active crate per code.`);
  }

  return { ok: errors.length === 0, errors, warnings };
}

/** A dot stage is 0, 1 or 2, or "Not sure". The heat strip and control disc use 0 or 1. */
export function checkDotStage(type: "cabbage" | "permanganate" | "heatStrip" | "control", stage: number | "unsure"): boolean {
  if (stage === "unsure") return true;
  if (!Number.isInteger(stage)) return false;
  const max = type === "heatStrip" || type === "control" ? 1 : 2;
  return stage >= 0 && stage <= max;
}
