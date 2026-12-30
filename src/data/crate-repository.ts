import type { Crate, Reading } from "@/domain/types";

/**
 * Where crates are kept. It loads, saves and resets crates. It never calculates
 * freshness: that is the engine's job, so moving from browser storage to
 * Supabase changes only which repository is used.
 *
 * Implementations:
 *  - LocalDemoRepository (next step): seeded demo crates in browser storage; judges' mode.
 *  - SupabaseRepository (pilot): shared database, one business per vendor, protected by RLS.
 */
export interface CrateRepository {
  list(): Promise<Crate[]>;
  save(crate: Crate): Promise<void>;
  addReading(crateId: string, reading: Reading): Promise<void>;
  remove(crateId: string): Promise<void>;
  resetDemo(): Promise<void>;
  /** Called when another phone in the same business changes a crate (pilot only). */
  subscribe?(onChange: () => void): () => void;
}

export type DataMode = "demo" | "pilot";

export function dataMode(): DataMode {
  return process.env.NEXT_PUBLIC_DATA_MODE === "pilot" ? "pilot" : "demo";
}
