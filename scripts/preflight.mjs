// Checks the things that let a build succeed and the app still be broken.
//
// Both failures this project has actually hit were of that shape: the models
// are gitignored, so a cloud build would have shipped an app that could not
// diagnose a leaf; and .env is not uploaded either, so the same build would
// have had no accounts. Neither shows up as a build error. They show up on a
// farmer's phone.
//
//   node scripts/preflight.mjs
//
// Exit 1 means do not build yet.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const problems = [];
const warnings = [];
const notes = [];

function read(file) {
  const p = join(root, file);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

// --- the models, which are the app -----------------------------------------

const MODELS = [
  'router_float16.tflite',
  'cashew_float16.tflite',
  'cassava_float16.tflite',
  'tomato_float16.tflite',
  'cocoa_seed1337_float16.tflite',
  'cocoa_seed42_float16.tflite',
  'maize_seed1337_float16.tflite',
  'maize_seed42_float16.tflite',
];

let modelBytes = 0;
const missing = [];
for (const name of MODELS) {
  const p = join(root, 'assets', 'models', name);
  if (!existsSync(p)) {
    missing.push(name);
    continue;
  }
  const { size } = statSync(p);
  modelBytes += size;
  // A git-lfs pointer or a truncated download is a few hundred bytes.
  if (size < 1_000_000) problems.push(`assets/models/${name} is only ${size} bytes — not a real model file.`);
}
if (missing.length) {
  problems.push(
    `${missing.length} model file(s) missing from assets/models: ${missing.join(', ')}. ` +
      'The app will build and be unable to diagnose anything.',
  );
} else {
  notes.push(`8 models present, ${(modelBytes / 1e6).toFixed(0)}MB.`);
}

// --- what actually gets uploaded to a cloud build --------------------------

const easignore = read('.easignore');
if (!easignore) {
  problems.push(
    '.easignore is missing. EAS then falls back to .gitignore, which excludes the models, ' +
      'and the cloud build ships an app that cannot diagnose.',
  );
} else {
  const lines = easignore.split('\n').map((l) => l.trim());
  if (lines.some((l) => l && !l.startsWith('#') && l.includes('.tflite'))) {
    problems.push('.easignore excludes the .tflite models. A cloud build would ship without them.');
  }
  if (!lines.some((l) => l === '.env')) {
    warnings.push('.easignore does not exclude .env — secrets would be uploaded to the build service.');
  }
}

// --- what the APK will weigh ----------------------------------------------

// x86 and x86_64 are emulator architectures; shipping them to phones was 76MB
// of a 222MB APK. This is set by expo-build-properties in app.json, so it has
// to survive every prebuild.
const gradleProps = read('android/gradle.properties');
if (gradleProps) {
  const archs = gradleProps.match(/^reactNativeArchitectures=(.*)$/m)?.[1] ?? '';
  if (archs.includes('x86')) {
    warnings.push(
      `Building for ${archs} — the x86 architectures are emulator-only and add roughly 76MB ` +
        'that no phone can use. Check the expo-build-properties buildArchs in app.json.',
    );
  } else if (archs) {
    notes.push(`Building for ${archs} — emulator architectures excluded.`);
  }
}

// --- identity, which is permanent after the first publish ------------------

const appJson = JSON.parse(read('app.json') ?? '{}');
const e = appJson.expo ?? {};
for (const [key, value] of [
  ['name', e.name],
  ['slug', e.slug],
  ['version', e.version],
  ['android.package', e.android?.package],
]) {
  if (!value) problems.push(`app.json is missing expo.${key}.`);
}
if (/\bnext\b|\.next|-next/.test(`${e.slug} ${e.android?.package ?? ''}`)) {
  warnings.push(`Identity still carries a "next" suffix (${e.android?.package}). It cannot be changed after publishing.`);
}
notes.push(`Identity: ${e.name} · ${e.android?.package} · v${e.version}`);

// --- accounts and sync -----------------------------------------------------

const env = read('.env') ?? '';
const envValue = (k) => (env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1] ?? '').trim();
const hasSupabase = Boolean(envValue('EXPO_PUBLIC_SUPABASE_URL') && envValue('EXPO_PUBLIC_SUPABASE_ANON_KEY'));

if (hasSupabase) {
  notes.push('Supabase keys present in .env — a LOCAL build will have accounts and sync.');
  warnings.push(
    'A CLOUD build will not: .env is never uploaded. Set them on EAS first, or the app ships ' +
      'with accounts off (it says so plainly rather than failing silently):\n' +
      '      npx eas env:set --name EXPO_PUBLIC_SUPABASE_URL --value "<url>" --visibility plaintext\n' +
      '      npx eas env:set --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon key>" --visibility plaintext',
  );
} else {
  warnings.push('No Supabase keys in .env — this build will have no accounts and no sync. Guest mode still works.');
}

if (!envValue('EXPO_PUBLIC_SENTRY_DSN')) {
  warnings.push('EXPO_PUBLIC_SENTRY_DSN is empty — crashes on someone else\'s phone go to a console nobody reads.');
}

// --- signing ---------------------------------------------------------------

const gradle = read('android/app/build.gradle');
if (gradle && /release\s*\{[^}]*signingConfig\s+signingConfigs\.debug/s.test(gradle)) {
  warnings.push(
    'A local release build is signed with the DEBUG keystore. Fine to sideload and test; ' +
      'it cannot be uploaded to Play. Use an EAS build for a real release signature.',
  );
}

// --- report ----------------------------------------------------------------

const line = (s) => `  ${s}`;
console.log('\nCrop Care — build preflight\n');
for (const n of notes) console.log(line(`·  ${n}`));
if (warnings.length) {
  console.log('\nWorth knowing:');
  for (const w of warnings) console.log(line(`!  ${w}`));
}
if (problems.length) {
  console.log('\nBlocking:');
  for (const p of problems) console.log(line(`x  ${p}`));
  console.log('\nDo not build yet.\n');
  process.exit(1);
}
console.log('\nReady to build. Run `npm run check` too if you have not lately.\n');
