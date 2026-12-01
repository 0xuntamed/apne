# Apne — every name, every visit

A warm, private, phone-first app for remembering the people in your life — family
and friends, and the people around them (partners, children) — **before** you see
them. You visit once every year or two; in between, cousins marry and babies are
born. Apne makes sure you walk into every visit knowing everyone's name, how
they're related to you, and a little about their life.

Remembering someone's name and calling them by it is a small act of love. This
app is built around that, not around managing contacts. It is **not** a CRM.

## What it does

- **People** — names, nicknames, how to pronounce them (text + optional voice
  clip), what *you* call them (Bhai, Khala, Chacha…), photos, flexible birthdays
  (exact date, year, or "about 2, as of…"), city, work/school, notes, a memory
  hook, and when you last met.
- **Relationships** — store only the basic edges (parent, partner, sibling,
  friend); everything else is derived. A deterministic, pure-TypeScript engine
  finds the shortest path from "you" to anyone and turns it into a human label —
  *"your cousin's daughter"*, *"your mother's sister's son"*, *"your
  brother-in-law"* — tracking maternal vs paternal, half/step relations and
  in-laws, with a manual override when you want one.
- **Visit prep** — plan a visit (date, place, households, people) and get a prep
  sheet grouped by household, highlighting people you've **never met** and
  showing each person's age now ("was 2 when you last met, now 4") and what's
  changed since.
- **Practice** — a 2-minute spaced-repetition quiz (SM-2) with face→name,
  name→relation, "who is X's partner?" and "name X's children" cards. Before a
  visit, it prioritizes the people you'll meet.
- **Quick capture & timeline** — jot a life update ("Sana had a baby boy,
  Rayan") and it creates the person and the parent links; every person has a
  timeline.
- **Family tree & graph** — a generational tree (partners side by side)
  centered on anyone, and a force-directed graph of the whole web.
- **Search** — fuzzy, across names, nicknames, relation labels, cities and
  households.

## Privacy

Local-first and private by design. All data lives in **IndexedDB on your
device** — no backend, no accounts, no analytics, no third-party calls. Photos
are compressed on the client. You can export a single backup file (JSON +
photos, zipped) with **optional passphrase encryption** (WebCrypto AES-GCM +
PBKDF2), and turn on an optional PIN app lock.

## Tech stack

React + TypeScript + Vite · Tailwind CSS v4 · Framer Motion · Dexie (IndexedDB)
with Zod validation · Fuse.js · React Flow + d3-force · installable PWA via
`vite-plugin-pwa` · Vitest + Playwright.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

The app seeds a realistic three-generation demo family on first run, so there's
something to explore immediately. Start adding your own people and
relationships; if you ever clear the data, the home screen offers to load the
demo family again.

## Test

```bash
npm test                 # unit tests (relationship engine, SM-2, age, crypto…)
npx playwright install   # once, to download the browser
npm run e2e              # end-to-end flows
```

## Build & deploy

```bash
npm run build      # type-checks and builds to dist/, generates the service worker
npm run preview    # preview the production build
```

Deploy the `dist/` folder to any static host. SPA deep-link routing is already
configured for **Cloudflare Pages** (`public/_redirects`) and **Vercel**
(`vercel.json`).

- **Cloudflare Pages** — build command `npm run build`, output directory `dist`.
- **Vercel** — framework "Vite", it picks up `vercel.json` automatically.

No server, no auth service, no hosted database.
