import { describe, expect, it } from "vitest";
import { CROP_PROFILES, type CropType } from "@/config/demo-settings";
import { FreshnessEngine, STATUS_URGENCY, heatFactor } from "../freshness-engine";
import { RankingService } from "../ranking-service";
import type { Crate, DotReading, Reading, Status } from "../types";

const engine = new FreshnessEngine();
const ranking = new RankingService(engine);
const NOW = new Date("2027-01-07T10:00:00.000Z");
const HOUR = 3_600_000;

function hoursAgo(h: number, from: Date = NOW): string {
  return new Date(from.getTime() - h * HOUR).toISOString();
}

function dot(type: DotReading["type"], stage: number, readable = true): DotReading {
  return { type, stage, confidence: readable ? 1 : 0, readable };
}

function reading(dots: DotReading[], opts: Partial<Reading> = {}): Reading {
  return {
    id: `r-${Math.random()}`,
    takenAt: NOW.toISOString(),
    method: "manual-match",
    controlChanged: false,
    dots,
    ...opts,
  };
}

function crate(id: string, crop: CropType, hours: number, celsius: number, readings: Reading[] = []): Crate {
  return {
    id,
    label: id,
    crop,
    weightKg: 20,
    arrivedAt: hoursAgo(hours),
    state: "InStock",
    temperaturePeriods: [{ from: hoursAgo(hours), to: null, celsius, source: "demo" }],
    readings,
  };
}

const evaluate = (c: Crate, now = NOW) => engine.evaluate(c, CROP_PROFILES[c.crop], now);

describe("heat factor", () => {
  it("doubles every 10 °C above 20 °C", () => {
    expect(heatFactor(20)).toBe(1);
    expect(heatFactor(30)).toBe(2);
    expect(heatFactor(10)).toBe(0.5);
  });
});

describe("worked cases from the spec (acceptance tests)", () => {
  const cases: {
    name: string;
    c: Crate;
    percent: number;
    status: Status;
    hoursLeft: number | null;
  }[] = [
    { name: "A. Tomato, older but cool", c: crate("A", "tomato", 36, 15), percent: 27, status: "can-wait", hoursLeft: 99.8 },
    { name: "B. Tomato, newer but hot", c: crate("B", "tomato", 20, 35), percent: 59, status: "sell-soon", hoursLeft: 13.9 },
    { name: "C. Tomato", c: crate("C", "tomato", 30, 30), percent: 63, status: "sell-soon", hoursLeft: 18.0 },
    {
      name: "D. Tomato, cabbage stage 2",
      c: crate("D", "tomato", 30, 30, [reading([dot("cabbage", 2), dot("permanganate", 0), dot("heatStrip", 0), dot("control", 0)])]),
      percent: 88,
      status: "sell-now",
      hoursLeft: 6.0,
    },
    {
      name: "E. Mango, heat strip spread",
      c: crate("E", "mango", 24, 25, [reading([dot("cabbage", 0), dot("permanganate", 0), dot("heatStrip", 1), dot("control", 0)])]),
      percent: 38,
      status: "can-wait",
      hoursLeft: 52.4,
    },
    { name: "F. Banana", c: crate("F", "banana", 40, 30), percent: 111, status: "check-crate", hoursLeft: 0 },
  ];

  for (const tc of cases) {
    it(tc.name, () => {
      const r = evaluate(tc.c);
      expect(Math.round(r.lifeUsed * 100)).toBe(tc.percent);
      expect(r.status).toBe(tc.status);
      if (tc.hoursLeft === null) expect(r.hoursLeft).toBeNull();
      else expect(Math.abs((r.hoursLeft ?? NaN) - tc.hoursLeft)).toBeLessThanOrEqual(0.1);
    });
  }

  it("G. Any crop with the control disc changed → Check crate, hours not shown", () => {
    for (const crop of ["tomato", "banana", "mango"] as const) {
      for (const [h, t] of [[1, 10], [10, 25], [50, 40]]) {
        const viaFlag = evaluate(crate("G", crop, h, t, [reading([], { controlChanged: true })]));
        const viaDot = evaluate(crate("G", crop, h, t, [reading([dot("control", 1)])]));
        for (const r of [viaFlag, viaDot]) {
          expect(r.status).toBe("check-crate");
          expect(r.hoursLeft).toBeNull();
          expect(r.sellBy).toBeNull();
          expect(r.reasons.some((x) => x.code === "control-changed")).toBe(true);
        }
      }
    }
  });
});

