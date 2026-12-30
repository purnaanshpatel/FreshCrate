import type { CropType } from "@/config/demo-settings";
import type { Reading, Status } from "@/domain/types";
import { STATUS_WORDS, type Lang } from "@/lib/i18n";

/* ------------------------------------------------------------------ status */

export const STATUS_STYLE: Record<Status, { fg: string; bg: string; ring: string; solid: string }> = {
  "can-wait": { fg: "text-go", bg: "bg-go-bg", ring: "var(--color-go)", solid: "bg-go" },
  "sell-soon": { fg: "text-soon", bg: "bg-soon-bg", ring: "var(--color-soon-solid)", solid: "bg-soon-solid" },
  "sell-now": { fg: "text-now", bg: "bg-now-bg", ring: "var(--color-now)", solid: "bg-now" },
  "check-crate": { fg: "text-check", bg: "stripes", ring: "var(--color-check)", solid: "bg-check" },
};

/** Shape + icon per status: circle/clock, triangle/arrow, square/exclamation, eye. */
export function StatusIcon({ status, size = 22 }: { status: Status; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true, className: "shrink-0" } as const;
  switch (status) {
    case "can-wait":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="11" fill="currentColor" />
          <circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M12 8.5V12l2.4 1.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "sell-soon":
      return (
        <svg {...common}>
          <path d="M12 1.8 23 21.5H1z" fill="currentColor" strokeLinejoin="round" />
          <path d="M8 15.5h7m-2.6-2.8 2.8 2.8-2.8 2.8" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "sell-now":
      return (
        <svg {...common}>
          <rect x="1.5" y="1.5" width="21" height="21" rx="3" fill="currentColor" />
          <path d="M12 6.5v7.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="17.6" r="1.5" fill="#fff" />
        </svg>
      );
    case "check-crate":
      return (
        <svg {...common}>
          <path d="M1.5 12S5.5 4.8 12 4.8 22.5 12 22.5 12 18.5 19.2 12 19.2 1.5 12 1.5 12Z" fill="currentColor" />
          <circle cx="12" cy="12" r="3.6" fill="#fff" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" />
        </svg>
      );
  }
}

export function StatusBadge({ status, lang = "en", size = "md" }: { status: Status; lang?: Lang; size?: "sm" | "md" | "lg" }) {
  const s = STATUS_STYLE[status];
  const pad = size === "lg" ? "px-4 py-2 text-lg" : size === "sm" ? "px-2.5 py-1 text-sm" : "px-3 py-1.5 text-[0.95rem]";
  return (
    <span className={`inline-flex items-center gap-2 rounded-full font-bold ${s.fg} ${s.bg} ${pad}`}>
      <StatusIcon status={status} size={size === "lg" ? 24 : size === "sm" ? 16 : 20} />
      <span>{STATUS_WORDS[lang][status]}</span>
    </span>
  );
}

/* -------------------------------------------------------------------- crops */

export function CropIcon({ crop, size = 28 }: { crop: CropType; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 32 32", "aria-hidden": true } as const;
  if (crop === "tomato")
    return (
      <svg {...common}>
        <circle cx="16" cy="18" r="11" fill="#d9442f" />
        <ellipse cx="12" cy="14" rx="3" ry="2" fill="#fff" opacity=".25" />
        <path d="M16 8c-2-2-5-2-6.5-.8 2 .3 3.3 1 4 2-2 .2-3.6 1-4.3 2.2 2.4-.4 4.6-.2 6.8.6 2.2-.8 4.4-1 6.8-.6-.7-1.2-2.3-2-4.3-2.2.7-1 2-1.7 4-2C21 6 18 6 16 8Z" fill="#3d7253" />
      </svg>
    );
  if (crop === "banana")
    return (
      <svg {...common}>
        <path d="M6 9c1 9 7 16 18 15 2-.2 3-1.4 2.4-2.2-.5-.7-1.6-.5-2.6-.5C15 21 10 16 9 8.4 8.8 7 6 7.4 6 9Z" fill="#f0c43a" />
        <path d="M9 9.5c1.6 6.5 6 11 13.5 11.8" fill="none" stroke="#c9961c" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M6.4 8.6 6 6.4l2.2-.2.6 2.2" fill="#6b4a1f" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M8 19c0-7 5-12 11-12 4 0 6 3 6 7 0 8-6 12-11 12-3.5 0-6-3-6-7Z" fill="#f0a531" />
      <path d="M18 7c2.5-.2 5 1.6 6 4.4" fill="none" stroke="#e2662c" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      <path d="M19 7c.5-2 2-3.4 4-3.6-.4 2-1.8 3.4-4 3.6Z" fill="#3d7253" />
      <ellipse cx="12" cy="17" rx="2.5" ry="3.5" fill="#fff" opacity=".2" />
    </svg>
  );
}

/** Life used as a filling ring around the crop icon. */
export function LifeRing({ lifeUsed, status, crop, size = 64 }: { lifeUsed: number; status: Status; crop: CropType; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, Math.max(0, lifeUsed));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-paper-3)" strokeWidth="5" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={STATUS_STYLE[status].ring}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset .6s cubic-bezier(.2,.7,.2,1), stroke .4s" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <CropIcon crop={crop} size={size * 0.5} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- patch */

export const CABBAGE_COLORS = ["var(--color-cabbage-0)", "var(--color-cabbage-1)", "var(--color-cabbage-2)"];
export const BEADS_COLORS = ["var(--color-beads-0)", "var(--color-beads-1)", "var(--color-beads-2)"];

export interface PatchStages {
  cabbage: number | null;
  beads: number | null;
  heat: number | null;
  control: number | null;
}

/** The latest stages to draw, from the most recent reading. */
export function stagesFromReadings(readings: Reading[]): PatchStages {
  const latest = [...readings].sort((a, b) => Date.parse(a.takenAt) - Date.parse(b.takenAt)).at(-1);
  const get = (t: string) => {
    const d = latest?.dots.find((x) => x.type === t);
    return d && d.readable ? d.stage : d ? -1 : null;
  };
  return {
    cabbage: get("cabbage"),
    beads: get("permanganate"),
    heat: get("heatStrip"),
    control: latest?.controlChanged ? 1 : get("control"),
  };
}

function dotFill(colors: string[], stage: number | null) {
  if (stage === null) return colors[0];
  if (stage < 0) return "url(#fc-unsure)";
  return colors[stage];
}

/** Small picture of the five patch parts. */
export function PatchMini({ stages, size = 120, title }: { stages: PatchStages; size?: number; title?: string }) {
  const h = size * 0.42;
  return (
    <svg width={size} height={h} viewBox="0 0 120 50" role="img" aria-label={title ?? "Patch picture"}>
      <defs>
        <pattern id="fc-unsure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#e5e7eb" />
          <rect width="3" height="6" fill="#9ca3af" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="118" height="48" rx="9" fill="#fffdf9" stroke="var(--color-paper-3)" strokeWidth="1.5" />
      {/* white reference */}
      <circle cx="16" cy="25" r="8" fill="#fff" stroke="#d6d3cd" strokeWidth="1.2" />
      {/* cabbage disc */}
      <circle cx="38" cy="25" r="10" fill={dotFill(CABBAGE_COLORS, stages.cabbage)} style={{ transition: "fill .5s" }} />
      {/* permanganate beads */}
      <g style={{ transition: "fill .5s" }} fill={dotFill(BEADS_COLORS, stages.beads)}>
        <circle cx="58" cy="20" r="4.2" />
        <circle cx="66" cy="27" r="4.2" />
        <circle cx="57" cy="30" r="4.2" />
        <circle cx="65" cy="18.5" r="3.4" />
      </g>
      {/* cocoa butter heat strip */}
      <rect
        x="77"
        y={stages.heat === 1 ? 17 : 19}
        width={stages.heat === 1 ? 20 : 14}
        height={stages.heat === 1 ? 16 : 12}
        rx={stages.heat === 1 ? 7 : 3}
        fill={stages.heat === -1 ? "url(#fc-unsure)" : stages.heat === 1 ? "var(--color-cocoa-1)" : "var(--color-cocoa-0)"}
        stroke="#cdb98a"
        strokeWidth="1"
        style={{ transition: "all .5s" }}
      />
      {/* sealed control */}
      <circle cx="107" cy="25" r="7" fill={dotFill(["var(--color-control-0)", "var(--color-control-1)"], stages.control)} stroke="#a8afba" strokeWidth="1" strokeDasharray="2 1.6" />
    </svg>
  );
}
