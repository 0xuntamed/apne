# Apne on mobile — plan & options

Apne is already a phone-first, installable PWA. This is the plan for turning it
into a "real" app store app, and what each route costs.

## TL;DR recommendation

**Wrap the existing web app with [Capacitor](https://capacitorjs.com).** Don't
rewrite in React Native.

Apne is architected in our favour: the hard logic lives in a **pure TypeScript
domain layer** with zero UI/DB coupling —
`relationships/`, `srs.ts`, `age.ts`, `visitPrep.ts`, `familyTree.ts`,
`practice.ts` — and storage is **local-first** (Dexie / IndexedDB). Capacitor
runs the exact same web build inside a native iOS/Android shell, so we reuse all
the screens, the relationship engine, the practice scheduler, everything — and
layer native capabilities on top. React Native would mean rebuilding every
screen and swapping Dexie + React Flow for months of marginal gain.

## The three routes, compared

| | Effort | App store | Native lock / camera / push | Code reuse |
|---|---|---|---|---|
| **PWA install** (today) | none | no | limited (esp. iOS) | 100% |
| **Capacitor** ✅ | ~2–3 days | yes | yes | ~100% |
| **React Native / Expo** | weeks+ | yes | yes | ~domain only (~20%) |

### 1. Just install the PWA (zero work — available now)
On Android, "Add to Home Screen" already gives a standalone, offline, icon'd app
that's near-native. On iOS it installs too, but historically without push and
with stricter storage eviction. **If the goal is "get it on my phone this week,"
this is done.**

### 2. Capacitor (recommended for a store app)
A thin native wrapper around our `dist/` build. One codebase still serves the
web PWA *and* the native apps.

**What it unlocks (and maps straight onto our "Later" list):**
- **Biometric app lock** — replace / augment the PIN with Face ID / fingerprint,
  wired into the existing `LockGate`.
- **Native camera** for photos (nicer than the web file picker); still
  compressed client-side to WebP as we do now.
- **Native share + filesystem** for the encrypted backup — save to Files /
  Drive, or send via the share sheet.
- **Local notifications** → the two reminders from the brief: **birthday
  reminders** and **pre-visit reminders** ("Family trip in 3 days — practice the
  12 people you'll meet").
- **Contacts import** (with consent) to seed names + photos.
- Polish: haptics, status-bar theming, keyboard handling.

**Architecture to keep it one codebase:**
Add a small `src/platform/` seam with a **web** implementation (current
behaviour) and a **native** implementation (Capacitor plugins), chosen at
runtime via `Capacitor.isNativePlatform()`. Screens call `platform.camera()`,
`platform.scheduleReminder()`, `platform.biometricUnlock()` — the web build
no-ops or falls back, the native build uses the plugin. Nothing forks.

**Storage:** keep Dexie/IndexedDB for now (works in the WebView, no change).
Optionally migrate later to `@capacitor-community/sqlite` for robustness against
iOS storage eviction. The encrypted backup already mitigates data loss; we can
add a gentle "last backup was N weeks ago" nudge.

**Steps:**
1. `npm i @capacitor/core @capacitor/cli` → `npx cap init Apne com.<you>.apne --web-dir dist`
2. `npm i @capacitor/ios @capacitor/android` → `npx cap add android` (and `ios` on a Mac)
3. `npm run build && npx cap sync`
4. Add plugins behind `src/platform/`: biometric, camera, share, filesystem,
   local-notifications, (later) contacts
5. Icons & splash via `@capacitor/assets` (reuse `app-icon.svg`)
6. Open in Android Studio / Xcode, run on device, then submit

**Rough effort:** Capacitor shell + Android on a device ≈ half a day · biometric
lock + native camera + share backup ≈ 1 day · birthday/visit notifications ≈ 1
day · icons/splash/store prep ≈ half a day.

**What you'll need:**
- **Android:** Android Studio — buildable on this **Windows** machine. Google
  Play: $25 one-time.
- **iOS:** a **Mac with Xcode** (can't build iOS here) + Apple Developer Program
  ($99/yr).
- Privacy labels are the easy part: *no data collected, everything on-device* —
  which is genuinely true for Apne.

### 3. React Native / Expo (only if you want fully native UI)
We'd keep the pure domain layer (it's framework-agnostic) but rewrite every
screen, swap Dexie → op-sqlite/WatermelonDB, React Flow → an RN graph lib, and
the CSS tree → RN views. Best raw feel, far more work. Not worth it unless a
specific screen needs native-grade performance, which none currently do.

## Suggested path

1. **Now:** install the PWA on your phone to use it on the next visit.
2. **Next:** scaffold Capacitor + Android here, add biometric lock and native
   camera, prove it on a device.
3. **Then:** local notifications for birthdays & pre-visit reminders (the most
   valuable native-only feature).
4. **iOS:** when you have a Mac — same codebase, `npx cap add ios`.

## Open question carried over

Two decisions from the original build are still unanswered and matter more on
mobile: what the app calls **"Me"** (currently "You"), and whether the app lock
should **encrypt data at rest** (on iOS, biometric + an encrypted store is the
strong version; the current PIN is a speed bump).