describe("worked cases, exact values (not just rounded percent)", () => {
  // Hand-calculated from the spec's rules, so a small formula slip cannot hide behind rounding.
  const exact: [string, Crate, number, number | null][] = [
    ["A", crate("A", "tomato", 36, 15), (36 * Math.SQRT1_2) / 96, ((1 - (36 * Math.SQRT1_2) / 96) * 96) / Math.SQRT1_2],
    ["B", crate("B", "tomato", 20, 35), (20 * 2 ** 1.5) / 96, ((1 - (20 * 2 ** 1.5) / 96) * 96) / 2 ** 1.5],
    ["C", crate("C", "tomato", 30, 30), 0.625, 18],
    ["D", crate("D", "tomato", 30, 30, [reading([dot("cabbage", 2)])]), 0.875, 6],
    ["E", crate("E", "mango", 24, 25, [reading([dot("heatStrip", 1)])]), (24 * Math.SQRT2) / 120 + 0.1, ((1 - ((24 * Math.SQRT2) / 120 + 0.1)) * 120) / Math.SQRT2],
    ["F", crate("F", "banana", 40, 30), 80 / 72, 0],
  ];
  for (const [id, c, life, hours] of exact) {
    it(`case ${id}`, () => {
      const r = evaluate(c);
      expect(r.lifeUsed).toBeCloseTo(life, 9);
      if (hours === null) expect(r.hoursLeft).toBeNull();
      else expect(r.hoursLeft).toBeCloseTo(hours, 9);
    });
  }

  it("sell-by time is now plus hours left", () => {
    const r = evaluate(crate("C", "tomato", 30, 30));
    expect(Date.parse(r.sellBy!) - NOW.getTime()).toBe(18 * HOUR);
  });

  it("readings taken after 'now' are ignored (the clock is passed in, never read)", () => {
    const future = reading([dot("cabbage", 2)], { takenAt: new Date(NOW.getTime() + HOUR).toISOString() });
    expect(evaluate(crate("Z", "tomato", 30, 30, [future])).patchAdjustment).toBe(0);
  });

  it("a crate that has not arrived yet has zero life used", () => {
    const c = { ...crate("N", "mango", 0, 30), arrivedAt: new Date(NOW.getTime() + 5 * HOUR).toISOString() };
    expect(evaluate(c).lifeUsed).toBe(0);
  });
});

describe("ranking", () => {
  it("breaks exact ties by crate label, so the order never flickers", () => {
    const twins = [crate("Y", "tomato", 30, 30), crate("X", "tomato", 30, 30)];
    expect(ranking.order(twins, NOW).map((x) => x.crate.id)).toEqual(["X", "Y"]);
    expect(ranking.order([...twins].reverse(), NOW).map((x) => x.crate.id)).toEqual(["X", "Y"]);
  });

  it("ranks crate B above crate A even though A arrived first (FIFO gets this wrong)", () => {
    const a = crate("A", "tomato", 36, 15);
    const b = crate("B", "tomato", 20, 35);
    expect(Date.parse(a.arrivedAt)).toBeLessThan(Date.parse(b.arrivedAt));
    const order = ranking.order([a, b], NOW).map((x) => x.crate.id);
    expect(order).toEqual(["B", "A"]);
    expect(ranking.compare(a, b, NOW).sellFirst).toBe("B");
  });

  it("puts Check crate in its own strip, first", () => {
    const board = ranking.rank(
      [crate("C", "tomato", 30, 30), crate("F", "banana", 40, 30), crate("A", "tomato", 36, 15)],
      NOW,
    );
    expect(board.checkStrip.map((x) => x.crate.id)).toEqual(["F"]);
    expect(board.sellingOrder.map((x) => x.crate.id)).toEqual(["C", "A"]);
  });

  it("does not rank sold or discarded crates", () => {
    const sold = { ...crate("S", "tomato", 50, 35), state: "Sold" as const };
    expect(ranking.order([sold, crate("A", "tomato", 36, 15)], NOW).map((x) => x.crate.id)).toEqual(["A"]);
  });

  it("re-ranks 100 crates within 100 ms", () => {
    const crops: CropType[] = ["tomato", "banana", "mango"];
    const many = Array.from({ length: 100 }, (_, i) =>
      crate(`K${i}`, crops[i % 3], (i * 7) % 90, 10 + ((i * 13) % 30), [
        reading([dot("cabbage", i % 3), dot("permanganate", (i + 1) % 3), dot("heatStrip", i % 2), dot("control", 0)]),
      ]),
    );
    ranking.order(many, NOW); // warm up
    const t0 = performance.now();
    ranking.order(many, NOW);
    expect(performance.now() - t0).toBeLessThan(100);
  });
});

