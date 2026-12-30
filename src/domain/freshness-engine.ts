/**
 * Freshness engine — a pure calculation.
 *
 * It turns a crate, its readings and a crop profile into a result with reasons.
 * It never reads the clock (the time is passed in), never touches storage and
 * never calls the network, so the board, the assistant and the voice all get
 * the same answer from the same inputs.
 *
 * Rules (from the build spec):
 *  1. Heat factor   = 2 ^ ((°C − 20) / 10)
 *  2. Effective age = Σ hours in each temperature period × that period's heat factor
 *  3. Time share    = effective age ÷ expected life at 20 °C
 *  4. Patch adj.    = cabbage 1 → +0.10, 2 → +0.25; permanganate the same;
 *                     heat strip spread → +0.10; total capped at 0.40
 *  5. Life used     = time share + patch adjustment → picks the status
 *  6. Hours left    = (1 − life used) × expected life ÷ current heat factor, ≥ 0
 */
import { ENGINE_SETTINGS, type CropProfile, type EngineSettings } from "@/config/demo-settings";
import type {
  Crate,
  DotReading,
  DotType,
  FreshnessResult,
  Reading,
  Reason,
  Status,
  TemperaturePeriod,
} from "./types";

const HOUR_MS = 3_600_000;

const CABBAGE_WORDS = ["blue-green", "in between", "purple"] as const;
const PERMANGANATE_WORDS = ["purple", "mixed", "brown"] as const;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function hoursBetween(fromMs: number, toMs: number): number {
  return Math.max(0, toMs - fromMs) / HOUR_MS;
}

export function heatFactor(
  celsius: number,
  referenceCelsius = 20,
  settings: EngineSettings = ENGINE_SETTINGS,
): number {
  return Math.pow(settings.heatBase, (celsius - referenceCelsius) / settings.heatStepCelsius);
}

interface AgeResult {
  hoursInCrate: number;
  effectiveAgeHours: number;
  currentCelsius: number;
  /** True when part of the time had no recorded temperature and one was assumed. */
  assumed: boolean;
  /** Hours spent at each temperature, for the reasons. */
  segments: { celsius: number; hours: number }[];
}

/**
 * Adds up each temperature period separately.
 * Periods are sorted by start; each one lasts until the next one starts (a later
 * period overrides an overlapping earlier one). Time before the first period or
 * after a period's end with nothing following uses the nearest known temperature,
 * and is flagged as assumed. With no periods at all, the reference temperature is used.
 */
export function effectiveAge(
  crate: Pick<Crate, "arrivedAt" | "temperaturePeriods">,
  profile: CropProfile,
  nowMs: number,
  settings: EngineSettings = ENGINE_SETTINGS,
): AgeResult {
  const arrivedMs = Date.parse(crate.arrivedAt);
  const hoursInCrate = hoursBetween(arrivedMs, nowMs);

  const periods = crate.temperaturePeriods
    .filter((p) => Date.parse(p.from) <= nowMs)
    .slice()
    .sort((a, b) => Date.parse(a.from) - Date.parse(b.from));

  if (periods.length === 0) {
    const f = heatFactor(profile.referenceCelsius, profile.referenceCelsius, settings);
    return {
      hoursInCrate,
      effectiveAgeHours: hoursInCrate * f,
      currentCelsius: profile.referenceCelsius,
      assumed: hoursInCrate > 0,
      segments: [{ celsius: profile.referenceCelsius, hours: hoursInCrate }],
    };
  }

  let assumed = Date.parse(periods[0].from) > arrivedMs;
  let effective = 0;
  const byCelsius = new Map<number, number>();

  periods.forEach((p: TemperaturePeriod, i) => {
    const start = i === 0 ? arrivedMs : Math.max(arrivedMs, Date.parse(p.from));
    const nextStart = i + 1 < periods.length ? Date.parse(periods[i + 1].from) : nowMs;
    const recordedEnd = p.to === null ? Infinity : Date.parse(p.to);
    if (recordedEnd < nextStart) assumed = true;
    const end = Math.min(nextStart, nowMs);
    const hours = hoursBetween(start, end);
    if (hours <= 0) return;
    effective += hours * heatFactor(p.celsius, profile.referenceCelsius, settings);
    byCelsius.set(p.celsius, (byCelsius.get(p.celsius) ?? 0) + hours);
  });

  return {
    hoursInCrate,
    effectiveAgeHours: effective,
    currentCelsius: periods[periods.length - 1].celsius,
    assumed,
    segments: [...byCelsius.entries()].map(([celsius, hours]) => ({ celsius, hours })),
  };
}

