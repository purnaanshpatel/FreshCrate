/**
 * Impact calculator — value and break-even for one crate.
 * Its outputs are scenarios worked out from the inputs, never results.
 */
export interface ImpactInput {
  weightKg: number;
  pricePerKg: number;
  patchPrice: number;
  /** Expected share of the crate saved, 0–1. A scenario, not a measured result. */
  shareSaved: number;
}

export interface ImpactResult {
  crateValue: number;
  valueSaved: number;
  netGain: number;
  breakEvenKg: number;
  breakEvenShare: number;
}

export function calculateImpact(i: ImpactInput): ImpactResult {
  const crateValue = i.weightKg * i.pricePerKg;
  const valueSaved = crateValue * i.shareSaved;
  const breakEvenKg = i.pricePerKg > 0 ? i.patchPrice / i.pricePerKg : Infinity;
  return {
    crateValue,
    valueSaved,
    netGain: valueSaved - i.patchPrice,
    breakEvenKg,
    breakEvenShare: i.weightKg > 0 ? breakEvenKg / i.weightKg : Infinity,
  };
}

/** The two examples from the brief. */
export const IMPACT_PRESETS = {
  mango: { label: "Mango", weightKg: 20, pricePerKg: 60, patchPrice: 10, shareSaved: 0.05 },
  tomato: { label: "Tomato", weightKg: 20, pricePerKg: 20, patchPrice: 10, shareSaved: 0.05 },
} as const;
