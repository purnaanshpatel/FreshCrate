import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("demo storage", () => {
  it("saves to and reloads from browser storage", async () => {
    vi.stubGlobal("window", { localStorage: fakeStorage() });
    const { localDemoRepository } = await import("@/data/local-demo-repository");
    const first = localDemoRepository.load();
    expect(first.crates).toHaveLength(8);
    localDemoRepository.save({ ...first, crates: first.crates.slice(0, 3) });
    expect(localDemoRepository.load().crates).toHaveLength(3);
    expect(localDemoRepository.persistent()).toBe(true);
  });

  it("still works when browser storage is blocked (changes last until the page closes)", async () => {
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => {} };
    vi.stubGlobal("window", { localStorage: blocked });
    const { localDemoRepository } = await import("@/data/local-demo-repository");
    expect(localDemoRepository.persistent()).toBe(false);
    const first = localDemoRepository.load();
    localDemoRepository.save({ ...first, crates: first.crates.slice(0, 2) });
    expect(localDemoRepository.load().crates).toHaveLength(2);
  });

  it("starts a fresh demo if saved data is damaged", async () => {
    const s = fakeStorage();
    s.setItem("freshcrate.demo.v1", "{not json");
    vi.stubGlobal("window", { localStorage: s });
    const { localDemoRepository } = await import("@/data/local-demo-repository");
    expect(localDemoRepository.load().crates).toHaveLength(8);
  });
});
