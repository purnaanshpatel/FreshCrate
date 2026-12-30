# FreshCrate backend design: from demo to many vendors

This document says how FreshCrate's backend should grow from today's demo into a shared service that many vendors use at the same time. It covers what data to store, how it is protected, and what to change at each stage of growth. The pilot schema already exists in [supabase/migrations/20261230000000_pilot_schema.sql](supabase/migrations/20261230000000_pilot_schema.sql); this document explains it and plans what comes after it.

Status: **design open for review.** Nothing here is final until a pilot with real traders has run.

---

## 1. Where we are today

| Part | Today (demo) | Pilot and beyond |
| --- | --- | --- |
| Hosting | Vercel, one Next.js app | Same |
| Crate data | Seeded demo crates in each browser's `localStorage` | Supabase Postgres, shared, one business per vendor |
| Freshness status | Calculated in the browser by the freshness engine | Same engine, also run on the server for reports |
| Sign-in | None | Supabase Auth (phone number + one-time code) |
| Assistant | `/api/assistant` route, rate limit kept in server memory | Same route, rate limit kept in a shared store |
| Switch | `NEXT_PUBLIC_DATA_MODE=demo` | `NEXT_PUBLIC_DATA_MODE=pilot` |

The code is already split so that only one piece changes: the screens talk to a `CrateRepository` ([src/data/crate-repository.ts](src/data/crate-repository.ts)). Today that is `LocalDemoRepository`. The pilot adds a `SupabaseRepository` with the same methods. The freshness engine, ranking and screens do not change.

---

## 2. Five rules the design follows

1. **Store facts, never verdicts.** The database keeps what happened: when a crate arrived, how hot it was, what the patch dots showed, whether it was sold. "Sell now", "Sell soon" and "Can wait" are worked out from those facts by the engine every time a screen is drawn. Nothing goes stale, nothing needs a timer job to recalculate it, and changing the engine's numbers immediately applies to every crate.
2. **Every row belongs to one business.** Each table has a `business_id` column. Row Level Security (RLS) checks that one indexed column, so a vendor can only ever see their own crates, even if the app has a bug.
3. **Readings are added, never edited.** A new patch reading is a new row. A mistake is corrected by a new reading marked "I opened the crate" (`supersedes_earlier`), not by changing an old one. This keeps a full history for checking the advice later, and avoids two phones overwriting each other.
4. **Works on a bad connection.** A phone gives every reading its own ID (`client_id`) before sending it. If the connection drops and the phone sends it again, the database sees the same ID and ignores the copy.
5. **Keep personal data to a minimum.** We need a phone number to sign in and a business name. We do not need addresses, ID documents, location tracking or photos of people.

---

## 3. How the pieces fit

```mermaid
flowchart LR
  subgraph Phone["Trader's phone (browser)"]
    UI[Screens] --> Repo[SupabaseRepository]
    UI --> Engine1[Freshness engine]
    Repo --> Queue[Offline queue<br/>IndexedDB]
  end
  subgraph Vercel
    API["/api/assistant<br/>/api/reports"] --> Engine2[Freshness engine]
  end
  subgraph Supabase
    Auth[Auth: phone + code]
    DB[(Postgres + RLS)]
    RT[Realtime]
    Store[Storage: patch photos, opt-in]
  end
  Queue -- "insert, safe to resend" --> DB
  Repo -- "board query" --> DB
  RT -- "crate changed" --> Repo
  API -- "secret key, server only" --> DB
  UI -- "sign in" --> Auth
```

- **Phones talk to Supabase directly** with the publishable key and the signed-in user's session. RLS decides what they can see. This means Vercel does not sit in the middle of every request, so the app stays fast and cheap as vendors are added.
- **Vercel routes** are used only for things a phone must not do itself: calling the AI model (the API key stays on the server), building reports across many crates, and admin tasks. These use the Supabase **secret key**, which never goes in a `NEXT_PUBLIC_` variable.
- **Realtime** pushes changes, so two staff members in the same shop see each other's readings within a second.

---

## 4. What data to store

### 4.1 Tables in the pilot schema

