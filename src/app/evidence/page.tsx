import type { Metadata } from "next";
import { CheckCircle2, CircleDashed, XCircle, Camera } from "lucide-react";
import { DemoLabel, Placeholder } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Evidence" };

const JARS = [
  { jar: "1–2", setup: "Fruit at room temperature" },
  { jar: "3–4", setup: "Fruit in a warm spot" },
  { jar: "5", setup: "Empty jar with a card (control)" },
  { jar: "6", setup: "Fruit in the refrigerator" },
];

export default function EvidencePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Evidence</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">What we have tested, and what we have not</h1>
          <p className="mt-3 max-w-2xl text-lg text-leaf-700">
            A small test, reported honestly, is worth more than a big claim. Every jar is reported here, including failures.
          </p>
        </div>
        <DemoLabel />
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-3" aria-label="Status of claims">
        <Claim icon={CheckCircle2} tone="text-go" title="Shown" items={["The ranking rules work on the seven worked cases (automated tests)."]} />
        <Claim icon={CircleDashed} tone="text-soon" title="Being tested" items={["Whether the dots change colour in sealed jars.", "Whether vendors read the card without help."]} />
        <Claim icon={XCircle} tone="text-now" title="Not proven" items={["Accuracy in real crates.", "Food safety — always inspect produce.", "Reduction in waste."]} />
      </section>

      <section className="mt-16" aria-labelledby="jar">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="jar" className="text-3xl font-extrabold">Jar test log</h2>
            <p className="mt-1 text-leaf-700">Six jars, photographed twice a day in the same light, read by two people separately.</p>
          </div>
          <Placeholder>Starts 31 Dec 2026 — results pending</Placeholder>
        </div>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-paper-3 bg-card">
          <table className="w-full min-w-[720px] text-left">
            <caption className="sr-only">Jar test log</caption>
            <thead className="bg-paper-2 text-sm">
              <tr>
                <th className="p-4">Jar</th>
                <th className="p-4">Set-up</th>
                <th className="p-4">Cabbage disc by day</th>
                <th className="p-4">Beads by day</th>
                <th className="p-4">Unsellable at</th>
                <th className="p-4">Readers agree?</th>
              </tr>
            </thead>
            <tbody>
              {JARS.map((j) => (
                <tr key={j.jar} className="border-t border-paper-3">
                  <td className="p-4 font-extrabold">{j.jar}</td>
                  <td className="p-4 font-semibold text-leaf-900">{j.setup}</td>
                  <td className="p-4 text-leaf-500">—</td>
                  <td className="p-4 text-leaf-500">—</td>
                  <td className="p-4 text-leaf-500">—</td>
                  <td className="p-4 text-leaf-500">—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed border-paper-3 bg-paper-2 text-center text-sm font-semibold text-leaf-500">
              <span>
                <Camera className="mx-auto mb-1" size={22} />
                Day {i + 1} photo
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2" aria-label="Interviews and method">
        <div className="card p-6">
          <h2 className="text-2xl font-extrabold">Vendor interviews</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-leaf-700">
            <li>How do you decide which crate to sell first?</li>
            <li>How much produce did you discount or throw away last week?</li>
            <li>Which crop causes the most loss?</li>
            <li>Shown crates A and B: which would you sell first, and why?</li>
            <li>Was the card clear without any explanation?</li>
            <li>Would you pay ₹10 a crate? If not, what price, and who should pay?</li>
          </ol>
          <p className="mt-4">
            <Placeholder>Team to add findings, in vendors’ own words, with permission</Placeholder>
          </p>
        </div>
        <div className="card p-6">
          <h2 className="text-2xl font-extrabold">How the test is kept fair</h2>
          <ul className="mt-3 space-y-2 text-leaf-700">
            <li>Same weight and ripeness of fruit in each jar.</li>
            <li>The rule for “unsellable” is written down before the test starts.</li>
            <li>Two readers record dot stages without comparing notes.</li>
            <li>Gloves, eye protection and adult supervision when handling potassium permanganate. Test fruit is never eaten.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function Claim({ icon: Icon, tone, title, items }: { icon: typeof CheckCircle2; tone: string; title: string; items: string[] }) {
  return (
    <div className="card p-6">
      <div className={`flex items-center gap-2 text-lg font-extrabold ${tone}`}>
        <Icon size={24} /> {title}
      </div>
      <ul className="mt-3 space-y-2 text-leaf-800">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
