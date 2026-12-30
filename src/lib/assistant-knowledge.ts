/**
 * Approved facts and ready-made answers for the assistant.
 * Ready-made answers use the engine's own results, so they always match the board.
 * They are also the fallback when the assistant route is unavailable.
 */
import type { RankedCrate } from "@/domain/types";
import { hoursLabel, pct } from "./format";
import { STATUS_WORDS } from "./i18n";

export type QuestionId = "which-first" | "why-top" | "hotter" | "labels" | "really-work" | "pay";

export const SUGGESTED: { id: QuestionId; text: string }[] = [
  { id: "which-first", text: "Which crate should I sell first?" },
  { id: "why-top", text: "Why is the top crate so urgent?" },
  { id: "hotter", text: "What if it gets hotter?" },
  { id: "labels", text: "How is this different from existing labels?" },
  { id: "really-work", text: "Does it really work?" },
  { id: "pay", text: "Would it pay for itself?" },
];

export interface CrateSummary {
  label: string;
  crop: string;
  status: string;
  lifeUsedPercent: number;
  hoursLeft: number | null;
  reasons: string[];
}

export function summarise(order: RankedCrate[]): CrateSummary[] {
  return order.map((r) => ({
    label: r.crate.label,
    crop: r.crate.crop,
    status: STATUS_WORDS.en[r.result.status],
    lifeUsedPercent: Math.round(r.result.lifeUsed * 100),
    hoursLeft: r.result.hoursLeft === null ? null : Math.round(r.result.hoursLeft * 10) / 10,
    reasons: r.result.reasons.map((x) => x.text),
  }));
}

/** Facts the assistant may use. Nothing else counts as known. */
export const APPROVED_FACTS = `
- FreshCrate is a card on a produce crate plus a web app. It turns time in the crate, heat and patch colours into a selling order: Sell now, Sell soon, Can wait, or Check crate.
- Rules: heat factor = 2^((°C − 20)/10). Effective age = hours × heat factor, added per temperature period. Time share = effective age ÷ expected life at 20 °C. Patch adds: cabbage disc stage 1 +10%, stage 2 +25%; purple beads the same; spread heat strip +10%; total capped at 40%. Life used = time share + patch. Under 50% Can wait; 50–80% Sell soon; 80–100% Sell now; 100% or more, a changed control disc, or an unreadable dot: Check crate.
- Expected life at 20 °C (demo placeholders, not measurements): tomato 96 h, banana 72 h, mango 120 h.
- Card parts: red cabbage disc (senses carbon dioxide), purple potassium permanganate beads (ethylene and other vapours; supporting evidence only), cocoa butter heat strip (spreads above about 34–38 °C), white reference (corrects for light), sealed control disc (flags changes not caused by gas).
- Patch colours can only make a crate more urgent, never less.
- Compared with look-touch-smell and single-indicator labels, FreshCrate combines time, heat and gas on one card, ranks many crates, and flags a faulty patch with the control disc.
- Evidence: only the ranking rules are tested (automated tests on seven worked cases). A jar test starts 31 December 2026. Patch accuracy in real crates, food safety and waste reduction are NOT proven.
- Price: about ₹10 per crate. 20 kg of mango at ₹60/kg breaks even if 0.17 kg (0.8%) is saved; 20 kg of tomato at ₹20/kg breaks even at 0.5 kg (2.5%).
- The site is a demo with demo data. No accounts, no personal data.
`.trim();

export interface Answer {
  text: string;
  sources: string[];
  action?: { label: string; href?: string; doHotter?: boolean };
}

export function readyAnswer(id: QuestionId, order: RankedCrate[]): Answer {
  const top = order[0];
  switch (id) {
    case "which-first": {
      if (!top) return { text: "There are no crates in the mandi. Load the demo mandi to start.", sources: ["Crate board"], action: { label: "Open the mandi", href: "/mandi" } };
      const list = order
        .slice(0, 3)
        .map((r, i) => `${i + 1}. ${r.crate.label} (${r.crate.crop}) — ${STATUS_WORDS.en[r.result.status]}, ${hoursLabel(r.result.hoursLeft)} left`)
        .join("\n");
      return { text: `Here is the current order:\n${list}`, sources: ["Freshness engine"], action: { label: `Open ${top.crate.label}`, href: `/mandi/${top.crate.id}` } };
    }
    case "why-top": {
      if (!top) return { text: "There are no crates to explain yet.", sources: ["Crate board"] };
      const why = top.result.reasons.map((r) => r.text).join("; ");
      return {
        text: `${top.crate.label} is “${STATUS_WORDS.en[top.result.status]}” with ${pct(top.result.lifeUsed)} of its life used. Reasons: ${why}.`,
        sources: ["Freshness engine"],
        action: { label: "Show the patch", href: `/mandi/${top.crate.id}` },
      };
    }
    case "hotter":
      return {
        text: "I can turn the mandi up by 5 °C from now on. Every 10 °C roughly doubles the speed of ageing, so hours left will shrink and some crates may move up.",
        sources: ["Calculation rules"],
        action: { label: "Make it 5 °C hotter", doHotter: true },
      };
    case "labels":
      return {
        text: "Looking and smelling only checks the top layer. A single freshness label shows one signal. FreshCrate puts time, heat and two gas signals on one card, ranks many crates at once, and has a sealed control disc that warns when the patch itself may be faulty.",
        sources: ["Competition facts"],
        action: { label: "Open Science", href: "/science" },
      };
    case "really-work":
      return {
        text: "Not proven yet. The ranking rules pass automated tests, but patch accuracy in real crates is untested. A jar test starts on 31 December. FreshCrate never says produce is safe to eat — always open and inspect.",
        sources: ["Evidence page"],
        action: { label: "Open Evidence", href: "/evidence" },
      };
    case "pay":
      return {
        text: "At ₹10 a crate: 20 kg of mango at ₹60/kg pays back if just 0.17 kg (0.8%) is saved. 20 kg of tomato at ₹20/kg needs 0.5 kg (2.5%). These are scenarios, not results.",
        sources: ["Impact calculator"],
        action: { label: "Open the calculator", href: "/impact" },
      };
  }
}

/** Suggest one unexplored page at a time. */
export function nextSuggestion(path: string): { label: string; href: string } | null {
  if (path === "/") return { label: "Try the mandi", href: "/mandi" };
  if (path.startsWith("/mandi")) return { label: "How the card works", href: "/science" };
  if (path === "/science") return { label: "Would it pay?", href: "/impact" };
  if (path === "/impact") return { label: "What is tested", href: "/evidence" };
  return null;
}
