# Crop Care — Commercial Build Specification

> This is the single source of truth for the phased build. It is written to be executed by a coding agent with **no access to the conversation that produced it**. Where it says a thing EXISTS, it exists in this repo today; where it says NEEDS TRAINING or greenfield, it does not. Do not hardcode values that live in `calibration.json`. Do not break offline operation. Screens reach services only through `getServices()` — never import a provider SDK in a screen.

## 0. Baseline: what exists today (read before Phase 1)

Crop Care is an Expo-managed (Continuous Native Generation) React Native app. Confirmed stack and seams the plan builds on:

- **Runtime:** Expo SDK 54, React Native 0.81.5, React 19, expo-router 6, TypeScript strict. Managed workflow (config plugins); `android/` is prebuild output, no `ios/` yet, no `eas.json`. Requires a dev/custom build (native TFLite module) — not Expo Go.
- **Architecture:** ports-and-adapters. Every external capability is an interface under `src/services/**` wired in `src/services/registry.ts` via `initServices()`. This is the seam every new/hosted capability plugs into.
- **Tier 1 inference (EXISTS):** `react-native-fast-tflite` runs an 8-file cascade — `router` → per-crop specialist, with `cocoa` and `maize` as 2-seed averaged ensembles. Driver: `src/services/diagnosis/adapters/OnDeviceTFLiteAdapter.ts`. Manifest / source of truth: `src/services/diagnosis/calibration.json` (typed by `src/services/diagnosis/models.ts`). Math (argmax/softmax/temperature/ensemble): `src/services/diagnosis/math.ts`. Preprocess: `src/features/scan/preprocess.ts`. All 8 models are **bundled** via static `require()` in `models.ts`; `MODEL_VERSION = 'cascade-v2'`.
- **Domain contract (EXISTS, forward-designed):** `src/core/types/index.ts` — `DiagnosisResult { status, detections[], reason?, routerConfidence? }`, `Detection { crop, disease, confidence, bbox? }`, `DiagnosisStatus = 'ok'|'uncertain'|'rejected'|'error'`, `Scan`, `EnvironmentContext`, `TreatmentPlan`, `Session`. `bbox` exists but is never populated today.
- **Storage (EXISTS):** SQLite `cropcare.db` (WAL) with a single owner-scoped `scans` table — `src/lib/db/index.ts`. Migrations are ad-hoc (`CREATE TABLE IF NOT EXISTS` + try/catch `ALTER`); **no versioned migration framework**. Photos persisted to `documentDirectory/scans/<id>.jpg` (`src/lib/photos.ts`). Prefs in Zustand+AsyncStorage (`src/core/store/appStore.ts`). Session tokens AES-encrypted (`src/lib/supabase.ts`).
- **Backend (EXISTS):** Supabase optional. `scans` table (RLS, sync) and `contributions` table + private storage bucket (opt-in flywheel) already migrated (`supabase/migrations/0001_*`, `0002_*`). One edge function `solve` (`supabase/functions/solve/index.ts`) calls Gemini (`gemini-2.5-flash`) to reorder/simplify/translate a **vetted KB entry** — it never invents treatment. Sync: `SupabaseSyncAdapter` push-then-pull by client UUID; **no updated_at / tombstones / conflict resolution**.
- **Knowledge base (EXISTS):** `src/services/diagnosis/knowledge.json`, keyed `<crop>-<disease>`, 5 crops / 18 diseases, cited (CABI, CRIG, COCOBOD, IITA, CSIR-CRI, EPPO). Display join: `src/features/diagnosis/content.ts`.
- **Auth (EXISTS):** Supabase email/password + anonymous (anonymous used only for contribution). Guest-first; guests never sync. `src/services/auth/adapters/SupabaseAuthAdapter.ts`, `src/features/auth/AuthProvider.tsx`.
- **Crash (EXISTS):** Sentry behind `src/lib/crash.ts`; DSN empty today (console reporter).
- **Analytics (STUB):** `LocalAnalyticsAdapter` — in-memory 100-event ring buffer, no network. Events already fired: `app_opened`, `onboarding_completed`, `scan_started|blocked|failed|succeeded`, `diagnosis_viewed|shared`, `feedback_submitted`, `signed_in|up|out`, `language_changed`, `screen_view`.
- **Consent/flywheel (EXISTS):** `contributeData` off by default; `CloudFeedbackAdapter` uploads a resized image + prediction row to `contributions` only with consent. Inline opt-in on the result screen.
- **Monetization seams (INTERFACE-ONLY):** `EntitlementService` with `Feature = 'full-plant-scan'|'multi-disease'|'cloud-diagnosis'|'unlimited-history'` (adapter `LocalFreeTierAdapter` → all false). `PaymentService` interface only (comment: "Mobile-money-first Paystack/Flutterwave later"). `premium.tsx` is a placeholder paywall. `TranslationService`, `MarketService` interfaces exist, unwired.
- **Enrichment (EXISTS):** `OpenMeteoAdapter` weather (no key), season derived from month, alerts derivation (`src/features/alerts`), insights (`src/features/insights`). Default location Kumasi/KNUST.
- **Known gaps this plan closes:** no connectivity detection (try/catch fallback only); no durable job queue / backoff; treatment results never cached (Gemini hit on every result open); model download-on-demand is greenfield (`config.modelBundleDir` is dead); `config.apiBaseUrl` is dead; `calibratedConfidence` capability flag is wrongly `false` (code does calibrate); on-device OOD is only the router `"Other"` class.

