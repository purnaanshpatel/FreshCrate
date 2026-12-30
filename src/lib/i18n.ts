/**
 * Words used on demo cards and in read-aloud, in English, Hindi and Marathi.
 * Hindi and Marathi are DRAFTS: a fluent speaker must check them before use.
 */
import type { CropType } from "@/config/demo-settings";
import type { Status } from "@/domain/types";

export type Lang = "en" | "hi" | "mr";

export const LANGS: { id: Lang; label: string; speech: string }[] = [
  { id: "en", label: "English", speech: "en-IN" },
  { id: "hi", label: "हिन्दी", speech: "hi-IN" },
  { id: "mr", label: "मराठी", speech: "mr-IN" },
];

export const STATUS_WORDS: Record<Lang, Record<Status, string>> = {
  en: { "can-wait": "Can wait", "sell-soon": "Sell soon", "sell-now": "Sell now", "check-crate": "Check crate" },
  hi: { "can-wait": "रुक सकते हैं", "sell-soon": "जल्दी बेचें", "sell-now": "अभी बेचें", "check-crate": "क्रेट जाँचें" },
  mr: { "can-wait": "थांबू शकता", "sell-soon": "लवकर विका", "sell-now": "आत्ता विका", "check-crate": "क्रेट तपासा" },
};

export const CROP_WORDS: Record<Lang, Record<CropType, string>> = {
  en: { tomato: "Tomato", banana: "Banana", mango: "Mango" },
  hi: { tomato: "टमाटर", banana: "केला", mango: "आम" },
  mr: { tomato: "टोमॅटो", banana: "केळी", mango: "आंबा" },
};

/** Plural crop names for empty states ("No bananas in this list"). */
export const CROP_PLURAL: Record<CropType, string> = { tomato: "tomatoes", banana: "bananas", mango: "mangoes" };

/** Human time window, e.g. "within 6 hours" or "within 2 days". */
export function windowWords(hours: number, lang: Lang = "en"): string {
  const h = Math.max(1, Math.round(hours));
  if (lang === "hi") return h >= 48 ? `${Math.floor(h / 24)} दिन के अंदर` : `${h} घंटे के अंदर`;
  if (lang === "mr") return h >= 48 ? `${Math.floor(h / 24)} दिवसांच्या आत` : `${h} तासांच्या आत`;
  return h >= 48 ? `within ${Math.floor(h / 24)} days` : `within ${h} hour${h === 1 ? "" : "s"}`;
}

/** One line of the spoken selling order. */
export function spokenLine(label: string, status: Status, hoursLeft: number | null, rank: number, lang: Lang): string {
  if (status === "check-crate" || hoursLeft === null) {
    if (lang === "hi") return `बेचने से पहले ${label} खोलकर जाँचें।`;
    if (lang === "mr") return `विकण्यापूर्वी ${label} उघडून तपासा.`;
    return `Open and check ${label} before selling.`;
  }
  const w = windowWords(hoursLeft, lang);
  if (lang === "hi") return `${rank === 1 ? "पहले" : "फिर"} ${label} बेचें, ${w}।`;
  if (lang === "mr") return `${rank === 1 ? "आधी" : "नंतर"} ${label} विका, ${w}.`;
  return `${rank === 1 ? "Sell" : "Then"} ${label}${rank === 1 ? " first" : ""}, ${w}.`;
}
