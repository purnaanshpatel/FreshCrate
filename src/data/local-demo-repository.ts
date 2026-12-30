/**
 * Demo storage in the visitor's own browser.
 * If browser storage is blocked, the demo still works and changes last until
 * the page closes (spec: "Browser storage blocked").
 */
import type { Crate } from "@/domain/types";
import { seedDemoCrates } from "./demo-crates";

const KEY = "freshcrate.demo.v1";

export interface DemoSnapshot {
  /** The demo clock's starting point. Time moves only with the slider. */
  seededAt: number;
  crates: Crate[];
}

let memory: DemoSnapshot | null = null;

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = "__fc_probe";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export const localDemoRepository = {
  persistent(): boolean {
    return storage() !== null;
  },
  load(): DemoSnapshot {
    const s = storage();
    if (s) {
      try {
        const raw = s.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as DemoSnapshot;
          if (typeof parsed.seededAt === "number" && Array.isArray(parsed.crates)) return parsed;
        }
      } catch {
        /* fall through to a fresh demo */
      }
    } else if (memory) {
      return memory;
    }
    return this.reset();
  },
  save(snapshot: DemoSnapshot) {
    memory = snapshot;
    const s = storage();
    if (s) {
      try {
        s.setItem(KEY, JSON.stringify(snapshot));
      } catch {
        /* quota or privacy mode: keep the in-memory copy */
      }
    }
  },
  reset(): DemoSnapshot {
    const seededAt = Date.now();
    const snapshot = { seededAt, crates: seedDemoCrates(seededAt) };
    this.save(snapshot);
    return snapshot;
  },
};
