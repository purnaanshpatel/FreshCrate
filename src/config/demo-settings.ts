/**
 * FreshCrate demo settings — the ONE place every demo value lives.
 *
 * Every number here is a PLACEHOLDER chosen for the demo, not a measurement.
 * Replace them with the team's jar-test and crate-test results, and update the
 * evidence label at the same time so the site never overstates what is known.
 */

export type CropType = "tomato" | "banana" | "mango";

export type EvidenceLabel =
  | "demo-placeholder" // chosen for the demo, not measured
  | "literature" // taken from a cited source
  | "team-tested"; // fitted to the team's own test data

export interface CropProfile {
  crop: CropType;
  /** Expected sellable life in hours when kept at referenceCelsius. */
  expectedLifeHours: number;
  referenceCelsius: number;
  /** Below this temperature the crop may suffer chilling injury (warning only). */
  chillWarnBelowCelsius: number | null;
  evidenceLabel: EvidenceLabel;
  /** Settings version, so stored results can say which values produced them. */
  version: number;
}

export const CROP_PROFILES: Record<CropType, CropProfile> = {
  tomato: {
    crop: "tomato",
    expectedLifeHours: 96,
    referenceCelsius: 20,
    chillWarnBelowCelsius: 10,
    evidenceLabel: "demo-placeholder",
    version: 1,
  },
  banana: {
    crop: "banana",
    expectedLifeHours: 72,
    referenceCelsius: 20,
    chillWarnBelowCelsius: null,
    evidenceLabel: "demo-placeholder",
    version: 1,
  },
  mango: {
    crop: "mango",
    expectedLifeHours: 120,
    referenceCelsius: 20,
    chillWarnBelowCelsius: null,
    evidenceLabel: "demo-placeholder",
    version: 1,
  },
};

export interface EngineSettings {
  /** Heat factor = heatBase ^ ((°C − referenceCelsius) / heatStepCelsius). */
  heatBase: number;
  heatStepCelsius: number;
  heatEvidenceLabel: EvidenceLabel;

  /** Status bands, as share of life used. */
  bands: { sellSoonAt: number; sellNowAt: number; checkAt: number };
  bandsEvidenceLabel: EvidenceLabel;

  /** Patch adjustments, added to time share. Patch can only add urgency. */
  patch: {
    cabbageByStage: [number, number, number];
    permanganateByStage: [number, number, number];
    heatStripSpread: number;
    cap: number;
  };
  patchEvidenceLabel: EvidenceLabel;
}

export const ENGINE_SETTINGS: EngineSettings = {
  // Doubling per 10 °C: a starting assumption, close to UC Davis respiration
  // figures for mature-green tomatoes (https://postharvest.ucdavis.edu/node/8181).
  heatBase: 2,
  heatStepCelsius: 10,
  heatEvidenceLabel: "literature",

  bands: { sellSoonAt: 0.5, sellNowAt: 0.8, checkAt: 1.0 },
  bandsEvidenceLabel: "demo-placeholder",

  patch: {
    cabbageByStage: [0, 0.1, 0.25],
    permanganateByStage: [0, 0.1, 0.25],
    heatStripSpread: 0.1,
    cap: 0.4,
  },
  patchEvidenceLabel: "demo-placeholder",
};

/** Shown on every demo screen. */
export const DEMO_LABEL = "Demo data. Patch accuracy not yet tested.";

/** Input limits from the spec's "Input checks" table. */
export const INPUT_LIMITS = {
  minCelsius: 0,
  maxCelsius: 50,
  maxArrivalAgeDays: 30,
  minWeightKgExclusive: 0,
  maxWeightKg: 100,
};
