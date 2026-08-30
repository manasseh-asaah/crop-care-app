# Crop Care — UI Redesign Brief

> You are the design-engineering lead redesigning the UI of Crop Care, an offline crop-disease
> diagnosis app for Ghanaian farmers. This brief is self-contained: execute it without access to
> the conversation that produced it. The bar is the chrome discipline of Instagram, X, Discord,
> and Claude mobile — apps that feel premium because they are ruthlessly consistent and visually
> quiet, not because they are decorated. The current app has excellent bones (accessibility,
> contrast, i18n engineering) and an undisciplined skin. Your job is a new skin with enforcement,
> not a new app.

---

## 1. Product context (read before designing anything)

- **Who:** smallholder and commercial farmers in Ghana. Some read fluently, some do not. Many
  use the app in Twi, where strings run 2–3× longer than English ("Insights" → "Nhumu a Wɔde Di
  Dwuma"; "Scans today" → "Scan ahorow a ɛwɔ hɔ nnɛ").
- **Where:** outdoors, in full sun, on inexpensive Android phones (720×1600-class screens,
  mediocre brightness). Sunlight legibility is a functional requirement, not a nicety.
- **What it does:** camera → on-device TFLite diagnosis (5 crops, offline) → treatment guidance
  from a cited knowledge base → history, spray logs with harvest-safety countdowns, disease-risk
  forecasts, insights. Guest-first; Supabase account optional.
- **Stack:** Expo SDK 54 / React Native 0.81 / expo-router 6 / TypeScript strict. Screens in
  `src/app/**`, features in `src/features/**`, design tokens in `src/core/theme/tokens.ts`,
  shared primitives in `src/core/ui/**`. Fonts: Inter via `@expo-google-fonts/inter`.

## 2. Hard invariants — break any of these and the work is rejected

1. **Architecture untouched.** Screens reach services only through `getServices()`
   (`src/services/registry.ts`). No provider SDK imports in screens. No service interface changes.
2. **`npm run check` stays green** (typecheck + lint + all tests). The WCAG-AA contrast test
   (`src/core/theme/contrast.test.ts`) is the design's hard floor: every text/background pair the
   new palette can produce must clear 4.5:1 in both themes. Extend the pair list when you add
   colors; never weaken the threshold.
3. **i18n keys are preserved.** You may add keys; you may not delete or rename a translated key
   without wiring its replacement in both `en.json` and `tw.json`. Every new string goes through
   `t()` — zero hardcoded user-facing English.
4. **Accessibility survives:** every touchable keeps an `accessibilityLabel`/`role`, live regions
   stay on scan states, `useReducedMotion` gates every animation, touch targets ≥ 44px (48px for
   primary actions).
5. **Offline never regresses.** No new network dependency for any UI state.
6. **Twi-length engineering survives.** Anywhere text is constrained (tab labels, stat labels,
   card CTAs), design for the Twi string, not the English one. Test every screen in Twi.
7. No new runtime dependencies without listing them at the top of your first PR with a
   one-line justification each. (An icon package swap is acceptable; a UI kit is not — this app
   owns its components.)

## 3. Design direction — the restraint spec

The current UI's tell is **decoration density**: a gradient hero header with rounded corners,
gold badge dots, blue info icons, amber banners, green gradients, bordered cards everywhere, a
3D-fold drawer, a perpetually pulsing bell badge, four unrelated gradient worlds in onboarding.
Premium apps do the opposite: near-monochrome chrome, one accent, one card language, motion only
as feedback. The redesign direction, in one sentence:

> **A quiet, paper-neutral interface where the only loud things are a leaf photo, the scan
> button, and a status that needs acting on.**

Concretely:

- **Chrome is neutral.** Backgrounds, headers, tab bar, cards, icons: greys with a faint green
  bias. No gradients anywhere in chrome. The gradient hero header on Home is removed.
- **One accent.** Brand green appears only on: the primary button, the raised scan action, the
  active tab, selected states, and links. The gold accent is retired from v1 (reserve it for a
  future premium tier). Blue disappears from weather icons — they become neutral.
- **Semantic color is for status only** and is never decoration: severity pills, harvest-safety
  warnings, risk banners, destructive actions. If a color on screen doesn't mean something, it
  isn't there.
- **List-first, not card-first.** Rows of content (history, drawer items, settings) render as
  grouped lists with hairline separators, like iOS Settings / Discord, not as individually
  bordered cards. Cards survive only for genuinely card-shaped content: the weather block, a
  risk banner, the scan CTA. Cards lose their 1px borders and sit on the ground with a subtle
  surface shift instead.
- **Flora, the mascot, stays** — she's brand equity with this audience — but she becomes still:
  she appears in empty states and celebratory moments and no longer floats ambiently.

## 4. Design tokens — replace the contents of `tokens.ts` with exactly this system

### 4.1 Type ramp — six steps, no exceptions

| token     | size/line | family              | use                                    |
|-----------|-----------|---------------------|----------------------------------------|
| `display` | 32/38     | Inter_700Bold, ls −0.5 | one per app (result verdict, big numbers) |
| `title`   | 24/30     | Inter_700Bold, ls −0.3 | screen titles                          |
| `heading` | 18/24     | Inter_600SemiBold   | section headers, card titles            |
| `body`    | 16/24     | Inter_400Regular    | running text                            |
| `label`   | 14/20     | Inter_500Medium     | row labels, secondary text, buttons use SemiBold |
| `caption` | 12/16     | Inter_500Medium     | timestamps, overlines, pills — the floor |

Nothing renders below 12px. Severity pills (currently 11px) move to `caption`. Tab labels are
`caption`. Every current inline size (11, 13, 15, 17, 20, 22, 26, 28, 30, 40, 44…) maps to the
nearest step; where two sizes were doing one job, they collapse.

### 4.2 Spacing — 4-point grid only

`4, 8, 12, 16, 20, 24, 32, 48`. Screen gutter is 20. Card padding is 16. List row height ≥ 52.
Every current off-grid value (3, 6, 9, 10, 14, 18, 22, 26, 46…) snaps to the grid.

### 4.3 Radius — three values plus pill

`12` (inputs, buttons, chips… controls) · `16` (cards, sheets' inner blocks) · `24` (modals,
bottom sheets) · `999` (pills, avatars, the scan button). Retire 8, 14, 18, 21, 22, 26, 28.

### 4.4 Color

Keep the existing green family as brand. Rebuild the neutrals with a faint green cast so the
app feels grown, not office-grey. Light theme ground `#F7F8F5`, surface `#FFFFFF`, ink `#191D19`;
dark theme ground `#0F120F`, surface `#171B16`, ink `#E9EDE7`. Primary stays `green700` on light
/ a lighter green on dark (whatever passes the contrast test with white/ink text). Semantic
success/warning/danger/info tints stay but **info-blue is no longer used as an icon tint** —
`info` exists only for informational banners. Every final hex is yours to tune **against the
contrast test**; the test, not this table, is the authority.

### 4.5 Elevation

One shadow token, used only by: the raised scan button, open sheets/modals, and the drawer
replacement. Cards get no shadow and no border — surface color separates them from the ground.

## 5. Component system — build it, then make it impossible to bypass

The root cause of the current inconsistency: `tokens.ts` defines a type ramp and `src/core/ui/`
has `Text`, `Button`, `Card` — and the screens don't use them. There are **168 inline
`fontSize:` declarations across 16 distinct sizes**, and `Button.tsx` is imported by zero files.
Enforcement is a deliverable, not a hope:

1. Rebuild `src/core/ui/` as the complete kit:
   - `Text` (variant-only API; no style-prop font overrides — accept `color`, `center`, `numberOfLines`).
   - `Button` (variants: `primary`, `secondary`, `ghost`, `destructive`; sizes `md` 48px, `lg` 56px;
     built-in press-scale + haptic + loading state + icon slot).
   - `Card` (surface, radius 16, padding 16; **no border prop**).
   - `ListRow` (icon slot, label, value/trailing slot, chevron, 52px min height, hairline
     separator handled by the parent `ListGroup`).
   - `ListGroup` (grouped-list container: surface, radius 16, separators between rows).
   - `Pill` (severity/status; caption type, semantic bg/fg pair from `severityColors`).
   - `Chip` (filter chips: selected = green fill, unselected = surface + hairline).
   - `ScreenHeader` (see §6.2 — one header for the whole app).
   - `Sheet` (bottom sheet with drag handle, radius 24, one spring).
   - `EmptyState` (Flora + title + body + optional action).
   - `Skeleton` (pulse-free shimmer block, reduced-motion → static).
   - `Badge` (numeric count, red, on the bell — static, never animated).
2. Add the lint rule that makes drift impossible. In `eslint.config.js`, for all files **outside**
   `src/core/ui/**` and `src/core/theme/**`:
   ```js
   'no-restricted-syntax': ['error',
     { selector: "Property[key.name='fontFamily']", message: 'Use <Text variant> from core/ui.' },
     { selector: "Property[key.name='fontSize']",   message: 'Use <Text variant> from core/ui.' },
   ]
   ```
   Then migrate every screen until lint is green. This rule shipping and passing **is** the
   acceptance test for typography.
3. `react-native Text` import is banned in screens (use the kit's `Text`); add it to
   `no-restricted-imports` for `src/app/**` and `src/features/**`.

## 6. Navigation & information architecture

### 6.1 Tab bar — five slots, scan in the center, filled active states

Current: 4 tabs (Home, Scan, Insights, History), lucide outline icons that scale up 1.18× when
active, 11px labels truncated to their first word. Problems: the app's core action is a
non-descript second tab; active state relies on motion+color because outline icons have no
filled pair (IG, X, Discord, Claude all mark the active tab by swapping outline → filled);
Sprays — a headline feature — is buried in a drawer.

Redesign:

- **Slots:** `Home · History · [ SCAN ] · Sprays · Insights`.
- **Scan** is a raised 64px green circle, elevated above the bar (the one shadow), white scan
  glyph, `haptic: medium`. It opens the camera as a **full-screen modal route** (it already
  hides the tab bar today — formalize it: move `scan` out of the `(tabs)` group into a modal
  stack screen so the tab bar never half-exists under the camera).
- **Icons:** create a dedicated 5-icon set (24px grid, 2px stroke) with **outline + filled
  variants**. Active = filled + green; inactive = outline + neutral. No scale/translate
  animation on tab change — a 150ms color/fill crossfade at most.
- **Labels:** `caption` (12px), always visible, and written to fit in both languages — pick
  short Twi labels with intent instead of truncating at the first word. If a Twi label cannot
  be shortened honorably, drop *all* labels (IG-style) rather than ellipsizing one.
- Bar: surface color, hairline top border, height 60 + safe-area, no blur effects.

### 6.2 One header grammar for the whole app

Current: Home has a dark-green gradient hero with rounded bottom corners, hamburger left, bell
right; History and Insights have bare large titles with no header actions at all; the status bar
is forced light on Home and theme-driven elsewhere. Sibling tabs must share one grammar:

- Every tab screen: **flat header on the page ground** — avatar/initial circle left (32px, opens
  Settings), large title (`title` variant) below-left, bell with a **static numeric badge**
  right. No gradient, no rounded header corners, no hamburger.
- Home replaces its greeting-hero with the same grammar: title = time-aware greeting
  (name if signed in), everything else identical to the other tabs.
- Status bar follows theme on every screen; the camera modal alone forces light.
- Stack screens (result, sprays log, settings, alerts): standard back header — chevron-left,
  `heading` title, optional trailing action.

### 6.3 Kill the drawer; add a Settings screen

The current 3D fold drawer (page scales to 0.86 with perspective and 28px radius) is an
animation-demo pattern — no reference app deforms the page. It also mixes navigation with
settings controls (theme segmented control, language row, consent toggle live *inside* it), and
hides Sprays under "More".

- Remove `FoldDrawer`, `DrawerContent`, `DrawerContext`, and the edge-swipe gesture entirely.
- **Settings** becomes a stack screen (`src/app/settings.tsx`), reached by tapping the header
  avatar: profile/sign-in block, Appearance (system/light/dark), Language (row → existing
  `LanguageSheet`), Data contribution consent, Help, About, version footer, Sign out
  (destructive, at the bottom, like X's "Settings & privacy").
- Sprays is now a tab (§6.1). Alerts stays behind the bell + inline home cards.
- Preserve the Android back-button contract that lives in `FoldDrawer` today (sub-tab → Home →
  press-again-to-exit toast); relocate it, don't lose it.

## 7. Screen-by-screen specs

**Home** — order: header (grammar §6.2) → **risk banner if and only if a risk is active**
(semantic amber/red card; this outranks everything) → harvest-safety countdown if active →
scan CTA: one full-width primary Card (surface, not gradient) with a leaf-photo illustration
zone, `heading` "Scan a leaf", a one-line support sentence, whole card pressable — the raised tab
button already carries green, so this card can stay quiet → weather strip (single row: temp,
condition, humidity, wind, all-neutral icons) → Flora's tip (one card, advance on screen focus
only — **no 12-second auto-rotation**) → Recent scans (section header + `See all` in green, crop
filter chips, `ListGroup` of rows). Remove the three-stat strip (Health/Today/Alerts) — health
lives in Insights, alerts live in the bell badge and banner; a stat row above the fold is
dashboard furniture the reference apps don't carry.

**Scan (camera modal)** — closest screen to standard today; keep its skeleton: corner-bracket
framing, scrim spotlight, coach pills, torch/gallery/close placement, sweep during analysis.
Changes: shutter stays 80px white ring; align every pill/button to the new radius and type
tokens; error pill uses semantic danger tint; keep live regions and reduced-motion paths.

**Result (`disease/[id]`)** — the money screen; verdict-first: photo, then `display`-size
disease name, crop + calibrated confidence as a Pill, then grouped sections (Symptoms,
Treatment, Prevention, Sources) as `ListGroup`s; primary action "Log this spray"; uncertain and
rejected states get equal design care (they build trust) — plain-language explanation + retake
coaching.

**History** — already closest to the target (flat large title, search, chips, buckets); migrate
to kit components, rows into `ListGroup`s, severity pills to `Pill`; keep both empty states.

**Sprays (new tab)** — list of `ListGroup` rows (product, crop, applied date) with the
harvest-safety countdown as the row's status Pill (danger while waiting, success when clear);
prominent primary Button "Log a spray"; keep the existing log form, retokenized.

**Insights** — keep structure (period segmented control, health score, per-crop breakdown,
actions); the health-score card is the one place `display` numerals belong; charts/bars in
brand green only, neutral everything else.

**Alerts** — retokenize; severity Pills; each alert keeps its action row ("Log a spray",
"Dismiss").

**Onboarding** — currently four slides with four unrelated gradient worlds (green → blue →
stone → purple). One brand world: paper-neutral ground, Flora + one accent illustration per
slide, green progress dots, `title`/`body` type, primary Button. Variation comes from the
illustration, never the palette.

**Auth** — retokenize with kit inputs/buttons; remove the Google button until the adapter is
implemented (it throws `not-implemented` today — a dead button is a trust hole).

## 8. Motion spec

- **Feedback, never ambience.** Motion responds to a touch or a state change. Nothing on screen
  moves by itself: no pulsing badge loops (the bell badge currently scales 1↔1.45 forever), no
  auto-rotating tips, no idle mascot float.
- Press: scale 0.97, spring (keep `PressableScale`). Screen transitions: expo-router defaults.
  Tab change: 150ms fill/color crossfade. Sheets: one spring (damping ~26, stiffness ~300).
  List entrance: keep `Stagger` but cap at 3 children and 250ms total; no per-card delays above
  the fold beyond that.
- The scan sweep during analysis stays — it's feedback.
- Every animation checks `useReducedMotion` and resolves to a static end-state.

## 9. Writing spec

- Sentence case everywhere. No exclamation marks. Verbs on buttons ("Scan a leaf", "Log this
  spray", "Get a second opinion") — never "OK"/"Submit".
- Grade-4 reading level in English; every string written knowing it will be machine-translated
  to Twi and read aloud by TTS someday — short sentences, no idioms, no jargon ("phytosanitary"
  never; "spray" yes).
- Numbers carry units the farmer uses (per 15L knapsack tank, days until harvest).
- Errors: what happened + what to do next ("Too dark. Move into the light and try again.") — no
  apologies, no error codes.

## 10. Verification — the definition of done

1. `npm run check` passes: typecheck, lint (including the new font-literal rule at zero
   violations), all tests, contrast test with the new palette in both themes.
2. Grep gates: `grep -rn "fontSize:" src/app src/features` → zero hits;
   `fontFamily:` outside `core/` → zero; `borderRadius: [0-9]` literals outside `core/` → zero
   (token references only).
3. Screenshot pass on a 720×1600 Android profile: every screen in **light and dark**, **English
   and Twi**, with reduced motion on. Twi must not truncate mid-word anywhere.
4. Accessibility sweep: TalkBack order sane on Home, Scan, Result; all targets ≥ 44px.
5. Airplane-mode pass: scan → result → history → sprays → alerts all fully usable offline.
6. The app boots to the new Home with zero console warnings.

## 11. Process — phased PRs, each independently shippable

- **PR 1 — Tokens + kit + lint rule.** New `tokens.ts`, rebuilt `core/ui`, lint rules land
  *disabled-as-warn*; contrast test extended and green.
- **PR 2 — Migration.** Screen-by-screen move onto the kit (Home, History, Insights, Result,
  Alerts, Sprays, Auth, Onboarding); flip lint rules to `error`; delete dead styles.
- **PR 3 — Navigation.** Five-slot tab bar with center scan modal, header grammar, Settings
  screen, drawer deletion, back-contract relocation.
- **PR 4 — Motion + polish diet.** Badge → static count, tip rotation → on-focus, mascot
  stilled, onboarding repalette, skeletons for weather/insights, app name fixed ("Crop Care",
  not "Crop Care Next") in `app.json`.

Each PR ends with §10's gates green. Do not start PR n+1 with PR n's gates red.

---

*Context for the executor: `main` is the farmer-ready branch; `commercial-v1` carries PLAN.md
(the commercial build spec). If executing on `commercial-v1`, this brief is the design chapter
PLAN.md defers to; if on `main`, it stands alone. When this brief and PLAN.md conflict on
non-design matters, PLAN.md wins.*
