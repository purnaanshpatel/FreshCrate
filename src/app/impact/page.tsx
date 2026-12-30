import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Store, Truck, Users } from "lucide-react";
import { PaybackCalculator } from "@/components/payback-calculator";
import { DemoLabel, Placeholder } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Impact" };

export default function ImpactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Impact</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">A ₹10 card beside a ₹1,200 crate</h1>
          <p className="mt-3 max-w-2xl text-lg text-leaf-700">
            The question a vendor asks is simple: does it save more than it costs? Move the sliders and see where it breaks even.
          </p>
        </div>
        <DemoLabel />
      </div>

      <div className="mt-8">
        <PaybackCalculator />
      </div>

      <section className="mt-16" aria-labelledby="who">
        <h2 id="who" className="text-3xl font-extrabold">Who uses it, and who pays</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            { icon: Store, t: "Mandi traders", p: "Use the card and the free app to rank crates each morning. They pay per crate when the saving is clear." },
            { icon: Truck, t: "Aggregators", p: "Attach cards when crates leave the farm, and see which routes and sheds age produce fastest." },
            { icon: Users, t: "Small retailers", p: "Get the same ranked list for the few crates they buy each day." },
          ].map((c) => (
            <div key={c.t} className="card p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-wood-100 text-wood-900">
                <c.icon size={24} />
              </span>
              <h3 className="mt-4 text-xl font-extrabold">{c.t}</h3>
              <p className="mt-1.5 text-leaf-700">{c.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="market">
        <h2 id="market" className="text-3xl font-extrabold">Market, step by step</h2>
        <p className="mt-2 max-w-2xl text-leaf-700">From everyone who could use it, to the traders the team can reach, to a first-year target.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { k: "Total market", d: "Fruit and vegetable traders across India" },
            { k: "Reachable market", d: "Traders in Mumbai mandis the team can visit" },
            { k: "First-year target", d: "Traders in the first pilot and follow-on sales" },
          ].map((m, i) => (
            <div key={m.k} className="card relative overflow-hidden p-6">
              <div aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-leaf-100" style={{ transform: `scale(${1 - i * 0.25})` }} />
              <p className="relative text-sm font-bold text-wood-700">{m.k}</p>
              <p className="relative mt-2">
                <Placeholder>Team to add number and source</Placeholder>
              </p>
              <p className="relative mt-3 text-leaf-700">{m.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2" aria-label="Pilot and costs">
        <div className="card p-6">
          <p className="eyebrow">First pilot</p>
          <h2 className="mt-1 text-2xl font-extrabold">One mandi, a few traders, a few weeks</h2>
          <p className="mt-2 text-leaf-700">Compare FreshCrate’s order with what traders would have done, and record what really happened to each crate.</p>
          <p className="mt-3">
            <Placeholder>Team to name the partner type, length and what counts as success</Placeholder>
          </p>
        </div>
        <div className="card p-6">
          <p className="eyebrow">Honest finances</p>
          <h2 className="mt-1 text-2xl font-extrabold">The margin is thin</h2>
          <p className="mt-2 text-leaf-700">
            At ₹2.50 per patch, recovering a ₹1.5 lakh development budget takes 60,000 patches — two years at the planned 30,000 a year,
            before running costs.
          </p>
          <p className="mt-3 text-sm text-leaf-600">From the team’s Innovation Brief; to be updated with the three-year projection.</p>
        </div>
      </section>

      <div className="mt-12 flex justify-center">
        <Link href="/evidence" className="btn btn-primary !px-6 text-lg">
          See what is tested so far <ArrowRight size={20} />
        </Link>
      </div>
    </div>
  );
}
