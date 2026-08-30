// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// The design system is only a design system if it cannot be bypassed. Type
// belongs to <Text variant>, and the ramp lives in core/theme/tokens.ts, so a
// raw `fontSize` or `fontFamily` anywhere else is a drift bug, not a style
// choice. core/ui and core/theme are where those literals are allowed to exist.
const TYPE_LITERALS = [
  {
    selector: "Property[key.name='fontSize']",
    message: 'Use <Text variant="…"> from @/core/ui — the type ramp lives in core/theme/tokens.ts.',
  },
  {
    selector: "Property[key.name='fontFamily']",
    message: 'Use <Text variant="…"> from @/core/ui — the type ramp lives in core/theme/tokens.ts.',
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'supabase/functions/**'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/core/ui/**', 'src/core/theme/**'],
    rules: {
      'no-restricted-syntax': ['error', ...TYPE_LITERALS],
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Text'],
              message: "Import { Text } from '@/core/ui' so type stays on the ramp.",
            },
          ],
        },
      ],
    },
  },
]);
