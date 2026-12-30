"use client";

/**
 * One shared state for the demo: crates, the demo clock and the "what if"
 * temperature. Every screen ranks through the same RankingService, so the
 * board, the assistant and the voice always give the same order.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CropType } from "@/config/demo-settings";
import { localDemoRepository, type DemoSnapshot } from "@/data/local-demo-repository";
import { rankingService } from "@/domain/ranking-service";
import { withWhatIf } from "@/domain/what-if";
import type { Crate, RankedBoard, RankedCrate, Reading } from "@/domain/types";

const HOUR = 3_600_000;

interface MandiState {
  ready: boolean;
  persistent: boolean;
  seededAt: number;
  /** Hours the time slider has moved forward. */
  offsetHours: number;
  /** null = keep each crate's recorded temperature. */
  whatIfCelsius: number | null;
  crates: Crate[];
  now: Date;
  board: RankedBoard;
  order: RankedCrate[];
  setOffsetHours(h: number): void;
  setWhatIfCelsius(c: number | null): void;
  addReading(crateId: string, reading: Omit<Reading, "id" | "takenAt">): void;
  setState(crateId: string, state: Crate["state"]): void;
  removeCrate(crateId: string): void;
  clearAll(): void;
  resetDemo(): void;
  find(crateId: string): RankedCrate | undefined;
}

const MandiContext = createContext<MandiState | null>(null);

export function MandiProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<DemoSnapshot | null>(null);
  const [persistent, setPersistent] = useState(true);
  const [offsetHours, setOffsetHours] = useState(0);
  const [whatIfCelsius, setWhatIfCelsius] = useState<number | null>(null);

  useEffect(() => {
    // Browser storage can only be read after mount; this is the intended sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSnapshot(localDemoRepository.load());
    setPersistent(localDemoRepository.persistent());
  }, []);

  const update = useCallback((fn: (s: DemoSnapshot) => DemoSnapshot) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      localDemoRepository.save(next);
      return next;
    });
  }, []);

  const seededAt = snapshot?.seededAt ?? 0;
  const crates = useMemo(() => snapshot?.crates ?? [], [snapshot]);
  const now = useMemo(() => new Date(seededAt + offsetHours * HOUR), [seededAt, offsetHours]);

  const board = useMemo(
    () => rankingService.rank(withWhatIf(crates, seededAt, whatIfCelsius), now),
    [crates, seededAt, whatIfCelsius, now],
  );
  const order = useMemo(() => [...board.checkStrip, ...board.sellingOrder], [board]);

  const value: MandiState = {
    ready: snapshot !== null,
    persistent,
    seededAt,
    offsetHours,
    whatIfCelsius,
    crates,
    now,
    board,
    order,
    setOffsetHours,
    setWhatIfCelsius,
    addReading(crateId, reading) {
      const takenAt = now.toISOString();
      update((s) => ({
        ...s,
        crates: s.crates.map((c) =>
          c.id === crateId
            ? { ...c, readings: [...c.readings, { ...reading, id: crypto.randomUUID(), takenAt }] }
            : c,
        ),
      }));
    },
    setState(crateId, state) {
      update((s) => ({ ...s, crates: s.crates.map((c) => (c.id === crateId ? { ...c, state } : c)) }));
    },
    removeCrate(crateId) {
      update((s) => ({ ...s, crates: s.crates.filter((c) => c.id !== crateId) }));
    },
    clearAll() {
      update((s) => ({ ...s, crates: [] }));
    },
    resetDemo() {
      setSnapshot(localDemoRepository.reset());
      setOffsetHours(0);
      setWhatIfCelsius(null);
    },
    find(crateId) {
      return order.find((r) => r.crate.id === crateId);
    },
  };

  return <MandiContext.Provider value={value}>{children}</MandiContext.Provider>;
}

export function useMandi(): MandiState {
  const ctx = useContext(MandiContext);
  if (!ctx) throw new Error("useMandi must be used inside <MandiProvider>");
  return ctx;
}

export type CropFilter = CropType | "all";