| Table | One row is | Key fields | Who writes it | Why we need it |
| --- | --- | --- | --- | --- |
| `businesses` | A vendor's shop or stall | `name`, `city` | Owner, at sign-up | Tenant boundary for all data |
| `memberships` | A person's access to a business | `user_id`, `business_id`, `role`, `language` | Owner invites staff | Who may see and change what; per-person language |
| `crop_profiles` | Shelf-life settings for one crop | `expected_life_hours`, `sell_soon_at`, `sell_now_at`, `chill_warn_below_celsius`, `evidence_label`, `version` | Team (global), owner (override) | The engine's inputs; `evidence_label` keeps "demo placeholder" honest |
| `crates` | A physical crate in stock | `label`, `weight_kg`, `arrived_at`, `state`, `crop_profile_id` | Trader | The thing being ranked |
| `patches` | A patch stuck on a crate | `qr_code`, `batch_no`, `active` | Trader (scan) | Links a QR code to a crate; one active crate per code |
| `temperature_periods` | A stretch of time at one temperature | `celsius`, `started_at`, `ended_at`, `source` | Trader, later a sensor | Heat speeds ripening; the engine adds up each period |
| `readings` | One look at the patch | `client_id`, `method`, `control_changed`, `supersedes_earlier`, `taken_at` | Trader | When and how the patch was read |
| `dot_readings` | One dot within a reading | `dot_type`, `stage`, `confidence`, `readable` | Trader or camera | The colour stages the engine uses |
| `outcomes` | What finally happened to a crate | `result`, `kg_discarded`, `advice_status`, `advice_life_used` | Trader, when sold or thrown away | Measures whether the advice was right |

`outcomes` deliberately copies the advice shown *at the moment of sale* (`advice_status`, `advice_life_used`). Because statuses are never stored elsewhere, this is the only record of what the trader was told, and it is what the project's first success measure needs: "how often did the advice match what really happened?"

### 4.2 What we do not store

| Not stored | Reason |
| --- | --- |
| The status (Sell now and so on) on the crate | Worked out from facts every time; storing it would go stale |
| Hours left | Same; changes every minute |
| Photos of the patch, by default | Large, and can show people or the shop. Only stored if the trader opts in to help improve camera reading (see 4.3) |
| GPS location | Not needed; `city` is enough for reports |
| Assistant questions word for word | May contain personal details. Store only counts per day per business, if anything |
| Payment or bank details | FreshCrate does not handle money |

### 4.3 Tables to add after the pilot

Add these only when there is a real need for them.

| Table | Add when | What it holds |
| --- | --- | --- |
| `crops` | More than three crops | Replace the `check (crop in (...))` lists with a table, so a new crop is a row, not a migration |
| `patch_batches` | Patches are made in batches | `batch_no`, made-on date, dye lot, test results. A bad batch can then be traced and its readings flagged |
| `devices` | Temperature sensors are used | Sensor ID, business, last seen. `temperature_periods.source = 'sensor'` links to it |
| `sensor_samples` | Sensors send readings every few minutes | Raw samples, later rolled up into `temperature_periods`. Partition by month from day one (see 6) |
| `patch_photos` | Camera reading is built | Storage path, reading ID, consent flag, retention date. Files in a private Supabase Storage bucket |
| `markets` | Aggregators work across mandis | Market name and city, so one aggregator can compare markets |
| `audit_log` | More than a few staff per business | Who changed a crate's state or deleted a crate, and when |
| `daily_business_stats` | Dashboards feel slow | Per business per day: crates in, sold, discarded, kg saved, advice match rate. Filled by a nightly job |

---

## 5. Security and access

| Role | Can do |
| --- | --- |
| `owner` | Everything in their business, including inviting staff and changing crop profile overrides |
| `trader` / `staff` | Add crates, readings and outcomes; cannot invite people or delete the business |
| `aggregator` | Belongs to several businesses through several `memberships` rows; sees each separately |
| Team admin (us) | Uses the secret key from a server route only; never from a phone |

- RLS is on for every table. The `is_member()` function is `security definer` and uses `(select auth.uid())`, so Postgres runs the check once per query, not once per row. This matters when a board query reads hundreds of crates.
- Composite foreign keys `(crate_id, business_id)` mean a reading cannot point at another business's crate, even through a crafted request.
- The arrival-time rules (not in the future, at most 30 days ago) are enforced by a database trigger as well as in the app ([src/domain/input-checks.ts](src/domain/input-checks.ts)), so a phone with a wrong clock or old app version cannot break them.
- **To do before the pilot:** split the `for all` policies so `trader` cannot delete crates and only `owner` can manage memberships. Add a test that signs in as business A and checks it sees zero rows from business B.

---

## 6. Growing in stages

The numbers below are estimates for planning, not measurements. A busy trader is assumed to handle about 50 crates a day and read each patch three times; each reading has four dots.

