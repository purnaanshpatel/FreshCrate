import { describe, expect, it } from "vitest";
import { seedDemoCrates } from "@/data/demo-crates";
import { rankingService } from "@/domain/ranking-service";
import { readyAnswer, summarise } from "../assistant-knowledge";
import { spokenLine, windowWords } from "../i18n";

const BASE = Date.UTC(2027, 0, 7, 1, 0);
const HOUR = 3_600_000;

describe("screen, voice and assistant give the same order (acceptance test)", () => {
  for (const h of [0, 12, 24, 36]) {
    it(`at +${h} h`, () => {
      const order = rankingService.order(seedDemoCrates(BASE), new Date(BASE + h * HOUR));
      const screen = order.slice(0, 3).map((r) => r.crate.label);

      for (const lang of ["en", "hi", "mr"] as const) {
        const voice = order.slice(0, 3).map((r, i) => spokenLine(r.crate.label, r.result.status, r.result.hoursLeft, i + 1, lang));
        expect(voice.map((l) => l.match(/Crate [A-H]/)![0])).toEqual(screen);
      }

      const answer = readyAnswer("which-first", order).text;
      expect([...answer.matchAll(/Crate [A-H]/g)].map((m) => m[0])).toEqual(screen);
      expect(summarise(order).map((c) => c.label)).toEqual(order.map((r) => r.crate.label));
    });
  }

  it("the assistant explains the top crate with the engine's own reasons", () => {
    const order = rankingService.order(seedDemoCrates(BASE), new Date(BASE));
    const text = readyAnswer("why-top", order).text;
    for (const r of order[0].result.reasons) expect(text).toContain(r.text);
  });

  it("the assistant never claims accuracy or safety", () => {
    const order = rankingService.order(seedDemoCrates(BASE), new Date(BASE));
    const text = readyAnswer("really-work", order).text;
    expect(text).toMatch(/Not proven/);
    expect(text).not.toMatch(/\d+(\.\d+)?\s*%\s*accura/i);
  });
});

describe("spoken time windows", () => {
  it("uses hours under two days and days from 48 hours", () => {
    expect(windowWords(6)).toBe("within 6 hours");
    expect(windowWords(1)).toBe("within 1 hour");
    expect(windowWords(47.4)).toBe("within 47 hours");
    expect(windowWords(52.4)).toBe("within 2 days");
    expect(windowWords(14, "hi")).toBe("14 घंटे के अंदर");
    expect(windowWords(14, "mr")).toBe("14 तासांच्या आत");
  });
  it("a check-crate line never gives a time", () => {
    expect(spokenLine("Crate F", "check-crate", 0, 1, "en")).toBe("Open and check Crate F before selling.");
  });
});
