# Crop Care (mobile app)

Offline-first crop-disease diagnosis for smallholder farmers in Ghana. Scan a
leaf, get an on-device diagnosis, and receive context-aware treatment advice.
The trained model (an 8-model EfficientNetB0 cascade, every crop ≥90% on test)
is the brain; this app is the product around it.

> **Read `docs/` first.** `MODEL_CONTRACT.md`, `PRODUCT_CONTEXT.md`, and
> `ARCHITECTURE.md` capture the model contract, product vision, and the locked
> architecture decisions. They are the source of truth for how this app is built.

## Architecture in one line

**Ports & adapters.** Every external capability (inference, auth, sync,
solutions, weather, translation, payments…) sits behind a TypeScript interface in
`src/services`, wired through `src/services/registry.ts`. Features import the
registry, never a provider SDK. This keeps systems independent, removable, and
the backend swappable — the same modularity discipline that built the model.

## Stack

- Expo (React Native) + TypeScript (strict), expo-router. iOS + Android.
- On-device inference via TFLite (offline core); Supabase (abstracted) for
  accounts/sync/premium; local-first SQLite as the source of truth.
- State: TanStack Query + Zustand. i18n: i18next (Ghanaian languages).

## Project layout

```
docs/         Context + contracts (read these)
src/core/     types, config, i18n, design system
src/lib/      secure storage, local SQLite db, (api client)
src/services/ port interfaces + adapters (the only place providers are touched)
src/features/ onboarding, scan, diagnosis, history, care, enrichment, auth, account, premium
app/          expo-router routes (thin; compose features)
supabase/     migrations + edge functions (added in Phase 2/3)
```

## Run it

```bash
npm install
npx expo start        # JS-only screens work in Expo Go
```

On-device TFLite needs a **development build** (not Expo Go):

```bash
npx expo run:android      # or: eas build --profile development
```

## Build status

- **Phase 0 (scaffold & ops):** done — repo, docs, shared types, all service
  ports + registry, config, i18n, secure storage, local SQLite store, and the
  **pure cascade orchestration** (`src/features/scan/cascade/runCascade.ts`,
  ported from the model's `cascade.py`, fully testable with a fake runner).
- **Phase 1 (next):** camera capture → image-quality guard → `OnDeviceTFLiteAdapter`
  (implements `ModelRunner` over `react-native-fast-tflite`, feeds `runCascade`)
  → result screen → opt-in feedback. Needs: add `react-native-fast-tflite`, an
  image→tensor preprocessing step, the model bundle under `assets/models/`, and
  an EAS dev build to run on a phone.
- Phases 2–4: accounts & sync, enrichment & KB-grounded solutions, hardening &
  premium seams. See the approved plan.

## Plan

Full phased plan: `C:\Users\asaah\.claude\plans\act-as-a-lead-temporal-cloud.md`.
