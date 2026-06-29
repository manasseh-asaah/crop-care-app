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

Everything external (the model, the database, auth, weather) sits behind an interface in `src/services` and is wired up in `src/services/registry.ts`. Screens never touch a provider directly, so any piece can be swapped without rewriting the app.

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

## where it's at

Works end to end on Android: take a photo, get a real on-device diagnosis offline, and see the symptoms, treatment, and prevention. Accounts, sync, and weather all work.

Still to do: translating the app into Ghanaian languages (the framework is there, the text isn't), getting an agronomist to sign off on the treatment doses, and proper field testing with farmers. iOS shares the same code but I've only tested on Android so far.

## who

Manasseh Asaah and Jeddy Paa Kojo Abban. Final year project at KNUST, supervised by Dr. Kate Takyi.
