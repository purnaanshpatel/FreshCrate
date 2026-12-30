# FreshCrate

FreshCrate reads a colour-changing patch on a crate, plus how long the crate has been in stock and how hot it has been, and turns them into a selling order: **sell now, sell soon or can wait**.

> Demo data. Patch accuracy not yet tested.

**This repository is the coach’s reference copy.** Conrad rules say every submitted element must be the students’ own work. Students should use this copy to learn the structure and quality bar, then build and write their own version.

---

## Contents

1. [Quick start (5 minutes)](#1-quick-start-5-minutes)
2. [Tour of the site](#2-tour-of-the-site)
3. [The two-minute demo path for judges](#3-the-two-minute-demo-path-for-judges)
4. [Turn on the assistant (optional)](#4-turn-on-the-assistant-optional)
5. [Connect Supabase for real vendors (pilot)](#5-connect-supabase-for-real-vendors-pilot)
6. [Replace demo values with your test results](#6-replace-demo-values-with-your-test-results)
7. [Fill in the placeholders](#7-fill-in-the-placeholders)
8. [Check everything before you publish](#8-check-everything-before-you-publish)
9. [Put it online (Vercel)](#9-put-it-online-vercel)
10. [Troubleshooting](#10-troubleshooting)
11. [Where things live](#11-where-things-live)
12. [Design system](#12-design-system)
13. [Decisions, in plain words](#13-decisions-in-plain-words)
14. [AI use log](#14-ai-use-log)

---

## 1. Quick start (5 minutes)

You need **Node.js 20 or newer** (check with `node -v`).

```bash
# Step 1 — get the code and install it
cd FreshCrate
npm install

# Step 2 — create your settings file (keys are optional for the demo)
cp .env.example .env.local

# Step 3 — check the calculation is correct
npm test            # should say: Tests 24 passed

# Step 4 — start the site
npm run dev
```

**Step 5** — open **http://localhost:3000**. You should see the home page, “Which crate should you sell first?”.

> Keep the terminal from step 4 open. Closing it stops the site, and the browser will show nothing.

The demo needs **no keys, no login and no database**. Crates are kept in your own browser.

---

## 2. Tour of the site

| Page | Address | What to try |
| --- | --- | --- |
| Home | `/` | Read the five-scene story, then play the A-versus-B guess |
| Try the mandi | `/mandi` | Drag **Time** forward, drag **Mandi temperature**, filter by crop, press **Why?** on a card, press **Read top 3 aloud** |
| Crate detail | `/mandi/D` | Press **Read this patch**, tap colours, watch the live preview, save |
| Science | `/science` | Tap each part of the card, then try its colour stages |
| Impact | `/impact` | Switch between the mango and tomato examples, move the sliders |
| Evidence | `/evidence` | See what is shown, being tested and not proven |
| Team | `/team` | Team, references and AI tools used |

The **language menu** (top right of the header, 🌐 English / हिन्दी / मराठी) is the only language setting. It changes the crate cards, the crate page, read-aloud and the assistant’s replies, and is remembered in this browser.

The **Ask FreshCrate** button (bottom right) opens the assistant on every page.

To start the demo again from scratch, press **Reset demo** at the bottom of the mandi page.

---

## 3. The two-minute demo path for judges

1. On the home page, press **Play the 30-second guess** and pick crate A or B.
2. The answer appears: **B**, because it sat in the heat, even though it arrived later.
3. Press **See the full mandi**: eight crates, already ranked.
4. Press **+12 hours**. Cards change colour and slide into a new order.
5. Open a crate, press **Read this patch**, tap the matching colours, and watch the status change with its reasons.
6. Choose **हिन्दी** or **मराठी** in the header’s language menu, then press **Read top 3 aloud**.

---

## 4. Turn on the assistant (optional)

The six suggested questions always work, with no key, because their answers come straight from the calculation. A key is needed only for free-typed questions.

1. Go to the Claude Console and create an API key (an adult account holder should do this).
2. Set a **monthly spending limit** on that account.
3. Open `.env.local` and fill in:
   ```
   ANTHROPIC_API_KEY=your-key-here
   ASSISTANT_MODEL=claude-opus-5-5
   ```
4. Stop the site (Ctrl + C) and run `npm run dev` again.

The key stays on the server and is never sent to the browser. Each visitor can ask 20 questions an hour. If the assistant is slow (over 8 seconds) or unavailable, visitors see the ready-made answers instead.

---

## 5. Connect Supabase for real vendors (pilot)

Version 1 does not need this. Do it when you are ready to pilot with real traders.

**Step 1 — create the project**
1. Sign in at supabase.com and create a new project (choose the Mumbai region).
2. Open **Project Settings → API** and copy the **Project URL** and the **publishable key**.

**Step 2 — add the keys** to `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```
Never put the **secret** key in a variable that starts with `NEXT_PUBLIC_`.

**Step 3 — create the tables**
```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push        # runs supabase/migrations/*.sql
```
This creates businesses, crates, readings, outcomes and the access rules. Each vendor can only ever see their own crates; the database enforces this, not just the app.

**Step 4 — build the pilot storage.** Write `SupabaseRepository` to match the `CrateRepository` interface in `src/data/crate-repository.ts`, then set `NEXT_PUBLIC_DATA_MODE=pilot`. The calculation does not change, because it never touches storage.

**Ready for many vendors:**
- The database stores facts only. Statuses are worked out on each phone, so nothing needs recalculating on a timer.
- Every reading carries an ID made on the phone, so a resend after a dropped connection never creates a duplicate.
- Live updates let several phones in one shop see each other’s changes.
- Each outcome records the advice given at the time, so you can measure how often the advice matched reality.

**Next steps for scale:** an installable offline app, phone-number login, “sell now” alerts on WhatsApp, an aggregator dashboard, and error monitoring.

**The full backend plan is in [DESIGN.md](DESIGN.md):** what data to store (and what not to), roles and access rules, offline sync, how to grow from 20 vendors to 10,000+, and a Vercel checklist.

---

## 6. Replace demo values with your test results

Every number the calculation uses is in **one file**: `src/config/demo-settings.ts`.

1. Change the value, for example `expectedLifeHours: 96` for tomato.
2. Change its `evidenceLabel` from `"demo-placeholder"` to `"team-tested"`.
3. Run `npm test`. If a worked case now fails, that is expected: update the expected numbers in `src/domain/__tests__/freshness-engine.test.ts` and note why in your test log.

Never change a number without changing its label. The site must never claim more than you have tested.

---

## 7. Fill in the placeholders

Anything the team must supply shows a dashed **✎** label on the site. Search the code for them:

```bash
grep -rn "Placeholder>" src/app
```

| Page | What to add |
| --- | --- |
| Home | Final mission, vision and values |
| Science | Prices of named labels, prior-art search result |
| Impact | Market sizes with sources, pilot partner and success measure |
| Evidence | Jar test results, photos, vendor findings |
| Team | Names, roles and photos (with guardian agreement), full references |

Do not invent test results, testimonials, partners or accuracy figures.

---

## 8. Check everything before you publish

```bash
npm test            # 66 unit tests: calculation, ranking, inputs, assistant route
npm run e2e         # 35 end-to-end tests in a real Chrome (starts the site if needed)
npm run e2e:prod    # the same 35 tests against a production build: what Vercel will serve
npm run typecheck   # no type errors
npm run lint        # no code problems
npm run build       # the production site builds
```

### What the tests prove

| Spec acceptance test | Where it is checked |
| --- | --- |
| All seven worked cases, within 0.1 hours | `freshness-engine.test.ts` (rounded and exact values) |
| Crate B ranks above crate A | unit + e2e “ranks the eight demo crates” |
| Moving time forward never makes a crate less urgent | unit (every 2 h to 200 h) + e2e (slider at 6, 18, 30, 48 h) |
| A patch reading never makes a crate less urgent | unit (every dot combination) + e2e patch reader |
| Screen, assistant and voice give the same order | `same-order.test.ts` (3 languages, 4 times) + e2e |
| Works at 360 px, by keyboard, with the assistant off | e2e “Phone at 360 px”, “Keyboard”, “Assistant switched off” |
| Every demo screen shows the demo label | e2e |
| Every link works: logo and current menu item go to the top, new pages open at the top, Back keeps your place, no broken links, friendly 404 | e2e “Links and navigation” |
| Input checks (arrival, temperature, weight, dot stage, QR) | `input-checks.test.ts` |
| Browser storage blocked: demo still works | `local-demo-repository.test.ts` |
| Assistant: 300-character limit, 80-word answers, 20 per hour, safe fallback | `route.test.ts` (fake SDK, no key or cost) |

Still checked by hand: greyscale recognisability, screen-reader wording, and real Hindi/Marathi voices on the video phone.

Then by hand:

- [ ] Open the site in a **private window**: it works with no login.
- [ ] Shrink the browser to phone width (360 px): nothing is cut off.
- [ ] Use only the **Tab** and **Enter** keys: you can complete the whole demo.
- [ ] Turn the screen to greyscale: every status is still recognisable by its shape and words.
- [ ] Every demo screen shows “Demo data. Patch accuracy not yet tested.”
- [ ] Every outside number has a source on the Team page.
- [ ] Hindi and Marathi wording has been checked by a fluent speaker.

---

## 9. Put it online (Vercel)

1. Run `npm run e2e:prod` first: it builds the site exactly as Vercel will and runs every end-to-end test against it.
2. Push the code to GitHub (never commit `.env.local`).
3. Sign in at vercel.com and **Import** the repository. Vercel detects Next.js by itself.
4. Under **Settings → Environment Variables**, add the same keys as your `.env.local` (only the ones you use). For the public demo, `NEXT_PUBLIC_DATA_MODE=demo` and, if you want free-text questions, `ANTHROPIC_API_KEY`. Nothing else is needed.
5. Under **Settings → Functions**, pick the region closest to your users (Mumbai, `bom1`, for India).
6. Press **Deploy**. You get a public link to share with judges.
7. Open the link and click through the demo path once: home guess, mandi, a crate, read-aloud, assistant.
8. Keep that link unchanged until at least **26 February 2027**.

---

## 10. Troubleshooting

| What you see | Why | Fix |
| --- | --- | --- |
| Blank page or “can’t connect” at localhost:3000 | The site is not running | Run `npm run dev` and keep that terminal open |
| The Next.js starter page | Old code is still loaded | Stop with Ctrl + C, then run `npm run dev` again |
| “Port 3000 is in use” | Another copy is already running | Use that one, or stop it first |
| Crates look wrong after testing | Old demo saved in your browser | Press **Reset demo** on the mandi page |
| Assistant says it can’t answer free questions | No API key, or the key is wrong | See [step 4](#4-turn-on-the-assistant-optional). Suggested questions still work |
| Read-aloud shows text instead of speaking | This device has no Hindi or Marathi voice | Expected fallback. Test on the phone used for the video |
| A link seems to do nothing | You are already on that page | It scrolls you back to the top; that is the expected behaviour |
| `npm run e2e:prod` says port 3100 is in use | An earlier test run is still open | Stop it, or close the terminal that started it |
| `npm test` fails after editing settings | Worked cases changed | See [step 6](#6-replace-demo-values-with-your-test-results) |

---

## 11. Where things live

| Path | What it is |
| --- | --- |
| `src/config/demo-settings.ts` | **Every demo value**, with its evidence label |
| `src/domain/freshness-engine.ts` | The calculation. Pure: the time is passed in, no storage, no network |
| `src/domain/ranking-service.ts` | Sorts crates: Check crate first, then most life used, then fewest hours left |
| `src/domain/impact-calculator.ts` | Payback and break-even |
| `src/domain/input-checks.ts` | The spec’s input checks (arrival, temperature, weight, dot stage, QR) |
| `src/domain/what-if.ts` | “What if it gets hotter” temperature, without changing stored crates |
| `src/lib/language.tsx` | The one language setting, chosen in the header |
| `src/components/scroll-manager.tsx` | Makes links scroll correctly under the sticky header (top of page, Back keeps place) |
| `src/app/not-found.tsx` | Friendly page for a mistyped address |
| `DESIGN.md` | Backend plan for many vendors: data to store, access rules, scaling stages |
| `e2e/` | End-to-end tests of the demo path in a real browser |
| `src/domain/__tests__/` | The spec’s seven worked cases and safety rules, as tests |
| `src/data/` | Demo crates, browser storage, and the storage interface for Supabase |
| `src/lib/mandi-store.tsx` | Shared state: crates, demo clock, “what if” temperature |
| `src/lib/i18n.ts` | English, Hindi and Marathi words for cards and read-aloud |
| `src/lib/assistant-knowledge.ts` | Approved facts and ready-made answers |
| `src/app/api/assistant/route.ts` | The only server code: the assistant, key kept private |
| `src/components/` | Crate card, board, patch reader, patch model, calculator, assistant |
| `src/app/*/page.tsx` | The seven pages |
| `supabase/migrations/` | Pilot database and access rules |

---

## 12. Design system

Mood: **a mandi at sunrise — warm, practical and calm.** All tokens are in `src/app/globals.css`.

| Group | Colours | Used for |
| --- | --- | --- |
| Paper | `#fbf7f0` `#f4ede1` `#fffdf9` | Backgrounds and cards |
| Leaf | `#163323` → `#e4ede6` | Text and main buttons |
| Wood | `#8a5428` `#b7793f` `#f3e4cf` | Accents, crate-slat motif |
| Status | Green, amber, red, striped grey | **Only** selling status |
| Patch | Blue-green → purple, purple → brown, cocoa, control | **Only** drawing the card’s dots |

- **Type:** Mukta, one friendly sans-serif covering Latin and Devanagari. Body text 17 px.
- **Status:** each has a shape, an icon and words (circle and clock, triangle and arrow, square and exclamation mark, eye with stripes), so colour is never the only signal.
- **Motifs:** crate slats and round patch dots.
- **Motion:** cards slide when reordered and dots fade between colours; switched off when the device asks for reduced motion.
- **Touch:** every button is at least 44 px high; works from 360 px wide.

---

## 13. Decisions, in plain words

- **The calculation is separate from the screens.** The board, the assistant and the voice all ask the same calculation, so they can never disagree.
- **The demo needs no login.** A judge opens one link and the crates are already there.
- **Colours only ever add urgency.** A patch reading can make a crate more urgent, never less. Once a dot has changed, a later lighter reading does not undo it; only someone who opens and checks the crate can.
- **Band edges round towards caution.** A crate exactly on the 80% line shows “Sell now”.
- **The demo clock stands still.** Time moves only with the slider, so the demo looks the same whenever a judge opens it.
- **The database stores facts, not advice.** Advice is worked out fresh each time, so it never goes out of date.

---

## 14. AI use log

Kept for the Conrad AI-citation rule. Add a line every time an AI tool produces something.

| Date | Tool | What it produced | Checked by |
| --- | --- | --- | --- |
| 30 Dec 2026 | Claude Code (Claude Opus 5.5) | Project setup, freshness engine, ranking service, engine tests, Supabase schema and access rules | _coach_ |
| 30 Dec 2026 | Claude Code (Claude Opus 5.5) | Coach reference site: design system, all seven pages, patch reader, read-aloud, assistant, payback calculator, this README | _coach_ |
| 30 Dec 2026 | Claude Code (Claude Opus 5.5) | One header language setting, redesigned crate cards, input checks, end-to-end tests and extra unit tests | _coach_ |
| 30 Dec 2026 | Claude Code (Claude Opus 5.5) | Link and scroll fixes, 404 page, navigation tests, production-build test run, DESIGN.md backend plan | _coach_ |
