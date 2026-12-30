import Link from "next/link";
import { ArrowRight, Clock3, Flame, ScanLine, ListOrdered } from "lucide-react";
import { ABReveal, CrateArt } from "@/components/ab-reveal";
import { StatusBadge, StatusIcon, CropIcon } from "@/components/crate-visuals";
import { DemoLabel, Placeholder } from "@/components/site-chrome";
import type { Status } from "@/domain/types";

const SCENES = [
  { time: "5:30 am", title: "The truck arrives", text: "Ramesh unloads twenty crates at the mandi. Some came straight from the farm, some waited a day in a hot yard." },
  { time: "6:15 am", title: "Two crates, one choice", text: "Two tomato crates look the same. He can sell only one before the morning rush ends." },
  { time: "6:20 am", title: "Look, touch, smell", text: "Like every vendor, he checks the top layer. It tells him little about the fruit underneath, or the heat it went through." },
  { time: "6:25 am", title: "He reads the card", text: "Each crate carries a FreshCrate card. He matches the dots on his phone, and the app gives one clear order." },
  { time: "7:00 am", title: "Sold before it spoils", text: "He sells the crate that sat in the heat first. The cool crate waits until tomorrow." },
];

const STATUSES: { s: Status; share: string; words: string }[] = [
  { s: "can-wait", share: "Under 50% of life used", words: "Can wait. Sell within 2 days." },
  { s: "sell-soon", share: "50% to 80%", words: "Sell soon. Within the day." },
  { s: "sell-now", share: "80% to 100%", words: "Sell now. Within hours." },
  { s: "check-crate", share: "100%+, faulty or unclear patch", words: "Open and check before selling." },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_80%_0%,rgb(242_169_59/0.28),transparent_70%)]" />
        <div aria-hidden className="absolute inset-0 dots opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pt-20">
          <div className="animate-rise">
            <DemoLabel />
            <h1 className="mt-5 text-5xl font-extrabold sm:text-6xl lg:text-7xl">
              Which crate should you <span className="text-wood-700">sell first?</span>
            </h1>
            <p className="mt-5 max-w-xl text-xl text-leaf-700">
              FreshCrate reads a colour-changing patch, the time a crate has waited and the heat it went through, and turns them into
              one clear selling order.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/mandi" className="btn btn-primary !px-6 text-lg">
                Try the mandi <ArrowRight size={20} />
              </Link>
              <Link href="#guess" className="btn btn-secondary !px-6 text-lg">
                Play the 30-second guess
              </Link>
            </div>
          </div>

          {/* Hero visual: a stacked selling order */}
          <div className="relative mx-auto w-full max-w-md animate-rise [animation-delay:120ms]" aria-hidden>
            <div className="absolute -inset-6 -z-10 rounded-[2.5rem] slats opacity-70" />
            <div className="rounded-[2rem] bg-card p-5 shadow-lift">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-leaf-950">Selling order</p>
                <span className="text-sm font-semibold text-leaf-600">Today, 6:25 am</span>
              </div>
              <ul className="mt-4 space-y-3">
                {[
                  { s: "sell-now" as Status, crop: "tomato" as const, label: "Crate D", h: "6 h left" },
                  { s: "sell-soon" as Status, crop: "tomato" as const, label: "Crate B", h: "14 h left" },
                  { s: "can-wait" as Status, crop: "mango" as const, label: "Crate E", h: "2 days left" },
                ].map((r, i) => (
                  <li key={r.label} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-paper-2 text-sm font-extrabold">{i + 1}</span>
                    <CropIcon crop={r.crop} size={30} />
                    <div className="flex-1">
                      <p className="font-bold text-leaf-950">{r.label}</p>
                      <p className="text-sm text-leaf-600">{r.h}</p>
                    </div>
                    <StatusBadge status={r.s} size="sm" />
                  </li>
                ))}
              </ul>
            </div>
            <CrateArt className="absolute -bottom-10 -left-8 w-36 drop-shadow-xl" />
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="story">
        <p className="eyebrow">One vendor’s morning</p>
        <h2 id="story" className="mt-1 max-w-2xl text-4xl font-extrabold">
          Fresh produce is lost because nobody can see how a crate has aged.
        </h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">
          {SCENES.map((sc, i) => (
            <li key={sc.time} className="card relative p-5">
              <span className="text-sm font-extrabold tabular-nums text-wood-700">{sc.time}</span>
              <h3 className="mt-1 text-lg font-extrabold">{sc.title}</h3>
              <p className="mt-2 text-[0.97rem] text-leaf-700">{sc.text}</p>
              <span aria-hidden className="absolute right-4 top-4 text-4xl font-extrabold text-paper-3">
                {i + 1}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-leaf-600">An illustrative story, not a real person.</p>
      </section>

      {/* Guess */}
      <section id="guess" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-8 sm:px-6">
        <ABReveal />
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="how">
        <p className="eyebrow">How it works</p>
        <h2 id="how" className="mt-1 text-4xl font-extrabold">
          Several signals, one decision
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: Clock3, title: "Time in the crate", text: "When the crate arrived sets the starting estimate." },
            { icon: Flame, title: "Heat speeds it up", text: "Every 10 °C above 20 °C roughly doubles the speed of ageing." },
            { icon: ScanLine, title: "Patch colours add urgency", text: "Dots that react to gases and heat can only make a crate more urgent, never less." },
          ].map((s, i) => (
            <div key={s.title} className="card p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-leaf-100 text-leaf-800">
                  <s.icon size={24} />
                </span>
                <span className="text-sm font-bold text-wood-700">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold">{s.title}</h3>
              <p className="mt-1.5 text-leaf-700">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-4 rounded-3xl bg-leaf-900 p-6 text-paper">
          <ListOrdered size={32} className="shrink-0 text-wood-300" />
          <p className="text-lg">
            <strong className="text-paper">The result:</strong> one action and a sell-by time for every crate, ranked most urgent first.
          </p>
        </div>

        <h3 className="mt-14 text-2xl font-extrabold">Four statuses, never colour alone</h3>
        <p className="mt-1 text-leaf-700">Each status has its own shape, icon and words, so it works in bright sun and for colour-blind users.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATUSES.map((st) => (
            <li key={st.s} className="card p-5">
              <StatusIcon status={st.s} size={36} />
              <div className="mt-3">
                <StatusBadge status={st.s} size="sm" />
              </div>
              <p className="mt-3 font-bold text-leaf-950">{st.words}</p>
              <p className="text-sm text-leaf-600">{st.share}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Mission */}
      <section className="slats-soft border-y border-paper-3 bg-paper-2" aria-labelledby="mission">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="eyebrow">Why we exist</p>
          <h2 id="mission" className="sr-only">
            Mission, vision and values
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div className="card p-6">
              <h3 className="text-xl font-extrabold">Mission</h3>
              <p className="mt-2 text-leaf-700">Help small fruit and vegetable sellers decide which crate to sell first, with a card that costs less than the produce it saves.</p>
            </div>
            <div className="card p-6">
              <h3 className="text-xl font-extrabold">Vision</h3>
              <p className="mt-2 text-leaf-700">Every crate in every mandi carries a simple, honest signal of how it has aged.</p>
            </div>
            <div className="card p-6">
              <h3 className="text-xl font-extrabold">Values</h3>
              <ul className="mt-2 space-y-1 text-leaf-700">
                <li><strong className="text-leaf-900">Honest</strong> — we say what is not yet proven.</li>
                <li><strong className="text-leaf-900">Practical</strong> — built for busy hands and bright sun.</li>
                <li><strong className="text-leaf-900">Affordable</strong> — cheaper than one lost kilo.</li>
              </ul>
            </div>
          </div>
          <p className="mt-4">
            <Placeholder>Draft wording — the team writes the final mission, vision and values</Placeholder>
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-leaf-900 p-8 text-paper sm:p-12">
          <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sun/30 blur-3xl" />
          <h2 className="max-w-2xl text-4xl font-extrabold text-paper">See eight crates ranked in seconds.</h2>
          <p className="mt-3 max-w-xl text-lg text-leaf-100">Move time forward, turn up the heat and read a patch yourself. No login needed.</p>
          <Link href="/mandi" className="btn mt-7 bg-paper !px-6 text-lg text-leaf-950 hover:bg-wood-100">
            Try the mandi <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </>
  );
}
