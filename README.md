# Crop Care

An app that tells a farmer what's wrong with their crop from a photo of a single leaf. It runs on the phone, fully offline, so you don't need internet or an agronomist nearby. Built for smallholder farmers in Ghana.

Two parts do the work: a set of models that look at the photo and figure out the crop and the disease, and the app around them that takes the picture, runs the models on the device, and shows you what it is and how to treat it.

## the model

This is where most of the work went. Instead of one big model trying to do everything, it's a cascade. A router model first decides the crop (cashew, cassava, maize, tomato, cocoa, or "not one of these"), then a specialist model for that crop names the disease. Cocoa and maize use two models averaged together because they're the hardest.

Everything starts from EfficientNetB0 pretrained on ImageNet and is fine-tuned on our data. Training from scratch didn't work (the first version's router got 47%); transfer learning is what made it click.

Trained on about 60,000 labelled images across 5 crops and 23 classes, with an 80/10/10 split. Accuracy on the held-out test set:

| model | test accuracy |
|---|---|
| router (crop id) | 99.4% |
| tomato | 97.3% |
| cashew | 97.2% |
| cassava | 93.8% |
| maize | 92.9% |
| cocoa | 90.2% |

Every model is temperature-calibrated so the confidence number actually means something (a 90% is right about 90% of the time), and there's an out-of-distribution check so it rejects a photo of your face or a screen instead of guessing. The models are exported to TFLite (float16, about 10mb each) and run on the phone.

## the app

- Expo / React Native + TypeScript, one codebase for Android and iOS.
- The models are bundled in and run on-device with react-native-fast-tflite. No server call for a diagnosis.
- Local-first: a SQLite database on the phone is the source of truth, so the whole thing works offline and with no account. You can use it as a guest for as long as you want.
- An account (Supabase) is optional and just backs up and syncs your scans. Your data is locked to you with row level security, and tokens are encrypted on the device.
- Treatment advice comes from a cited knowledge base (CABI, CRIG, COCOBOD, IITA, CSIR-CRI, EPPO), tuned for Ghana, and it's nudged by your local weather.
- Disease forecasting warns you before anything shows up on a leaf. Thirteen rules match today's humidity, temperature and season against the conditions each disease needs, so you get told to spray for black pod while the pods still look fine.
- Spray records keep track of what you applied and count down the waiting days before it's safe to harvest. The app never invents those waiting periods, you read them off the product label and it does the counting, because guessing them could put unsafe food in a market or get a load of beans rejected on residue. A crop you sprayed in the last week stops nagging you about it.

Everything external (the model, the database, auth, weather) sits behind an interface in `src/services` and is wired up in `src/services/registry.ts`. Screens never touch a provider directly, so any piece can be swapped without rewriting the app.

The interface is built from one design system in `src/core/ui`, on tokens in `src/core/theme/tokens.ts`: six type sizes, a 4-point spacing grid, three corner radii, and one accent. Screens compose those components and never style type themselves, and that is enforced rather than agreed: `fontSize` and `fontFamily` outside `src/core/ui` and `src/core/theme` are a lint error, and a test fails the build if the ramp itself drifts. Chrome is flat and near-monochrome, so the only loud things on a screen are the leaf photo, the scan button, and a status that needs acting on. Nothing animates on its own; motion answers a touch or a state change.

## running it

You need a dev build, not Expo Go, because the on-device model is a native module.

```
npm install
npx expo run:android      # builds and installs the dev build once
```

After that first native build, just run the bundler and reload from the installed app:

```
npx expo start --dev-client
```

Press `a`, then wait for "Android Bundled" to print before the app shows up. The first bundle takes a minute and the green splash stays up the whole time, that's normal.

Two things you'll need that aren't in the repo:

- **The model files.** The `.tflite` bundle is gitignored (too big for git). Drop the 8 `.tflite` files into `assets/models/`. Without them the app builds but can't actually diagnose.
- **Supabase, only if you want sync.** Copy `.env.example` to `.env` and fill in your project URL and anon key. Skip it and the app still runs fully as a guest.

## building a standalone app

The dev build above needs Metro running. A standalone build has the JavaScript
baked in and runs on its own.

Run the preflight first — it checks the things that let a build succeed and the
app still be broken:

```
npm run preflight
npm run check
```

It is wired into every build script, so it runs whether you remember it or not.
Both real near-misses on this project were of that shape: the `.tflite` models
are gitignored, so a cloud build would have shipped an app that could not
diagnose a leaf, and `.env` is not uploaded either, so the same build would have
had no accounts. Neither is a build error.

**Sideloading — local build.** No account, no upload. This is the right path for
putting the app on a phone to test, or handing it to a farmer directly.

```
npx expo prebuild --clean -p android   # after any change to app.json
npm run build:local
```

The APK lands in `android/app/build/outputs/apk/release/`. Note that it is
**signed with the debug keystore**: it installs and runs perfectly, and it
cannot be uploaded to Play. That is a property of the generated Android project,
and `android/` is regenerated output, so a signing config edited in there does
not survive the next prebuild.

**A real release — EAS.** A free Expo account; the release keystore is generated
and kept for you, which also means it cannot be lost with a laptop.

```
npx eas login
npx eas init                 # once: links the project, writes extra.eas.projectId
npm run build:apk            # installable APK
npm run build:store          # AAB for the Play Store
```

`.env` is never uploaded, so set the two public values on EAS once, or the build
ships with accounts off — the app says so plainly rather than failing quietly:

```
npx eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "<url>" --visibility plaintext
npx eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon key>" --visibility plaintext
```

Only `EXPO_PUBLIC_*` values belong there — they are compiled into the app and
readable by anyone who installs it, which is why the Supabase anon key is safe
there and is protected by row level security instead. The Gemini and Khaya keys
are used by the edge function and by a script, and never ship.

The models make the app about 85MB. That is the price of diagnosing offline;
downloading models per crop is the fix when it is worth building.

## where it's at

Works end to end on Android: take a photo, get a real on-device diagnosis offline, and see the symptoms, treatment, and prevention. Accounts, sync, weather, forecasting, and spray records all work. Everything is free, there's no paywall.

Twi covers the interface. The 19 disease names and 26 forecast warnings still read in English though, and those are the words a farmer actually sees on a result screen, so treat the coverage figure with that in mind. Finishing them needs one more Khaya API key, the script skips whatever is already done.

Colour contrast meets WCAG AA on every text pair in both themes, which matters more than usual for a phone held in the sun, and there's a test that fails the build if a future palette edit breaks it.

Still to do, and none of it is small:

- **An agronomist has to sign off on the treatment doses.** The knowledge base is cited but nobody qualified has checked it.
- **No farmer has used this yet.** Every design decision in here is an assumption until one does.
- **iOS has never been run.** Same codebase, but that's not the same as working.
- **Google sign-in isn't implemented**, it's an adapter method that throws. Nothing in the UI calls it, so nobody can hit it, but the seam is still empty.
- **The redesign has only been read, not run.** The new interface passes every static check on this machine; it has not been on a phone.

The 108 tests, the typecheck and the lint rules all pass, but that only means the code is internally consistent. Three real bugs shipped past a green suite while it was being built, including one that made forecasting silently return nothing and one that crashed the database on a cold start. Static checks don't catch those. Running it on a real phone does.

## who

Manasseh Asaah. Final year project at KNUST, supervised by Dr. Kate Takyi.
