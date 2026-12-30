import { describe, expect, it } from "vitest";
import { seedDemoCrates } from "@/data/demo-crates";
import { checkDotStage, checkNewCrate } from "../input-checks";

const NOW = new Date("2027-01-07T10:00:00.000Z");
const ok = { crop: "mango" as const, arrivedAt: "2027-01-07T04:00:00.000Z", celsius: 30, weightKg: 20 };

describe("input checks (spec table)", () => {
  it("accepts a normal crate", () => {
    expect(checkNewCrate(ok, NOW)).toEqual({ ok: true, errors: [], warnings: [] });
  });
  it("rejects an arrival in the future or more than 30 days ago", () => {
    expect(checkNewCrate({ ...ok, arrivedAt: "2027-01-07T11:00:00.000Z" }, NOW).ok).toBe(false);
    expect(checkNewCrate({ ...ok, arrivedAt: "2026-12-07T09:00:00.000Z" }, NOW).ok).toBe(false);
    expect(checkNewCrate({ ...ok, arrivedAt: "2026-12-08T11:00:00.000Z" }, NOW).ok).toBe(true);
    expect(checkNewCrate({ ...ok, arrivedAt: "yesterday" }, NOW).ok).toBe(false);
  });
  it("keeps temperature between 0 and 50 °C", () => {
    expect(checkNewCrate({ ...ok, celsius: -1 }, NOW).ok).toBe(false);
    expect(checkNewCrate({ ...ok, celsius: 51 }, NOW).ok).toBe(false);
    expect(checkNewCrate({ ...ok, celsius: 0 }, NOW).ok).toBe(true);
    expect(checkNewCrate({ ...ok, celsius: 50 }, NOW).ok).toBe(true);
  });
  it("warns, but allows, tomatoes below 10 °C (chilling injury)", () => {
    const r = checkNewCrate({ ...ok, crop: "tomato", celsius: 8 }, NOW);
    expect(r.ok).toBe(true);
    expect(r.warnings[0]).toMatch(/tomatoes can suffer chilling injury/);
    expect(checkNewCrate({ ...ok, crop: "mango", celsius: 8 }, NOW).warnings).toEqual([]);
  });
  it("keeps weight above 0 and up to 100 kg", () => {
    expect(checkNewCrate({ ...ok, weightKg: 0 }, NOW).ok).toBe(false);
    expect(checkNewCrate({ ...ok, weightKg: 100 }, NOW).ok).toBe(true);
    expect(checkNewCrate({ ...ok, weightKg: 100.5 }, NOW).ok).toBe(false);
  });
  it("allows one active crate per QR code", () => {
    const crates = seedDemoCrates(NOW.getTime());
    crates[0].patch = { id: "p1", qrCode: "FC-001", attachedAt: NOW.toISOString(), batchNo: "B1" };
    expect(checkNewCrate({ ...ok, qrCode: "FC-001" }, NOW, crates).ok).toBe(false);
    crates[0].state = "Sold";
    expect(checkNewCrate({ ...ok, qrCode: "FC-001" }, NOW, crates).ok).toBe(true);
  });
  it("dot stages are 0, 1, 2 or Not sure; heat strip and control only 0 or 1", () => {
    expect(checkDotStage("cabbage", 2)).toBe(true);
    expect(checkDotStage("cabbage", 3)).toBe(false);
    expect(checkDotStage("permanganate", 1.5)).toBe(false);
    expect(checkDotStage("heatStrip", 2)).toBe(false);
    expect(checkDotStage("control", "unsure")).toBe(true);
  });
});