/** Readings that count at `now`: up to now, starting from the latest one that supersedes earlier ones. */
function activeReadings(readings: Reading[], nowMs: number): Reading[] {
  const upToNow = readings
    .filter((r) => Date.parse(r.takenAt) <= nowMs)
    .slice()
    .sort((a, b) => Date.parse(a.takenAt) - Date.parse(b.takenAt));
  let startIdx = 0;
  upToNow.forEach((r, i) => {
    if (r.supersedesEarlier) startIdx = i;
  });
  return upToNow.slice(startIdx);
}

/**
 * The highest readable stage seen for a dot since the last superseding reading.
 * The dots' colour changes do not reverse, so a later lighter reading does not
 * lower urgency; a person who opens and checks the crate records a superseding reading.
 */
function maxStage(readings: Reading[], type: DotType): number {
  let max = 0;
  for (const r of readings) {
    for (const d of r.dots) {
      if (d.type === type && d.readable) max = Math.max(max, d.stage);
    }
  }
  return max;
}

interface PatchResult {
  adjustment: number;
  uncappedAdjustment: number;
  controlChanged: boolean;
  unreadable: DotType[];
  cabbageStage: number;
  permanganateStage: number;
  heatStripSpread: boolean;
  hasReading: boolean;
}

export function patchAdjustment(
  readings: Reading[],
  nowMs: number,
  settings: EngineSettings = ENGINE_SETTINGS,
): PatchResult {
  const active = activeReadings(readings, nowMs);
  const latest = active[active.length - 1];
  const s = settings.patch;

  const clampStage = (n: number) => Math.min(2, Math.max(0, Math.round(n)));
  const cabbageStage = clampStage(maxStage(active, "cabbage"));
  const permanganateStage = clampStage(maxStage(active, "permanganate"));
  const heatStripSpread = maxStage(active, "heatStrip") >= 1;
  const controlChanged = active.some(
    (r) => r.controlChanged || r.dots.some((d: DotReading) => d.type === "control" && d.readable && d.stage >= 1),
  );
  // "Not sure" only matters on the latest reading: a clear later reading corrects it.
  const unreadable = latest ? latest.dots.filter((d) => !d.readable).map((d) => d.type) : [];

  const uncapped =
    s.cabbageByStage[cabbageStage] + s.permanganateByStage[permanganateStage] + (heatStripSpread ? s.heatStripSpread : 0);

  return {
    adjustment: Math.min(s.cap, uncapped),
    uncappedAdjustment: uncapped,
    controlChanged,
    unreadable,
    cabbageStage,
    permanganateStage,
    heatStripSpread,
    hasReading: active.length > 0,
  };
}

/**
 * Floating-point slack at band edges. 76.8 h ÷ 96 h is 0.7999999… in binary,
 * so without this a crate exactly on the 80 % line would show the less urgent
 * status. The slack only ever moves a crate towards MORE urgency.
 */
const BAND_EPSILON = 1e-9;

export function statusFor(lifeUsed: number, settings: EngineSettings = ENGINE_SETTINGS): Status {
  const b = settings.bands;
  const x = lifeUsed + BAND_EPSILON;
  if (x >= b.checkAt) return "check-crate";
  if (x >= b.sellNowAt) return "sell-now";
  if (x >= b.sellSoonAt) return "sell-soon";
  return "can-wait";
}

/** Higher number = more urgent. Used by ranking and by the monotonicity tests. */
export const STATUS_URGENCY: Record<Status, number> = {
  "can-wait": 0,
  "sell-soon": 1,
  "sell-now": 2,
  "check-crate": 3,
};

const DOT_NAMES: Record<DotType, string> = {
  cabbage: "cabbage disc",
  permanganate: "purple beads",
  heatStrip: "heat strip",
  control: "control disc",
};

export class FreshnessEngine {
  constructor(private readonly settings: EngineSettings = ENGINE_SETTINGS) {}

