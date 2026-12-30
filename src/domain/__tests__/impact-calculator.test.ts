import { describe, expect, it } from "vitest";
import { calculateImpact, IMPACT_PRESETS } from "../impact-calculator";

describe("impact calculator (brief examples)", () => {
  it("20 kg mango at ₹60 breaks even at 0.17 kg (0.8%)", () => {
    const r = calculateImpact(IMPACT_PRESETS.mango);
    expect(r.crateValue).toBe(1200);
    expect(r.breakEvenKg).toBeCloseTo(0.17, 2);
    expect(r.breakEvenShare * 100).toBeCloseTo(0.8, 1);
  });
  it("20 kg tomato at ₹20 breaks even at 0.5 kg (2.5%)", () => {
    const r = calculateImpact(IMPACT_PRESETS.tomato);
    expect(r.breakEvenKg).toBeCloseTo(0.5, 6);
    expect(r.breakEvenShare).toBeCloseTo(0.025, 6);
  });
  it("net gain is value saved minus patch price", () => {
    const r = calculateImpact({ weightKg: 10, pricePerKg: 30, patchPrice: 10, shareSaved: 0.1 });
    expect(r.valueSaved).toBe(30);
    expect(r.netGain).toBe(20);
  });
});
