import type { CropType } from "@/config/demo-settings";

export type { CropType, CropProfile } from "@/config/demo-settings";

/** Stored lifecycle state. Can wait / sell soon / sell now are NEVER stored. */
export type CrateState = "Registered" | "InStock" | "NeedsCheck" | "Sold" | "Discarded";

/** Calculated advice. Recomputed every time; never saved as a crate state. */
export type Status = "can-wait" | "sell-soon" | "sell-now" | "check-crate";

export type DotType = "cabbage" | "permanganate" | "heatStrip" | "control";

/** ISO-8601 timestamp string, so shapes serialise the same in browser storage and Supabase. */
export type IsoDateTime = string;

export interface Patch {
  id: string;
  qrCode: string;
  attachedAt: IsoDateTime;
  batchNo: string;
}

export interface TemperaturePeriod {
  from: IsoDateTime;
  /** null = still ongoing. */
  to: IsoDateTime | null;
  celsius: number;
  source: "manual" | "demo" | "sensor";
}

/**
 * One dot read on the patch.
 * cabbage / permanganate: stage 0, 1 or 2.
 * heatStrip: 0 = not spread, 1 = spread.
 * control: 0 = same, 1 = changed.
 * readable = false means the visitor chose "Not sure".
 */
export interface DotReading {
  type: DotType;
  stage: number;
  confidence: number;
  readable: boolean;
}

export interface Reading {
  id: string;
  takenAt: IsoDateTime;
  method: "manual-match" | "camera";
  controlChanged: boolean;
  dots: DotReading[];
  /**
   * Set when a person opened and checked the crate and corrected the reading.
   * Earlier readings are then ignored. Without it, dot stages never go down,
   * because the dots' colour changes do not reverse.
   */
  supersedesEarlier?: boolean;
}

export interface Crate {
  id: string;
  label: string;
  crop: CropType;
  weightKg: number;
  arrivedAt: IsoDateTime;
  state: CrateState;
  patch?: Patch;
  temperaturePeriods: TemperaturePeriod[];
  readings: Reading[];
}

/** A reason in plain words, with a code + params so it can be translated later. */
export interface Reason {
  code:
    | "hours-in-crate"
    | "temperature"
    | "temperature-assumed"
    | "dot-cabbage"
    | "dot-permanganate"
    | "dot-heat-strip"
    | "patch-capped"
    | "control-changed"
    | "dot-unreadable"
    | "life-used-up";
  params: Record<string, string | number>;
  text: string;
}

export interface FreshnessResult {
  crateId: string;
  status: Status;
  /** Time share + patch adjustment. Unrounded; 0.5 means 50 %. */
  lifeUsed: number;
  timeShare: number;
  patchAdjustment: number;
  /** null when not shown (control disc changed or a dot unreadable). */
  hoursLeft: number | null;
  sellBy: IsoDateTime | null;
  currentCelsius: number;
  heatFactor: number;
  reasons: Reason[];
}

export interface RankedCrate {
  crate: Crate;
  result: FreshnessResult;
  /** 1-based position within its strip. */
  position: number;
}

export interface RankedBoard {
  /** "Check crate" items, in their own strip, shown first. */
  checkStrip: RankedCrate[];
  /** Everything else, most urgent first. */
  sellingOrder: RankedCrate[];
}