  evaluate(crate: Crate, profile: CropProfile, now: Date): FreshnessResult {
    const nowMs = now.getTime();
    const s = this.settings;
    const age = effectiveAge(crate, profile, nowMs, s);
    const f = heatFactor(age.currentCelsius, profile.referenceCelsius, s);
    const timeShare = age.effectiveAgeHours / profile.expectedLifeHours;
    const patch = patchAdjustment(crate.readings, nowMs, s);
    const lifeUsed = timeShare + patch.adjustment;

    const reasons: Reason[] = [];
    const h = round1(age.hoursInCrate);
    reasons.push({
      code: "hours-in-crate",
      params: { hours: h },
      text: `${h} hours in crate`,
    });
    for (const seg of age.segments) {
      const segF = heatFactor(seg.celsius, profile.referenceCelsius, s);
      const speed = round1(segF);
      reasons.push({
        code: "temperature",
        params: { celsius: seg.celsius, hours: round1(seg.hours), speed },
        text:
          age.segments.length > 1
            ? `${round1(seg.hours)} hours at ${seg.celsius} °C (ages ${speed}× as fast as at ${profile.referenceCelsius} °C)`
            : `at ${seg.celsius} °C (ages ${speed}× as fast as at ${profile.referenceCelsius} °C)`,
      });
    }
    if (age.assumed) {
      reasons.push({
        code: "temperature-assumed",
        params: {},
        text: "Part of the time had no temperature recorded, so the nearest known one was used",
      });
    }
    if (patch.cabbageStage > 0) {
      reasons.push({
        code: "dot-cabbage",
        params: { stage: patch.cabbageStage, add: s.patch.cabbageByStage[patch.cabbageStage] },
        text: `cabbage disc ${CABBAGE_WORDS[patch.cabbageStage]} (the crate's air holds more carbon dioxide, the gas fruit breathes out)`,
      });
    }
    if (patch.permanganateStage > 0) {
      reasons.push({
        code: "dot-permanganate",
        params: { stage: patch.permanganateStage, add: s.patch.permanganateByStage[patch.permanganateStage] },
        text: `purple beads ${PERMANGANATE_WORDS[patch.permanganateStage]} (ripening gas, or other vapours, are present)`,
      });
    }
    if (patch.heatStripSpread) {
      reasons.push({
        code: "dot-heat-strip",
        params: { add: s.patch.heatStripSpread },
        text: "heat strip spread (the crate got hotter than about 34 °C at some point)",
      });
    }
    if (patch.uncappedAdjustment > patch.adjustment) {
      reasons.push({
        code: "patch-capped",
        params: { cap: s.patch.cap },
        text: `patch colours add at most ${Math.round(s.patch.cap * 100)}% of life`,
      });
    }

    let status = statusFor(lifeUsed, s);
    let hoursLeft: number | null = Math.max(0, ((1 - lifeUsed) * profile.expectedLifeHours) / f);

    if (status === "check-crate") {
      reasons.push({
        code: "life-used-up",
        params: { percent: Math.round(lifeUsed * 100) },
        text: "the expected selling life is used up — open and check before selling",
      });
      hoursLeft = 0;
    }
    if (patch.unreadable.length > 0) {
      status = "check-crate";
      hoursLeft = null;
      const names = patch.unreadable.map((t) => DOT_NAMES[t]).join(", ");
      reasons.push({
        code: "dot-unreadable",
        params: { dots: names },
        text: `could not be sure of the ${names} — open and check before selling`,
      });
    }
    if (patch.controlChanged) {
      status = "check-crate";
      hoursLeft = null;
      reasons.push({
        code: "control-changed",
        params: {},
        text: "the sealed control disc changed, so the patch may be unreliable — open and check",
      });
    }

    const sellBy = hoursLeft === null ? null : new Date(nowMs + hoursLeft * 3_600_000).toISOString();

    return {
      crateId: crate.id,
      status,
      lifeUsed,
      timeShare,
      patchAdjustment: patch.adjustment,
      hoursLeft,
      sellBy,
      currentCelsius: age.currentCelsius,
      heatFactor: f,
      reasons,
    };
  }
}

export const freshnessEngine = new FreshnessEngine();
