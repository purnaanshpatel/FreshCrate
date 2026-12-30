import type { Metadata } from "next";
import { ExternalLink, UserRound } from "lucide-react";
import { Placeholder } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Team and references" };

const REFERENCES = [
  { t: "Conrad Challenge Student Guide 2026–27", u: "https://conrad.spacecenter.org/wp-content/uploads/2026/08/2026-2027-Conrad-Challenge-Student-Guide-Official.pdf", use: "Brief limits, video, website and scoring" },
  { t: "Conrad Challenge rules and regulations", u: "https://conrad.spacecenter.org/the-challenge/rules-and-regulations/", use: "Student work, AI citation and disclosure" },
  { t: "Conrad Challenge — Innovation Stage", u: "https://conrad.spacecenter.org/the-challenge/innovation-stage/", use: "Fee, dates and financial aid" },
  { t: "Conrad Challenge — 2026 awards", u: "https://conrad.spacecenter.org/2026-awards/", use: "Winning projects" },
  { t: "UC Davis Postharvest Center — Tomato", u: "https://postharvest.ucdavis.edu/node/8181", use: "Respiration rates and storage; basis for the heat factor" },
  { t: "Cocoa butter (Wikipedia)", u: "https://en.wikipedia.org/wiki/Cocoa_butter", use: "Melting range of about 34–38 °C" },
];

const AI = [
  { tool: "Claude (Anthropic)", use: "Drafting the build specification and checking it against the Conrad guide" },
  { tool: "Claude Code (Anthropic)", use: "Generating code for the website and its tests, reviewed by the team" },
];

export default function TeamPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <p className="eyebrow">Team and references</p>
      <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">The people behind FreshCrate</h1>

      <ul className="mt-8 grid gap-5 sm:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <li key={n} className="card p-6">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-paper-2 text-leaf-500">
              <UserRound size={36} />
            </div>
            <p className="mt-4 text-xl font-extrabold">Team member {n}</p>
            <p className="mt-2">
              <Placeholder>Name, role and photo, once agreed with guardians</Placeholder>
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-leaf-600">Coaches guided the project. All submitted work is the students’ own.</p>

      <section className="mt-16" aria-labelledby="refs">
        <h2 id="refs" className="text-3xl font-extrabold">References</h2>
        <p className="mt-1 text-leaf-700">Every outside number on this site comes from one of these.</p>
        <ol className="mt-6 divide-y divide-paper-3 overflow-hidden rounded-2xl border border-paper-3 bg-card">
          {REFERENCES.map((r, i) => (
            <li key={r.u} className="flex gap-4 p-5">
              <span className="text-lg font-extrabold tabular-nums text-wood-700">{i + 1}</span>
              <div>
                <a href={r.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-bold text-leaf-900 underline-offset-4 hover:underline">
                  {r.t} <ExternalLink size={15} />
                </a>
                <p className="text-sm text-leaf-600">{r.use}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3">
          <Placeholder>Team to add authors, dates and access dates</Placeholder>
        </p>
      </section>

      <section className="mt-16" aria-labelledby="ai">
        <h2 id="ai" className="text-3xl font-extrabold">AI tools used</h2>
        <p className="mt-1 text-leaf-700">Conrad rules ask teams to cite AI tools and what each was used for.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {AI.map((a) => (
            <div key={a.tool} className="card p-5">
              <p className="font-extrabold text-leaf-950">{a.tool}</p>
              <p className="mt-1 text-leaf-700">{a.use}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