describe("safety properties", () => {
  const crops: CropType[] = ["tomato", "banana", "mango"];
  const temps = [0, 10, 15, 20, 25, 30, 35, 40, 50];

  it("moving time forward never makes a crate less urgent", () => {
    for (const crop of crops) {
      for (const t of temps) {
        const c = crate("M", crop, 0, t);
        let prevUrgency = -1;
        let prevLife = -1;
        for (let step = 0; step <= 200; step += 2) {
          const r = evaluate(c, new Date(NOW.getTime() + step * HOUR));
          expect(STATUS_URGENCY[r.status]).toBeGreaterThanOrEqual(prevUrgency);
          expect(r.lifeUsed).toBeGreaterThanOrEqual(prevLife);
          prevUrgency = STATUS_URGENCY[r.status];
          prevLife = r.lifeUsed;
        }
      }
    }
  });

  it("a later, lighter reading does not lower urgency, unless it records a checked correction", () => {
    const early = reading([dot("cabbage", 2)], { takenAt: hoursAgo(5) });
    const later = reading([dot("cabbage", 0)], { takenAt: hoursAgo(1) });
    const r = evaluate(crate("R", "tomato", 30, 30, [early, later]));
    expect(r.patchAdjustment).toBeCloseTo(0.25);

    const corrected = reading([dot("cabbage", 0)], { takenAt: hoursAgo(1), supersedesEarlier: true });
    expect(evaluate(crate("R", "tomato", 30, 30, [early, corrected])).patchAdjustment).toBe(0);
  });

  it("a patch reading never makes a crate less urgent than time and heat alone", () => {
    for (const crop of crops) {
      for (const t of temps) {
        for (const h of [0, 6, 12, 24, 48, 72]) {
          const base = evaluate(crate("P", crop, h, t));
          for (let cab = 0; cab <= 2; cab++) {
            for (let per = 0; per <= 2; per++) {
              for (let heat = 0; heat <= 1; heat++) {
                const r = evaluate(
                  crate("P", crop, h, t, [reading([dot("cabbage", cab), dot("permanganate", per), dot("heatStrip", heat), dot("control", 0)])]),
                );
                expect(STATUS_URGENCY[r.status]).toBeGreaterThanOrEqual(STATUS_URGENCY[base.status]);
                expect(r.lifeUsed).toBeGreaterThanOrEqual(base.lifeUsed);
                if (r.hoursLeft !== null && base.hoursLeft !== null) {
                  expect(r.hoursLeft).toBeLessThanOrEqual(base.hoursLeft);
                }
              }
            }
          }
        }
      }
    }
  });

  it("caps the patch adjustment at 0.40", () => {
    const r = evaluate(crate("X", "tomato", 1, 20, [reading([dot("cabbage", 2), dot("permanganate", 2), dot("heatStrip", 1)])]));
    expect(r.patchAdjustment).toBeCloseTo(0.4);
    expect(r.reasons.some((x) => x.code === "patch-capped")).toBe(true);
  });

  it("a dot marked Not sure makes the crate Check crate", () => {
    const r = evaluate(crate("U", "mango", 2, 20, [reading([dot("cabbage", 0, false)])]));
    expect(r.status).toBe("check-crate");
    expect(r.hoursLeft).toBeNull();
  });

  it("uses unrounded life used at band edges (exactly 50% is Sell soon)", () => {
    // tomato 96 h at 20 °C: 48 h → exactly 0.5
    expect(evaluate(crate("E50", "tomato", 48, 20)).status).toBe("sell-soon");
    expect(evaluate(crate("E80", "tomato", 76.8, 20)).status).toBe("sell-now");
  });
});

describe("temperature periods", () => {
  it("adds up each period separately", () => {
    // 10 h at 20 °C (10 effective) then 10 h at 30 °C (20 effective) = 30 / 96
    const c: Crate = {
      ...crate("T", "tomato", 20, 20),
      temperaturePeriods: [
        { from: hoursAgo(20), to: hoursAgo(10), celsius: 20, source: "demo" },
        { from: hoursAgo(10), to: null, celsius: 30, source: "demo" },
      ],
    };
    const r = evaluate(c);
    expect(r.timeShare).toBeCloseTo(30 / 96, 6);
    expect(r.currentCelsius).toBe(30);
    expect(r.hoursLeft).toBeCloseTo(((1 - 30 / 96) * 96) / 2, 6);
  });

  it("flags time with no recorded temperature as assumed", () => {
    const c: Crate = {
      ...crate("T", "tomato", 20, 20),
      temperaturePeriods: [{ from: hoursAgo(10), to: null, celsius: 30, source: "demo" }],
    };
    const r = evaluate(c);
    expect(r.reasons.some((x) => x.code === "temperature-assumed")).toBe(true);
    expect(r.timeShare).toBeCloseTo((20 * 2) / 96, 6);
  });

  it("gives plain-word reasons like the spec's example", () => {
    const r = evaluate(crate("D", "tomato", 30, 30, [reading([dot("cabbage", 2)])]));
    const text = r.reasons.map((x) => x.text).join("; ");
    expect(text).toContain("30 hours in crate");
    expect(text).toContain("30 °C");
    expect(text).toContain("cabbage disc purple");
  });
});
