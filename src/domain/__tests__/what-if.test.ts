import { describe, expect, it } from "vitest";
import { CROP_PROFILES } from "@/config/demo-settings";
import { seedDemoCrates } from "@/data/demo-crates";
import { FreshnessEngine, STATUS_URGENCY } from "../freshness-engine";
import { RankingService } from "../ranking-service";
import { withWhatIf } from "../what-if";

const BASE = Date.UTC(2027, 0, 7, 1, 0);
const HOUR = 3_600_000;
const engine = new FreshnessEngine();
const ranking = new RankingService(engine);

describe("what-if temperature", () => {
  it("never changes the stored crates", () => {
    const crates = seedDemoCrates(BASE);
    const copy = structuredClone(crates);
    withWhatIf(crates, BASE, 45);
    expect(crates).toEqual(copy);
  });

  it("null keeps the recorded temperatures exactly", () => {
    const crates = seedDemoCrates(BASE);
    expect(withWhatIf(crates, BASE, null)).toBe(crates);
  });

  it("at the starting moment it changes hours left, not life used", () => {
    const [a] = seedDemoCrates(BASE);
    const now = new Date(BASE);
    const before = engine.evaluate(a, CROP_PROFILES.tomato, now);
    const after = engine.evaluate(withWhatIf([a], BASE, 35)[0], CROP_PROFILES.tomato, now);
    expect(after.lifeUsed).toBeCloseTo(before.lifeUsed, 12);
    expect(after.hoursLeft!).toBeLessThan(before.hoursLeft!);
    expect(after.currentCelsius).toBe(35);
  });

  it("hotter what-if never makes any crate less urgent than cooler, at any time", () => {
    const crates = seedDemoCrates(BASE);
    for (let h = 0; h <= 48; h += 6) {
      const now = new Date(BASE + h * HOUR);
      const cool = ranking.order(withWhatIf(crates, BASE, 20), now);
      const hot = ranking.order(withWhatIf(crates, BASE, 40), now);
      for (const c of cool) {
        const hc = hot.find((x) => x.crate.id === c.crate.id)!;
        expect(STATUS_URGENCY[hc.result.status]).toBeGreaterThanOrEqual(STATUS_URGENCY[c.result.status]);
        expect(hc.result.lifeUsed).toBeGreaterThanOrEqual(c.result.lifeUsed);
      }
    }
  });
});

describe("demo mandi", () => {
  it("seeds eight crates of tomato, banana and mango", () => {
    const crates = seedDemoCrates(BASE);
    expect(crates).toHaveLength(8);
    expect(new Set(crates.map((c) => c.crop))).toEqual(new Set(["tomato", "banana", "mango"]));
  });

  it("is deterministic for the same start time (no random IDs)", () => {
    expect(seedDemoCrates(BASE)).toEqual(seedDemoCrates(BASE));
  });

  it("opens with the order the board and the e2e test expect", () => {
    const order = ranking.order(seedDemoCrates(BASE), new Date(BASE)).map((r) => r.crate.id);
    expect(order).toEqual(["F", "D", "C", "B", "G", "E", "A", "H"]);
  });
});
