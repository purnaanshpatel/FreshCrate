/**
 * Ranking service — sorts engine results. It never changes a status.
 *
 * Order: "Check crate" first, in its own strip; then highest life used;
 * then fewest hours left; then crate label, so the order is always stable.
 */
import { CROP_PROFILES, type CropProfile, type CropType } from "@/config/demo-settings";
import { FreshnessEngine, freshnessEngine } from "./freshness-engine";
import type { Crate, FreshnessResult, RankedBoard, RankedCrate } from "./types";

/** Crates that are finished are not ranked. */
const RANKABLE_STATES = new Set<Crate["state"]>(["Registered", "InStock", "NeedsCheck"]);

function compareResults(a: { crate: Crate; result: FreshnessResult }, b: { crate: Crate; result: FreshnessResult }) {
  if (b.result.lifeUsed !== a.result.lifeUsed) return b.result.lifeUsed - a.result.lifeUsed;
  const ah = a.result.hoursLeft ?? -1;
  const bh = b.result.hoursLeft ?? -1;
  if (ah !== bh) return ah - bh;
  return a.crate.label.localeCompare(b.crate.label);
}

export interface Explanation {
  first: string;
  second: string;
  sellFirst: string;
  text: string;
}

export class RankingService {
  constructor(
    private readonly engine: FreshnessEngine = freshnessEngine,
    private readonly profiles: Record<CropType, CropProfile> = CROP_PROFILES,
  ) {}

  rank(crates: Crate[], now: Date): RankedBoard {
    const evaluated = crates
      .filter((c) => RANKABLE_STATES.has(c.state))
      .map((crate) => ({ crate, result: this.engine.evaluate(crate, this.profiles[crate.crop], now) }));

    const check = evaluated.filter((e) => e.result.status === "check-crate").sort(compareResults);
    const rest = evaluated.filter((e) => e.result.status !== "check-crate").sort(compareResults);

    const withPos = (list: typeof evaluated): RankedCrate[] => list.map((e, i) => ({ ...e, position: i + 1 }));
    return { checkStrip: withPos(check), sellingOrder: withPos(rest) };
  }

  /** Flat order used by screen, assistant and voice, so all three agree. */
  order(crates: Crate[], now: Date): RankedCrate[] {
    const board = this.rank(crates, now);
    return [...board.checkStrip, ...board.sellingOrder];
  }

  /** Explains which of two crates to sell first, in plain words (the A-versus-B reveal). */
  compare(first: Crate, second: Crate, now: Date): Explanation {
    const [top, other] = this.order([first, second], now);
    const t = top.result;
    const o = other.result;
    const hours = (r: FreshnessResult) => (r.hoursLeft === null ? "check first" : `${Math.round(r.hoursLeft)} hours left`);
    return {
      first: first.label,
      second: second.label,
      sellFirst: top.crate.label,
      text:
        `Sell ${top.crate.label} first: it has used ${Math.round(t.lifeUsed * 100)}% of its life (${hours(t)}), ` +
        `against ${Math.round(o.lifeUsed * 100)}% for ${other.crate.label} (${hours(o)}). ` +
        `Reasons: ${t.reasons.map((r) => r.text).join("; ")}.`,
    };
  }
}

export const rankingService = new RankingService();
