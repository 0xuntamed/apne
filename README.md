# Apne — every name, every visit

A warm, private, phone-first app for remembering the people in your life — family
and friends, and the people around them (partners, children) — **before** you see
them. You visit once every year or two; in between, cousins marry and babies are
born. Apne makes sure you walk into every visit knowing everyone's name, how
they're related to you, and a little about their life.

Remembering someone's name and calling them by it is a small act of love. This
app is built around that, not around managing contacts. It is **not** a CRM.

## How it works

Apne is quiet most of the year and follows the rhythm of a visit. The opening
page is whatever suits today (`src/domain/moment.ts`):

- **An ordinary day** — one person, described in a sentence, with their name on a
  covered line. Try it, tap, done. No scores and no backlog; a name you missed
  comes back sooner (SM-2, out of sight). It can be turned off.
- **The night before** — everyone you'll meet, home by home, names covered, each
  with the one thing that helps: *"Their daughter. She was 3, now 5."*
- **In the room** — names only, dim, for a glance under the table. Nothing on it
  says you haven't met someone.
- **The way home** — tap who you saw, which updates when you last met them, and
  say anything new.

Around those:

- **News in a sentence** — *"Sana had a girl, Inaya"*, *"Omar married Hira"*,
  *"Yusuf moved to Berlin"*. Simple rules on the device read it, Apne says back
  what it understood, and nothing is saved until you agree. Every kept line can
  be undone. Anything it can't read is kept as a note.
- **People as prose** — each person is a few sentences, and every name in them
  leads on through the family. Photos, how to say the name (written or
  recorded), and a trick to remember it are there when you add them.
- **Relationships** — only the basic links are stored (parent, partner, sibling,
  friend); everything else is worked out, with your own words winning when you
  set them.
- **Family tree** — centred on anyone.

## Privacy

Local-first and private by design. All data lives in **IndexedDB on your
device** — no backend, no accounts, no analytics, no third-party calls. Photos
are compressed on the client. You can export a single backup file (JSON +
photos, zipped) with **optional passphrase encryption** (WebCrypto AES-GCM +
PBKDF2), and turn on an optional PIN app lock.

## Tech stack

React + TypeScript + Vite · Tailwind CSS v4 · Dexie (IndexedDB) with Zod
validation · Fuse.js · Anek Latin, bundled · installable PWA via
`vite-plugin-pwa` · Vitest + Playwright.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

On first run, give your name to start empty, or look around with a made-up
three-generation family that has a visit three days away. Settings → Start over
goes back to that first page.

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
