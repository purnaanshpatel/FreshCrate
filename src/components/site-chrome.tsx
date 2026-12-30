"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Languages, Menu, X } from "lucide-react";
import { DEMO_LABEL } from "@/config/demo-settings";
import { LANGS, type Lang } from "@/lib/i18n";
import { useLang } from "@/lib/language";

const NAV = [
  { href: "/mandi", label: "Try the mandi" },
  { href: "/science", label: "Science" },
  { href: "/impact", label: "Impact" },
  { href: "/evidence", label: "Evidence" },
  { href: "/team", label: "Team" },
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <rect x="1" y="5" width="32" height="24" rx="5" fill="var(--color-wood-500)" />
        <rect x="1" y="12" width="32" height="2" fill="var(--color-wood-700)" opacity=".55" />
        <rect x="1" y="20" width="32" height="2" fill="var(--color-wood-700)" opacity=".55" />
        <circle cx="11" cy="17" r="5" fill="var(--color-cabbage-0)" stroke="#fffdf9" strokeWidth="2" />
        <circle cx="23" cy="17" r="5" fill="var(--color-paper)" stroke="#fffdf9" strokeWidth="2" />
      </svg>
      <span className="text-[1.35rem] font-extrabold tracking-tight text-leaf-950">
        Fresh<span className="text-wood-700">Crate</span>
      </span>
    </span>
  );
}

function DesktopNav({ path }: { path: string | null }) {
  return (
    <>
      {NAV.map((n) => {
        const active = path !== null && (path === n.href || path.startsWith(n.href + "/"));
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 text-[0.95rem] font-semibold transition-colors ${
              active ? "bg-leaf-100 text-leaf-900" : "text-leaf-700 hover:bg-paper-2 hover:text-leaf-900"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

function ActiveNav() {
  return <DesktopNav path={usePathname()} />;
}

/** The one language control in the app. Changes crate cards, crate detail and read-aloud. */
export function LanguageSwitch() {
  const { lang, setLang } = useLang();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Language for crate cards and read-aloud</span>
      <Languages size={18} aria-hidden className="pointer-events-none absolute left-3 text-wood-700" />
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="min-h-11 cursor-pointer appearance-none rounded-full bg-card py-2 pl-9 pr-8 text-[0.95rem] font-semibold text-leaf-900 shadow-[inset_0_0_0_1.5px_var(--color-paper-3)] hover:shadow-[inset_0_0_0_1.5px_var(--color-leaf-300)]"
      >
        {LANGS.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
      <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" className="pointer-events-none absolute right-3 text-leaf-600">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </label>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-paper-3/70 bg-paper/85 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 btn btn-primary">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="FreshCrate home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <Suspense fallback={<DesktopNav path={null} />}>
            <ActiveNav />
          </Suspense>
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <Link href="/mandi" className="btn btn-primary hidden lg:inline-flex">
            Open the demo
          </Link>
          <button
            className="btn btn-ghost md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-paper-3 bg-paper px-4 pb-4 pt-2 md:hidden animate-rise">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center rounded-xl px-3 text-lg font-semibold text-leaf-900 hover:bg-paper-2"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function DemoLabel({ className = "" }: { className?: string }) {
  return (
    <p className={`inline-flex items-center gap-2 rounded-full bg-wood-100 px-3 py-1 text-sm font-semibold text-wood-900 ${className}`}>
      <span aria-hidden className="h-2 w-2 rounded-full bg-wood-500" />
      {DEMO_LABEL}
    </p>
  );
}

export function Placeholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-wood-500 bg-wood-100/60 px-2 py-0.5 text-[0.9rem] font-semibold text-wood-900">
      <span aria-hidden>✎</span> {children}
    </span>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-paper-3 bg-paper-2">
      <div className="slats-soft">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-leaf-700">
              A colour-changing crate patch, turned into a selling order: sell now, sell soon or can wait.
            </p>
            <DemoLabel className="mt-5" />
          </div>
          <div>
            <h2 className="eyebrow">Explore</h2>
            <ul className="mt-3 space-y-1.5">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link className="font-semibold text-leaf-800 hover:text-leaf-950 hover:underline" href={n.href}>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="eyebrow">What we do not claim</h2>
            <p className="mt-3 text-[0.95rem] text-leaf-700">
              No measured accuracy, no food-safety promise and no proven waste reduction yet. Always open and inspect produce before
              selling.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