| Stage | Vendors | New rows per day (approx.) | What to change |
| --- | --- | --- | --- |
| **Pilot** | 5–20 | ~3,000 readings, ~12,000 dot readings | Nothing beyond the current schema. Supabase free or Pro plan. Watch slow queries in the Supabase dashboard |
| **City** | 100–1,000 | ~150,000 readings, ~600,000 dot readings | Move the assistant rate limit to a shared store. Add `daily_business_stats`. Put Vercel and Supabase in the same region (Mumbai). Turn on connection pooling for server routes |
| **Regional** | 1,000–10,000 | ~1.5 million readings, ~6 million dot readings | Partition `readings` and `dot_readings` by month. Archive closed crates older than 6 months to cheaper storage. Consider storing the four dots as columns on `readings` instead of four `dot_readings` rows |
| **National** | 10,000+ | Tens of millions | Read replicas for reports. Move sensor data to a time-series store. Review whether some regions need their own project |

Why the board stays fast at every stage: a trader's screen asks for one business's crates that are still in stock. The partial index `crates_active_idx (business_id, arrived_at) where state in (...)` answers that by reading only those few dozen rows, whatever the size of the whole table.

### 6.1 Vercel checklist

- **Environment variables:** set the values from [.env.example](.env.example) in the Vercel project settings for Production and Preview. `SUPABASE_SECRET_KEY` and `ANTHROPIC_API_KEY` must not start with `NEXT_PUBLIC_`.
- **Region:** choose the Vercel function region closest to the Supabase project (for India, Mumbai, `bom1`, with Supabase `ap-south-1`). A cross-ocean database call adds about 200 ms to every server request.
- **Rate limit:** the assistant's "20 questions per hour" counter lives in server memory today. On Vercel each running copy of the function has its own memory, so the limit is per copy, not truly per person. That is acceptable for the demo; for the pilot, store the counter in a shared place (a small Supabase table with a unique `(ip_hash, hour)` key, or a Redis service from the Vercel Marketplace).
- **Preview deployments** should point at a separate Supabase project (or branch) so testing never touches real vendor data.

---

## 7. Offline sync

Mandis often have poor signal. The pilot's `SupabaseRepository` should work like this:

1. A new crate or reading is saved first to the phone (IndexedDB) with a fresh `client_id`, and the board updates at once from local data.
2. A background step sends waiting items to Supabase, oldest first.
3. If the send fails, it waits and tries again. If the server says the `client_id` already exists, the item counts as sent.
4. When Realtime reports a change from another phone, the repository fetches that crate again.

Because readings are only ever added (rule 3), two phones that were offline at the same time never conflict: both readings are kept, and the engine uses the most advanced dot stage unless one is marked `supersedes_earlier`.

---

## 8. Reports and the success measure

The most important report is **advice accuracy**: of crates marked "Sell now", how many were sold in time, and of crates marked "Can wait", how many were later thrown away?

```sql
-- Advice versus what happened, per business, last 30 days.
select business_id,
       advice_status,
       count(*)                                                  as crates,
       count(*) filter (where result = 'discarded')              as discarded,
       round(100.0 * count(*) filter (where result = 'discarded') / count(*), 1) as discard_pct
from public.outcomes
where recorded_at > now() - interval '30 days'
group by business_id, advice_status;
```

At the City stage, a nightly job writes these numbers into `daily_business_stats` so dashboards do not scan the whole `outcomes` table.

---

## 9. Moving the app from demo to pilot

1. Create a Supabase project and run the migration (`supabase db push`).
2. Write `SupabaseRepository` in `src/data/`, implementing `CrateRepository`. Keep `LocalDemoRepository` for the judges' demo.
3. Add sign-in screens (phone number, then code) and a "create your business" step that calls `create_business()`.
4. Choose the repository from `dataMode()`.
5. Add the RLS test from section 5 and an end-to-end test that runs the demo path in pilot mode against a test Supabase project.
6. Set `NEXT_PUBLIC_DATA_MODE=pilot` on a separate Vercel deployment for pilot vendors; keep the public site in demo mode.

---

## 10. Open questions

| Question | Who decides | Notes |
| --- | --- | --- |
| Which crop shelf-life values replace the demo placeholders? | Team, from tests | Update `crop_profiles` with `evidence_label = 'team-tested'` |
| Do traders share phones? | Pilot observation | If yes, add a quick "who is reading?" switch rather than full sign-out |
| How long to keep closed crates? | Team | Suggest 12 months, then delete or anonymise |
| Should aggregators see a combined board across businesses? | Pilot feedback | Possible with the current schema; needs a separate screen and careful RLS |
| Paid plan or free for vendors? | Not a technical decision | Affects whether to add billing tables later |