**Global ground rules for every phase**
1. Never regress offline: Tier 1 diagnosis, history, treatment (cached or KB), spray logs, and cached forecasts/directory must work in airplane mode.
2. Never hardcode model constants — read `calibration.json` (extend it, don't fork it).
3. All new external capability is an adapter wired in `registry.ts`; screens use `getServices()`.
4. Android-first (owner's target devices). Keep iOS buildable (shared code) but validate on Android each phase.
5. No PII in analytics events. Image upload is consent-gated, always.
6. Every phase ends in a runnable, installable app.

---

## 1. Product Spec — farmer-first feature map

### 1.1 The commercial farmer's season (jobs to be done)
A commercial maize/cassava/cocoa/cashew/tomato grower's recurring jobs across a season:
1. **Diagnose** — "what is wrong with this plant?" fast, in the field, offline.
2. **Decide treatment** — "what do I apply, at what dose, and is it safe/worth it right now?"
3. **Confirm the hard cases** — "the phone wasn't sure; get me a better answer."
4. **Act and record** — "log the spray so I know what I used, when I can re-enter/harvest, and what to do next time."
5. **Stay ahead** — "warn me before an outbreak given the weather and what's around."
6. **Source inputs** — "where do I buy the right, approved product near me?"
7. **Keep records** — "show my season history for my own review, a buyer, or a loan."

### 1.2 JTBD ranked (value-to-farmer × build cost)
| JTBD | Value | Build cost | Verdict |
|---|---|---|---|
| Diagnosis (Tier 1, offline) | ★★★★★ | Low (EXISTS) | **v1 core** |
| Treatment guidance (KB+LLM, cached) | ★★★★★ | Low–Med (EXISTS, add cache) | **v1 core** |
| Second opinion (Tier 2, queued) | ★★★★☆ | High | **v1 core** |
| Model download on crop-select | ★★★★☆ | Med | **v1 core** |
| History + optional sync | ★★★★☆ | Low (EXISTS) | **v1 core** |
| Consented data flywheel | ★★★☆☆ (★★★★★ to *us*) | Low (EXISTS, extend) | **v1 core** |
| Spray & treatment logs + reminders | ★★★★☆ | Med | **v1 (owner-selected)** |
| Disease-risk forecasting | ★★★★☆ | Med | **v1 (owner-selected)** |
| Input-sourcing directory | ★★★☆☆ | Med (needs partner data) | **v1 (owner-selected)** |
| Plot/field records + crop calendar | ★★★☆☆ | Med–High | **Deferred** |
| Marketplace / price data | ★★★☆☆ | High (ops-heavy) | **Deferred (interface exists)** |
| Extension-officer / multi-farmer console | ★★★☆☆ | High | **Deferred** |

### 1.3 Monetization hooks (design for adoption first; keep free tier fully useful)
Map premium gates to the existing `EntitlementService.Feature` enum; **launch everything free**, enforce gates only when payments go live (a later phase). Hooks:
- `cloud-diagnosis` — automatic/priority Tier-2 second opinions (free tier: manual + rate-limited).
- `full-plant-scan` / `multi-disease` — unlocked when the whole-plant model ships server-side (NEEDS TRAINING).
- `unlimited-history` — free tier keeps full local history; premium adds cross-device cloud history + export (PDF season report).
- Input-sourcing directory → future **agro-dealer placement / lead** revenue (not a farmer paywall).
Do **not** gate core diagnosis or treatment. Payments rail (Paystack/Flutterwave mobile money) is designed-for, built later.

### 1.4 User stories & acceptance criteria (features that made the cut)

Format: **As a … I want … so that …**, followed by testable acceptance criteria (AC).

**F1 — On-device diagnosis (Tier 1)** *(EXISTS; hardened in Phase 1)*
- As a farmer, I want a diagnosis from one photo without internet, so that I get an answer in the field.
- AC1: With no network, capturing a clear single-leaf photo of a supported crop returns a `status:'ok'` detection with a crop, disease, and calibrated confidence in ≤ 3 s on a mid-range device after warmup.
- AC2: A photo the router scores as `Other` yields `status:'rejected'` and the "couldn't identify" state — never a fabricated disease.
- AC3: Router confidence < `router_confidence_threshold` (0.7) or specialist < `specialist_confidence_threshold` (0.5) yields `status:'uncertain'` with a reason, and prompts a second opinion (F3).
- AC4: `DiagnosisService.capabilities.calibratedConfidence` reflects reality (`true` for the on-device adapter, which applies temperature scaling).

**F2 — Treatment guidance, cached** *(EXISTS; add caching in Phase 1)*
- As a farmer, I want clear, local-language-ready steps and prevention, so that I know what to do and can re-read it offline.
- AC1: Opening a diagnosis shows summary, steps, prevention, and sources from the KB, weather-nudged.
- AC2: The treatment plan is persisted to the scan record on first fetch; re-opening the same scan offline shows the same plan with **zero** network calls.
- AC3: When online and the `solve` function is reachable, the plan is the LLM-refined version; when not, the offline KB version renders and the farmer sees no error.
- AC4: The LLM never introduces a chemical/dose not present in the KB entry (enforced server-side; verified by contract test on the function response schema).

**F3 — Second opinion (Tier 2, queued offline)** *(cloud adapter greenfield; stubbed in Phase 1, real in Phase 3)*
- As a farmer, I want an uncertain or important scan reviewed by the better hosted model, so that I can trust the answer for costly decisions.
- AC1: On `uncertain`/`rejected`, the result screen offers "Get a second opinion." Tapping it, offline, enqueues the scan and shows "Queued — we'll review this when you're back online."
- AC2: When connectivity returns (or app foreground), the queue drains automatically; the farmer receives a local notification "Your {crop} scan has an updated result."
- AC3: Opening the reviewed scan shows the Tier-2 result with a **Reviewed** badge; if Tier 2 agrees with Tier 1 the badge reads **Confirmed**; reconciliation copy per §2.6.
- AC4: The queue is durable across app restarts, retries with backoff, and never double-submits the same scan (idempotent by scan id).
- AC5: A second opinion is submitted with image only when `contributeData` consent is on **or** the user explicitly consents at submission; otherwise prediction-metadata only.

**F4 — History & optional cross-device sync** *(EXISTS; add tombstones/updated_at in Phase 3)*
- As a farmer, I want my past scans saved and (optionally) backed up, so that I keep records and can switch phones.
- AC1: Guests see full local history offline forever, with thumbnails, search, and date buckets.
- AC2: Signing in migrates guest scans to the account and syncs both directions; a scan created on device A appears on device B after sync.
- AC3: Deleting a scan on one device removes it from the account and other devices (tombstone), not just locally.

**F5 — Consented data flywheel** *(EXISTS; extended in Phase 3)*
- As the product team, we want consented field images + predictions + outcomes retained, so that we can train the better model.
- AC1: With consent off (default), no image or prediction leaves the device.
- AC2: With consent on, each scan uploads a compressed image + a `contributions` row tagged with `model_version` and `app_version`, RLS-scoped to the (possibly anonymous) uid.
- AC3: Every Tier-2 submission (regardless of the general flywheel toggle, subject to its own consent) is retained server-side as a labeled training candidate with the Tier-1 vs Tier-2 verdict.
- AC4: A farmer can turn consent off and request deletion of their contributions (Open Question §6 on retention policy).

**F6 — Crop selection & on-demand model download** *(greenfield; Phase 2)*
- As a farmer, I want the app to work immediately for my crops without a huge download, so that install is fast and my data isn't wasted.
- AC1: Fresh install diagnoses **maize** offline with no downloads (maize ensemble bundled in the APK).
- AC2: At onboarding I pick my crops; each non-maize crop downloads its model(s) over the model service, with progress, resumable, and checksum-verified.
- AC3: After a crop's model is present, diagnosis for that crop works fully offline.
- AC4: A corrupted/incomplete download is rejected (checksum fail) and retried; it never loads a bad model.
- AC5: When a newer model version is published (including a newer maize), the app fetches it OTA and switches atomically; the old one is used until the new one is verified.

**F7 — Capture quality coaching** *(EXISTS; enhanced in Phase 1)*
- As a farmer, I want to be told when a photo is too dark/blurry or too far, so that I get a usable diagnosis the first time.
- AC1: Dark (`meanLuma < 35`) or blurry (`sharpness < 25`) frames are blocked pre-diagnosis with specific coaching.
- AC2: For whole-plant shots, the app coaches "get closer to one affected leaf" until Tier 2 whole-plant support ships (bridges the known field-photo weakness).

**F8 — Spray & treatment logs + reminders** *(greenfield; Phase 4)*
- As a farmer, I want to log what I sprayed and when, so that I respect re-entry/harvest intervals and remember what worked.
- AC1: From a diagnosis I can "Log treatment" pre-filled with crop/disease/date; I add product, active ingredient, dose, and area.
- AC2: If the product has a re-entry (REI) or pre-harvest interval (PHI), the app computes and shows the safe re-entry and earliest-harvest dates and schedules a local reminder.
- AC3: Logs appear in history and are searchable; each log optionally links to its originating scan.
- AC4: Logs sync when signed in and are available offline.

**F9 — Disease-risk forecasting** *(greenfield; Phase 5)*
- As a farmer, I want early warnings before an outbreak, so that I can spray preventively and protect yield.
- AC1: Given my location, season, recent local weather, and my recent scans/community signals, the app raises per-crop risk alerts (e.g., "High late-blight risk for tomato this week") with a prevention deep-link.
- AC2: Alerts render from cached weather when offline (no crash, clearly marked "as of <time>").
- AC3: Tapping an alert opens the relevant prevention guidance (KB) and, if relevant, the input directory (F10).
- AC4: Risk logic is transparent and rule-based at launch (documented thresholds), not a black box.

**F10 — Input-sourcing directory** *(greenfield; Phase 6)*
- As a farmer, I want to find the right, approved product and a nearby dealer, so that I can act on the diagnosis.
- AC1: A diagnosis links to approved products for that crop/disease (mapped from the KB active ingredients) and dealers who stock them.
- AC2: The directory is cached for offline browse; contact actions are tap-to-call, WhatsApp, and map/directions.
- AC3: Only agronomist-approved products for Ghana are shown; each entry cites its source/approval.
- AC4: No product is recommended for a `healthy`/`unknown` result.

---

## 2. Model capability contract

Both tiers implement the **same** `DiagnosisService` port so routing and reconciliation are uniform. Types below are TypeScript (extending existing types where noted) and JSON Schemas for the wire.

### 2.1 Shared result contract (EXISTS — extend, don't replace)
```ts
// src/core/types/index.ts (existing; additive fields marked NEW)
type DiagnosisStatus = 'ok' | 'uncertain' | 'rejected' | 'error';
interface BBox { x: number; y: number; width: number; height: number } // normalized 0..1
interface Detection {
  crop: string;               // canonical router label, e.g. 'Maize'
  disease: string;            // specialist class label, e.g. 'northern_leaf_blight'
  confidence: number;         // 0..1 calibrated
  bbox?: BBox;                // NEW-USE: populated only by whole-plant Tier 2
  severity?: 'low'|'moderate'|'high'; // NEW: Tier 2 severity grading (optional)
}
interface DiagnosisResult {
  status: DiagnosisStatus;
  detections: Detection[];    // multi-disease/whole-plant additive
  reason?: string;            // 'other' | 'low-router-confidence' | 'low-specialist-confidence' | 'inference-failed' | ...
  routerConfidence?: number;
  tier: 'on-device' | 'cloud';         // NEW: which tier produced this
  modelVersion: string;                // NEW: e.g. 'cascade-v2' or 'cloud-2026.07'
}
```

### 2.2 Tier 1 — on-device (EXISTS)
- **Port:** `DiagnosisService.diagnose({ uri }) => Promise<DiagnosisResult>` with `capabilities { offline:true, fullOOD:false, calibratedConfidence:true /* FIX flag */ }` and `warmup()`.
- **Manifest (source of truth):** `calibration.json` — `input_range:"[0,1] float32 RGB"`, `router_confidence_threshold:0.7`, `specialist_confidence_threshold:0.5`, `other_class_label:"Other"`, per-model `{ tflite_file, temperature, class_names, input_size }`, `ensembles { cocoa:[…], maize:[…] }`.
- **Routing rules (implemented in `OnDeviceTFLiteAdapter`):**
  1. Preprocess → run router → temperature-calibrate → argmax.
  2. `crop === 'Other'` → `{status:'rejected', reason:'other'}`.
  3. router conf < 0.7 → `{status:'uncertain', reason:'low-router-confidence'}`.
  4. Else run specialist (ensemble = run all members, average calibrated probs, argmax).
  5. specialist conf < 0.5 → `{status:'uncertain', reason:'low-specialist-confidence'}` else `{status:'ok'}`.
  6. Throw → `{status:'error', reason:'inference-failed'}` + `crash.captureException`.
- **Capability:** EXISTS. **Fix in Phase 1:** set `calibratedConfidence:true`; keep `fullOOD:false` (router `Other` is the only on-device OOD gate; the Mahalanobis gate is Tier 2).

### 2.3 Tier 2 — hosted (greenfield; STUB in Phase 1, REAL in Phase 3)
Same port, different adapter (`CloudDiagnosisAdapter`), `capabilities { offline:false, fullOOD:true, calibratedConfidence:true }`. It does not run inline; it is invoked by the **scan queue** (§3.4).

**HTTP contract (client → Supabase Edge Function `diagnose-cloud` → container):**
```jsonc
// POST {supabaseUrl}/functions/v1/diagnose-cloud   (bearer: supabase session/anon)
// Request
{
  "scanId": "uuid",
  "image": "<base64 jpeg, <=1024px long edge>",
  "tier1": { "crop": "Maize", "disease": "northern_leaf_blight", "confidence": 0.42, "status": "uncertain" },
  "context": { "latitude": 6.68, "longitude": -1.62, "season": "rainy" },
  "consentTraining": true,
  "modelVersionClient": "cascade-v2"
}
// Response 200
{
  "scanId": "uuid",
  "result": {                       // shape = DiagnosisResult, tier:'cloud'
    "status": "ok",
    "tier": "cloud",
    "modelVersion": "cloud-2026.07",
    "detections": [
      { "crop": "Maize", "disease": "northern_leaf_blight", "confidence": 0.94,
        "bbox": { "x":0.31,"y":0.22,"width":0.4,"height":0.5 }, "severity": "moderate" }
    ]
  },
  "processedAt": "2026-07-21T10:00:00Z"
}
// Response 202 (async/long job): { "scanId":"uuid", "jobId":"...", "status":"processing" }
// Errors: 400 bad-image | 401 unauth | 413 too-large | 429 rate-limited | 503 model-unavailable
```
At launch the container runs the **existing cascade server-side** (identical logic to Tier 1, no bbox/severity). The whole-plant model (§2.5) later replaces the container's model **without any app change** — the contract already carries `bbox`/`severity`.

### 2.4 Tier-routing rules (client)
```ts
// Decide if/when a scan goes to Tier 2. Config-driven; defaults below.
const routing = {
  autoQueueOnUncertain: true,   // uncertain/rejected → auto-queue if user has cloud enabled
  autoQueueSoftBand: 0.6,       // status:'ok' but confidence < 0.6 → offer (premium: auto) second opinion
  manualAlwaysAllowed: true,    // "Get a second opinion" button always available
  freeTierDailyCloudLimit: 5,   // rate-limit free-tier auto+manual submissions/day
};
```
- **Every scan runs Tier 1 first** (instant, offline). Tier 2 is never on the critical path.
- Enqueue triggers: (a) `uncertain`/`rejected` + cloud-enabled; (b) `ok` with confidence in the soft band → *offer* (premium: auto); (c) explicit user tap.
- Free tier: manual second opinions rate-limited (`freeTierDailyCloudLimit`); premium (`cloud-diagnosis`): auto + priority + no limit.

### 2.5 Offline queue behavior (contract)
See §3.4 for storage. Behavior contract:
- **Durable**: survives restart (SQLite table, not memory).
- **Idempotent**: keyed by `scanId`; re-drain never double-submits a `done` item.
- **Backoff**: attempts with exponential backoff + jitter (e.g., 30s, 2m, 10m, 1h, cap 6h); `next_attempt_at` gates retries.
- **Drain triggers**: connectivity regained (§3.3), app foreground, and after each new scan.
- **Consent-aware**: image is included only under consent; otherwise metadata-only submission (degraded accuracy, still allowed).
- **Terminal states**: `done` (result applied) or `failed` after N attempts (surface "couldn't get a second opinion — try again").

### 2.6 Reconciliation rule (Tier 2 disagrees with Tier 1) — exact farmer-facing behavior
Tier 2 is **authoritative** (better model). On result arrival:
| Case | Record | Displayed diagnosis | Badge | Notification copy |
|---|---|---|---|---|
| Tier 2 agrees (same crop+disease) | store both; `display_source='tier2'` | Tier 2 (higher confidence) | **Confirmed** ✓ | "Good news — your {crop} diagnosis is confirmed." |
| Tier 2 disagrees | store both; `display_source='tier2'` | Tier 2 result replaces Tier 1 | **Reviewed** ↻ | "Your {crop} scan has an updated result." |
| Tier 2 also uncertain | store both; keep Tier 1 visible | Tier 1 + "inconclusive — consider an expert" | **Inconclusive** ? | "We reviewed your {crop} scan but it's still unclear." |
| Tier 2 error/unreachable | leave Tier 1; item stays queued/failed | Tier 1 unchanged | none | (no notification until success) |

- The result screen, when `display_source='tier2'`, shows a small, non-alarming line: *"Updated after expert-model review."* Tapping "What changed?" reveals the previous on-device guess (before → after). Never silently discard the Tier-1 record — both are kept for the flywheel and for farmer trust.

### 2.7 Capability inventory
| Capability | Status | Notes |
|---|---|---|
| Router + 5-crop specialist cascade, calibrated, ensembles | **EXISTS** | `cascade-v2` |
| On-device OOD via router `Other` | **EXISTS** | partial (no Mahalanobis) |
| Treatment KB + LLM refinement (grounded) | **EXISTS** | add caching |
| Cloud tier serving existing cascade | **NEEDS BUILD (infra, not training)** | Phase 3 container |
| INT8 / weight-quantized models for OTA download | **NEEDS TRAINING/EXPORT** | §2.8 |
| Whole-plant detect-then-classify (bbox, multi-disease) | **NEEDS TRAINING** | §2.9 |
| Severity grading | **NEEDS TRAINING** | §2.10 |
| Full OOD (Mahalanobis/energy) gate | **NEEDS TRAINING** | Tier-2 only, §2.11 |

### 2.8 NEEDS TRAINING/EXPORT — quantized models for OTA delivery + INT8-vs-Float16 evaluation
**Why:** specialist models are downloaded on metered data; smaller is materially better. Current Float16 ≈ 8.35 MB each (~66.8 MB all-8).
- **Data:** the existing per-crop training set; a **representative calibration subset** (~300–500 images/crop spanning classes/lighting) for post-training quantization.
- **Approach & recommendation:** produce, per model, both **(a) weight-only/dynamic-range INT8** (≈2× smaller, **float32 I/O unchanged**, so `preprocess.ts` is untouched — lowest risk) and **(b) full-integer INT8** (int8 I/O; needs input quantization in preprocessing; ≈4× smaller, fastest). **Adopt (a) as default; ship (b) per-model only where it passes the accuracy gate and size/latency wins justify the preprocessing branch.** Keep Float16 as the per-model fallback.
- **Eval criteria (gate):** on each model's held-out test set, quantized top-1 accuracy must be within **≤ 1.0 pp absolute** of Float16, and calibration (ECE) must not worsen by > 0.02; else fall back to Float16 for that model. Record chosen variant + size + accuracy per model in the remote manifest.
- **Stub behavior until done:** ship Float16 everywhere (as today); the model service treats format as a manifest field, so switching a model to INT8 later is a manifest+asset change, no app change.

### 2.9 NEEDS TRAINING — whole-plant detect-then-classify (the core field-photo fix)
**Why:** farmers shoot whole plants; the current pipeline square-resizes the whole frame and emits one top-1, which is the structural cause of field-photo weakness. Runs **Tier 2 only** at launch (server), swapped into the container with no app change.
- **Data:** whole-plant field images with **bounding-box + disease labels** (leaf/region level), multi-disease per image; sourced primarily from the **consented flywheel** (`contributions`) plus targeted field collection. Target: enough boxed images per crop/disease for a detector (thousands/crop; start with the flywheel and augment).
- **Architecture:** a lightweight detector (e.g., YOLO-family or RT-DETR) proposes affected regions → each region classified by the existing per-crop specialist (reuse `cascade-v2` heads) → aggregate to `detections[]` with `bbox` + per-region confidence; optional whole-image context head. Server-side (container), GPU or CPU acceptable at launch volume.
- **Eval criteria:** detection mAP@0.5 per crop; end-to-end top-1 disease accuracy on held-out **whole-plant** test set must beat the current single-crop pipeline on the same field set by a meaningful margin (target ≥ +10 pp); no regression on single-leaf inputs.
- **Stub behavior until done:** container returns the existing single-detection cascade result (no bbox); app coaches "get closer to one affected leaf" for whole-plant framings (F7 AC2). `full-plant-scan`/`multi-disease` entitlements stay locked.

### 2.10 NEEDS TRAINING — severity grading
- **Data:** consented images labeled by an agronomist with a severity scale (low/moderate/high or % leaf area affected) per disease.
- **Architecture:** severity head on the detector/classifier (ordinal regression or 3-class), per disease. Server-side.
- **Eval:** ordinal accuracy / MAE vs agronomist labels; inter-rater agreement baseline.
- **Stub:** `severity` omitted; UI hides the severity chip when absent.

### 2.11 NEEDS TRAINING — full OOD gate (Tier 2)
- **Data:** in-distribution feature stats from training embeddings + OOD negatives (faces, screens, soil, other plants).
- **Architecture:** Mahalanobis/energy score on penultimate features server-side; threshold tuned for target FPR.
- **Eval:** AUROC on OOD vs in-dist; target FPR@95%TPR.
- **Stub:** rely on router `Other`; `capabilities.fullOOD=false` on device, `true` on cloud once shipped.

---

## 3. Technical architecture

### 3.1 Decision log (choice → reason)
| Area | Choice | Reason |
|---|---|---|
| Branch & assets | New branch `commercial-v1` off `main`; delete `ui-3d` + its 3D assets; build UI from scratch | Owner wants a demonstrably better product with a fresh identity; 3D assets were subpar; `main` is the clean farmer-ready base |
| App framework | Keep Expo SDK 54 managed + CNG | Already here; config-plugin native modules; fastest path to OTA + EAS |
| Build/release | Adopt **EAS Build + EAS Update** (add `eas.json`) | Reproducible signed builds + JS OTA; no CI native infra to own |
| Routing | Keep expo-router | Already the app's navigation; file-based |
| Local DB | Keep expo-sqlite; add a **versioned migration runner** (`PRAGMA user_version`) | Single source of truth already; ad-hoc ALTER is unsafe at scale |
| State | Keep Zustand (prefs) + React Query (async) + SQLite-as-store | Proven in-app; no new paradigm |
| Connectivity | Add **`expo-network`** (state + listener) | Expo-native, no extra native config; enables queue drain + true offline UX |
| Job/queue | **SQLite-backed durable queue** + backoff, drained on connectivity/foreground | Survives restart; no server queue needed for v1; matches offline-first |
| Local notifications | **`expo-notifications`** (local) for Tier-2 results & spray reminders | On-device scheduling; no push infra for v1 |
| Push (later) | Expo Push + edge webhook (Phase 3+ optional) | Needed only for results while app fully closed |
| Tier-2 host | **Container (FastAPI/TF-Serving) on Cloud Run/Fly.io**, fronted by Supabase Edge Function `diagnose-cloud` | Scale-to-zero (cheap at low volume), keeps auth/data/rate-limit/training-enqueue in Supabase; model swap = redeploy, no app change |
| Training-data pipeline | Edge function writes consented image + Tier1/Tier2 verdict to `contributions` + `training_candidates` | First-class flywheel; reuses existing bucket + RLS pattern |
| Model delivery | **Remote manifest + on-demand download** to `documentDirectory/models`, checksum-verified, atomic swap; maize bundled | Small install, OTA-updatable models incl. maize; `calibration.json` becomes versioned/remote-augmented |
| Treatment | Keep `solve` edge fn (Gemini 2.5 Flash), **cache plan on scan row** | Grounded, cheap; caching kills repeat cost + enables offline re-read |
| Auth | Keep Supabase email/password + anonymous | Guest-first already; anonymous powers RLS-scoped contribution |
| Crash | Turn on Sentry (set DSN via EAS secret) | Already wired behind `crash.ts` |
| Analytics | Swap stub → **PostHog RN adapter** (no PII, offline queue) | Free/self-hostable, RN SDK, funnels; same `AnalyticsService` port |
| Entitlement | Add **server-verified entitlement adapter** (Supabase `profiles.premium`) | Move off `LocalFreeTierAdapter`; gate premium honestly |
| Payments | **Paystack/Flutterwave mobile money**, built in a later phase behind existing `PaymentService` | Ghana MoMo-first; adoption before monetization |
| i18n | Keep i18next; add Twi (`tw`) content first | Framework exists; content is the gap |
| Secrets | Server keys as Supabase function secrets; app uses only `EXPO_PUBLIC_*`; rotate the leaked `GEMINI_API_KEY` in local `.env` | Keys must never ship in the bundle |

### 3.2 Storage & sync design
**Versioned migrations:** introduce a migration runner keyed on `PRAGMA user_version`; each migration is an ordered SQL step. Replace the current try/catch ALTER. Migration 1 = current schema (idempotent adopt).

**`scans` table — additive columns (migration):**
`tier2_result_json TEXT`, `display_source TEXT DEFAULT 'tier1'`, `reviewed_at TEXT`, `treatment_json TEXT`, `treatment_cached_at TEXT`, `updated_at TEXT`, `deleted_at TEXT` (tombstone). Backfill `updated_at = created_at`.

**New tables:**
- `scan_queue (id PK, scan_id, image_uri, tier1_json, reason, status['queued'|'sent'|'done'|'failed'], attempts INT, next_attempt_at, created_at, updated_at)`
- `spray_logs (id PK, scan_id NULL, crop, disease NULL, product, active_ingredient, dose, unit, area, area_unit, applied_at, reentry_until NULL, phi_until NULL, notes, owner, synced, updated_at, deleted_at)`
- `input_products (id PK, crop, disease, product, active_ingredient, approval_source, dealer_json, cached_at)` — offline cache of the directory
- `risk_snapshots (id PK, crop, region, level, factors_json, valid_from, valid_to, created_at)` — persisted forecast alerts

**Supabase migrations (0003+):**
- `scans`: add `updated_at`, `deleted_at`, `tier2_result_json`, `display_source`; add trigger to maintain `updated_at`. Sync becomes **last-write-wins by `updated_at`** with tombstone propagation.
- `spray_logs` table (RLS own-row) for sync.
- `training_candidates` table (server-only writes from the edge function): links `contributions` image + tier1 + tier2 + agreement flag + reviewer label (nullable) for the training set.
- `profiles (user_id PK, premium bool, plan, valid_until)` for server entitlement.

**Sync engine changes (`SupabaseSyncAdapter`):** push dirty rows (incl. tombstones) with `updated_at`; pull rows where remote `updated_at` > local; resolve by newer `updated_at`; apply tombstones as deletes. Extend to `spray_logs`. Keep push-then-pull, add jittered retry.

### 3.3 Connectivity
Add a small `network` service (adapter over `expo-network`): `isOnline()`, `subscribe(cb)`. Wire a **queue drainer** that subscribes to connectivity + app foreground and calls `scanQueue.drain()` and `sync.syncNow()`. This replaces today's blind try/catch (which stays as a fallback).

### 3.4 Scan queue & notification flow
1. Enqueue on Tier-2 trigger (§2.4) → `scan_queue` row `queued`.
2. Drainer (connectivity/foreground/new-scan) picks due items (`status IN queued/failed AND next_attempt_at <= now`), POSTs to `diagnose-cloud`, marks `sent`.
3. On 200: apply reconciliation (§2.6) — update `scans` (tier2 fields, `display_source`, `reviewed_at`), mark queue `done`, fire **local notification**.
4. On 202 async: poll job (or receive push in a later phase) then apply as (3).
5. On error/timeout: increment `attempts`, set `next_attempt_at` via backoff; after N → `failed` (surface retry).
6. Tapping the notification deep-links to `/disease/[id]`.

### 3.5 Model download / versioning service (`ModelService`, new adapter)
- **Remote manifest** (`models/manifest.json` on Supabase Storage/CDN): per model `{ name, file, format:'float16'|'int8-dyn'|'int8-full', version, url, sha256, bytes, input_size, temperature, class_names }`. This **augments** `calibration.json`; the resolver merges bundled + downloaded.
- **Resolver:** prefer a verified downloaded copy in `documentDirectory/models/`; else bundled asset (maize); else "download required" state. Loads via `loadTensorflowModel(localUri)`.
- **Download:** `expo-file-system` `downloadAsync` (resumable), verify `sha256`, then **atomic rename** into place; never load an unverified file.
- **Versioning/OTA:** on launch (online), fetch manifest; if a model's remote `version` > local, download in background and swap atomically after verify; keep old until then. Bundled maize is replaceable this way.
- **Bundle change:** `models.ts` static `require()` keeps **only maize** (+ router); other crops removed from the bundle and delivered via the service. Router stays bundled (needed for every scan).

### 3.6 Tier-2 host architecture
- **Container:** FastAPI (or TF-Serving) loading the same models, exposing `/diagnose`. Deploy to Cloud Run/Fly.io (scale-to-zero). Auth: only the Supabase edge function may call it (shared secret / IAM).
- **Edge function `diagnose-cloud`:** authenticates the app request (session/anon), rate-limits (durable, per-uid — improve on the in-memory `solve` limiter), forwards image to the container, receives result, and — if consent — writes image to `contributions` bucket + a `training_candidates` row (tier1 vs tier2). Returns the `DiagnosisResult`.
- **Model swap:** replacing the container's model (existing cascade → whole-plant detector) is a redeploy; the response schema already carries `bbox`/`severity`. No app release required.

### 3.7 Auth, crash, analytics, consent (cross-cutting)
- **Auth:** unchanged surface; add `profiles` read for entitlement. Google sign-in stays out (currently `not-implemented`) — Open Question.
- **Crash:** set `EXPO_PUBLIC_SENTRY_DSN` via EAS secret; verify events flow.
- **Analytics:** `PostHogAnalyticsAdapter` implementing `AnalyticsService` (batched, offline-queued, no PII); keep `LocalAnalyticsAdapter` for dev. Preserve existing event names; add funnel events for scan→treatment→second-opinion and onboarding→first-scan.
- **Consent/flywheel:** keep default-off `contributeData`; add explicit per-submission consent for Tier-2 image; add a "delete my contributions" path (Open Question on policy).

---

## 4. UI/UX spec — new commercial design system

**Design intent:** modern and premium, but the camera→answer path is flat, fast, high-contrast, one-handed, minimal taps. Motion/polish live in splash, onboarding, transitions, and empty states — never between the shutter and the result. The visual identity is built **from scratch** — no assets are carried over from `ui-3d`; any polish (illustrations, motion, empty-state art) is newly designed and lightweight.

### 4.1 Design principles
1. **Sun-legible:** WCAG AAA where feasible; large type; solid fills over subtle gradients on the core flow.
2. **Thumb-first:** primary actions in the bottom third; the shutter is the biggest target.
3. **≤ 2 taps to a diagnosis** from app open (home → shutter → result).
4. **Offline is a first-class state,** never an error; every screen has an offline treatment.
5. **Trust through transparency:** always show confidence, source citations, and Tier-1/Tier-2 provenance.

### 4.2 Design tokens
- **Color:** brand green `#14532D` (existing) as anchor. Define a semantic ramp: `surface`, `surfaceAlt`, `onSurface`, `primary`, `onPrimary`, `success`, `warning`(uncertain), `danger`(high severity), `info`(offline/queued). High-contrast light theme is default outdoors; dark theme supported. Status colors map to `DiagnosisStatus` (ok=success, uncertain=warning, rejected=neutral, error=danger).
- **Type:** Inter (already bundled). Scale: Display 32/40, H1 24/32, H2 20/28, Body 16/24, Caption 13/18. Minimum body 16 for field legibility.
- **Spacing:** 4-pt base (4/8/12/16/24/32/48). Screen padding 16; touch targets ≥ 48×48.
- **Elevation:** 3 levels; use borders + subtle shadow (shadows wash out in sun — pair with 1px border).
- **Iconography:** `lucide-react-native` (already used); crop icons from existing `CropIcon`.
- **Motion:** reanimated + moti (already present). Principles: entrances ≤ 300ms; the **result appears instantly** (no gate animation on diagnosis); use motion for reassurance (progress, queued state) not decoration on the hot path. Respect `useReducedMotion()` everywhere (pattern already in `splash3d`).

### 4.3 Core screens — purpose, states, navigation
For each: **Loading / Empty / Error / Offline** must be defined.

- **Splash (`/`)** — warms router model; brand moment. States: loading (warmup ≤ 7s cap). Offline: identical (on-device). Original lightweight brand animation (logo/wordmark, no 3D); respects reduced-motion with a static fallback.
- **Onboarding (`/onboarding`)** — value props + **crop selection** (drives model download F6) + consent primer. Empty: none. Offline: allow selection, defer downloads with a clear "will download on Wi-Fi/when online" note. Newly designed (illustration/photo-based, no 3D).
- **Home (`/home`)** — greeting, weather card, risk alerts (F9), big **Scan** CTA, recent scans. Loading: skeletons. Empty: "Take your first scan." Error: weather fails silently. Offline: cached weather marked "as of <time>," alerts from cache.
- **Scan (`/scan`)** — camera, torch, pinch-zoom, steadiness + quality coaching (F7), shutter, gallery. Loading: diagnosing spinner (≤ 20s timeout) — but keep it snappy. Error: quality block coaching / inference-error retry. Offline: fully functional. This screen is the product; keep it uncluttered.
- **Result (`/disease/[id]`)** — crop, disease, calibrated confidence bar, symptoms/treatment/prevention (cached), sources, read-aloud, share, feedback, contribute toggle, **Get second opinion** (F3), **Log treatment** (F8), **Find inputs** (F10), and Tier-2 provenance badge (§2.6). States: loading treatment (skeleton, then KB fallback), uncertain (warning banner + second-opinion CTA), rejected (couldn't-identify empty state + tips), queued/reviewed banners. Offline: cached treatment; second opinion queues.
- **History (`/history`)** — searchable, crop-filtered, date-bucketed scans + spray logs. Empty: onboarding nudge. Offline: full (local).
- **Insights (`/insights`)** — 7/30/90-day stats + derived actions. Offline: full (local).
- **Alerts (`/alerts`)** — risk forecasts (F9) + system notices. Offline: cached.
- **Spray log editor** (new) — pre-filled from a diagnosis; product/dose/area/date; computed REI/PHI + reminder. Offline: full (local, syncs later).
- **Input directory** (new, F10) — products+dealers for a diagnosis; tap-to-call/WhatsApp/map. Offline: cached list, contact actions still work.
- **Paywall (`/premium`)** — real benefit content mapped to entitlements; purchase disabled until payments phase (shows "coming soon" or free-at-launch messaging).
- **Auth, Help, About, Drawer** — as today; drawer hosts language, theme, consent, account.

### 4.4 Accessibility & localization
- Read-aloud (expo-speech) on result (exists). Large-text support. All strings via i18next; ship Twi (`tw`) content first. Numbers/dates localized. Contact actions and reminders phrased for low-literacy users (icons + short verbs).

---

## 5. Build phases

Each phase: **Goal · In-scope · Out-of-scope · Definition of Done (verifiable on device)**. Every phase leaves the app installable and offline-capable.

### Phase 0 — Foundation hardening & branch setup
- **Goal:** safe ground to build on; no user-visible feature change.
- **In-scope (branch first):** create branch `commercial-v1` off `main`; commit this `PLAN.md`; after confirming `main` builds, **delete the `ui-3d` branch (local + remote)** and its 3D assets (`src/features/splash3d/`, `assets/models3d/*.glb`, GLB/Lottie plumbing not needed) — `main` is untouched. Then: versioned SQLite migration runner (`PRAGMA user_version`), adopt current schema as migration 1; `expo-network` connectivity service + queue-drainer scaffold (no queue yet); `eas.json` (dev/preview/prod) + EAS Update; turn on Sentry via EAS secret; swap analytics to PostHog adapter (keep events); fix `DiagnosisService.calibratedConfidence=true`; remove dead `apiBaseUrl`/`modelBundleDir` or wire them; rotate leaked `GEMINI_API_KEY`.
- **Out-of-scope:** any diagnosis/UI feature, model download, Tier 2.
- **DoD:** work is on `commercial-v1` (off `main`); `ui-3d` no longer exists locally or on origin; `main` still builds and boots the scan flow; app builds via `eas build` (Android) and installs; migration runs clean on an upgraded DB with existing scans intact; Sentry receives a test error; PostHog receives `app_opened`; connectivity service reports state changes in a dev log; existing offline scan flow unchanged.

### Phase 1 — Core scan-to-diagnosis on the capability contract (Tier 2 STUBBED) + new UI core flow
- **Goal:** the commercial core loop — camera → on-device diagnosis → cached treatment — on the new design system, with Tier 2 stubbed.
- **In-scope:** new design tokens + core screens (Splash, Home, Scan, Result, History) per §4; treatment caching to `scans.treatment_json` (F2); confidence/status UX incl. uncertain/rejected/error states; `StubCloudAdapter` (returns a canned `tier:'cloud'` result after a delay) wired so the second-opinion **UI** exists end-to-end without a server; quality coaching enhancements (F7).
- **Out-of-scope:** real Tier 2, model download (all models still bundled), spray logs, forecasting, directory, payments.
- **DoD:** on a physical Android device, offline: capture a maize leaf → `ok` diagnosis with calibrated confidence in ≤ 3s post-warmup → treatment renders and is cached (re-open offline = zero network); an uncertain result surfaces "Get a second opinion" which returns the **stub** cloud result and shows the Reviewed/Confirmed badge + reconciliation copy; `math.test.ts` and new routing/reconciliation unit tests pass; `npm run lint` + `vitest` green.

### Phase 2 — Model delivery (bundled maize + on-demand download, INT8, OTA)
- **Goal:** small install, per-crop models on demand, OTA-updatable.
- **In-scope:** `ModelService` + remote `manifest.json`; resolver preferring verified downloaded models; checksum + atomic swap; reduce the APK bundle to maize (+router); crop-selection at onboarding triggers downloads (F6); INT8/weight-quantized exports adopted per the §2.8 accuracy gate (manifest records format); OTA version check + background update incl. maize.
- **Out-of-scope:** Tier 2 server, whole-plant model.
- **DoD:** fresh install diagnoses maize offline with no download; selecting cassava downloads + verifies its model, then diagnoses cassava offline; a checksum-mismatched file is rejected and retried, never loaded; bumping a model's manifest version causes a background OTA swap that takes effect next launch; install size measurably smaller than the all-bundled baseline.

### Phase 3 — Tier 2 hosted inference (REAL) + durable queue + notifications + flywheel
- **Goal:** real second opinions, queued offline, reconciled, with consented training capture.
- **In-scope:** container (existing cascade) on Cloud Run/Fly.io; `diagnose-cloud` edge function (auth, durable rate-limit, forward, consent-gated write to `contributions` + `training_candidates`); `CloudDiagnosisAdapter` replaces the stub; `scan_queue` table + drainer (connectivity/foreground/new-scan) + backoff; `expo-notifications` local notifications; reconciliation applied to `scans` (§2.6); sync upgraded with `updated_at`/tombstones (Supabase migration 0003).
- **Out-of-scope:** whole-plant/severity models (container still runs the existing cascade), push-while-closed, payments.
- **DoD:** offline, an uncertain scan queues ("we'll review when online"); on reconnect it drains, a local notification fires, and the scan updates with the correct badge/copy; a forced Tier-1≠Tier-2 case shows the "updated after review" path with before/after; killing the app mid-queue and relaunching still completes it exactly once; with consent on, a `training_candidates` row + image land in Supabase; with consent off, neither does; multi-device delete propagates via tombstone.

### Phase 4 — Spray & treatment logs + reminders
- **Goal:** farmers record applications and respect safety intervals.
- **In-scope:** `spray_logs` table + editor (pre-fill from diagnosis, F8); REI/PHI computation + local reminder scheduling; logs in History; sync (Supabase migration for `spray_logs`).
- **Out-of-scope:** plot/field model, input directory.
- **DoD:** log a treatment from a diagnosis; the app shows correct re-entry/harvest dates and schedules a reminder that fires; the log appears in History and (signed in) syncs to a second device; works offline and syncs later.

### Phase 5 — Disease-risk forecasting
- **Goal:** weather-driven early warnings.
- **In-scope:** rule-based per-crop risk engine over location+season+recent weather+recent scans (documented thresholds); `risk_snapshots` persistence; alerts surfaced on Home/Alerts with prevention deep-links (F9); offline from cache.
- **Out-of-scope:** ML forecasting, community/regional aggregation beyond local signals.
- **DoD:** with seeded weather/season, the documented thresholds produce a correct risk alert deep-linking to prevention; offline shows the last cached forecast marked with its timestamp; no crash when weather is unavailable.

### Phase 6 — Input-sourcing directory
- **Goal:** connect a diagnosis to approved products + nearby dealers.
- **In-scope:** directory data model (Supabase `input_products`/`dealers`, agronomist-approved, cited) + offline cache; result-screen "Find inputs" (F10) mapping KB active ingredients → products → dealers; tap-to-call/WhatsApp/map; no products for healthy/unknown.
- **Out-of-scope:** transactions/marketplace, dealer self-service portal.
- **DoD:** from a real diagnosis, relevant approved products + dealers show with sources; list browses offline; contact/map actions work; healthy result shows none.

### Phase 7 — Monetization hooks + polish + localization + iOS parity
- **Goal:** enforceable premium seams (still adoption-first) and shippable polish.
- **In-scope:** server-verified entitlement adapter (`profiles.premium`) gating `cloud-diagnosis`/`unlimited-history` (free tier remains fully useful); real paywall content; PostHog funnels; Twi localization content; iOS build validation; PDF season-report export (premium hook).
- **Out-of-scope (explicitly later):** live payments rail (Paystack/Flutterwave) — interface ready, wired in a subsequent phase once pricing is set; whole-plant/severity models (backend milestones, no app release).
- **DoD:** premium features gate on a server flag (flip a test account, gating changes without an app update); free tier unimpaired; at least Twi shipped end-to-end; iOS builds and runs the core loop.

**Backend-only milestones (no app release; slot after Phase 3):** train + deploy the whole-plant detect-then-classify model (§2.9) and severity grading (§2.10) into the container; unlock `full-plant-scan`/`multi-disease` entitlements via server flag.

---

## 6. Open questions (need owner input — do not silently resolve)

1. **Agronomist sign-off & liability.** Treatment doses need professional validation before commercial launch, and product recommendations (F10) carry liability. Who signs off, and what disclaimer/consent copy is required? (README already flags dose sign-off as pending.)
2. **Data governance & consent policy.** Retention period for consented images; deletion-on-request mechanics; whether Ghana/data-protection law requires a specific consent notice; can anonymous-contributor data be deleted without an account link?
3. **Pricing & what's premium.** Confirm the free/premium split (this plan keeps all core free and gates auto-second-opinion, cross-device history, export). What price, currency (GHS?), and interval? MoMo provider preference (Paystack vs Flutterwave)?
4. **Tier-2 unit economics.** Expected scans/day at launch to size Cloud Run vs Fly.io and per-call Gemini/inference budget; acceptable second-opinion latency target (seconds vs "when online").
5. **Target regions & languages.** Beyond Ghana/Twi — which countries/languages for v1 commercial? This affects KB scope, product approvals, and weather/region logic.
6. **Crop/disease scope expansion.** Commercial farmers may need crops/diseases beyond the current 5/18. Which, if any, are must-have for launch (drives new model training)?
7. **Whole-plant labeling capacity.** The whole-plant model (§2.9) needs boxed labels. Is there budget/people for agronomist labeling, or do we bootstrap purely from the flywheel first?
8. **Google/social sign-in.** Currently `not-implemented`. Needed for commercial onboarding, or is email + guest enough?
9. **Extension-officer / multi-farmer use.** Officers manage many farmers — is a lightweight "officer mode" (multiple farmer profiles) in scope soon, or firmly deferred?
10. **Push while app is closed.** Is local-notification-on-reconnect sufficient for v1, or is server push (Expo Push + edge webhook) required so results arrive when the app is fully closed?
