// The app is read outdoors in full sun on inexpensive screens, so contrast is
// a functional requirement rather than a nicety. These pairs are every
// text-on-background combination the themes can actually produce.

import { describe, expect, it } from 'vitest';

import { darkColors, lightColors, severityColors, type ThemeColors, type Severity } from './tokens';

const AA_NORMAL = 4.5; // WCAG AA for text below 18px

// Flattens rgba() over the surface it sits on; the dark theme tints are alpha.
function toRgb(color: string, over: string): [number, number, number] {
  const hex = (h: string) =>
    [0, 1, 2].map((i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)) as [number, number, number];
  const m = color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  if (!m) return hex(color);
  const a = m[4] ? Number(m[4]) : 1;
  const [br, bg, bb] = hex(over);
  return [
    Number(m[1]) * a + br * (1 - a),
    Number(m[2]) * a + bg * (1 - a),
    Number(m[3]) * a + bb * (1 - a),
  ];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg: string, bg: string, base: string): number {
  const [hi, lo] = [luminance(toRgb(fg, base)), luminance(toRgb(bg, base))].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

function pairsFor(c: ThemeColors): [string, string, string][] {
  return [
    ['text on surface', c.text, c.surface],
    ['text on bg', c.text, c.bg],
    ['text on surfaceAlt', c.text, c.surfaceAlt],
    ['textMuted on surface', c.textMuted, c.surface],
    ['textMuted on bg', c.textMuted, c.bg],
    ['textMuted on surfaceAlt', c.textMuted, c.surfaceAlt],
    ['textFaint on surface', c.textFaint, c.surface],
    ['textFaint on bg', c.textFaint, c.bg],
    ['textFaint on surfaceAlt', c.textFaint, c.surfaceAlt],
    ['successFg on successBg', c.successFg, c.successBg],
    ['warningFg on warningBg', c.warningFg, c.warningBg],
    ['dangerFg on dangerBg', c.dangerFg, c.dangerBg],
    ['infoFg on infoBg', c.infoFg, c.infoBg],
    ['successFg on surface', c.successFg, c.surface],
    ['warningFg on surface', c.warningFg, c.surface],
    ['dangerFg on surface', c.dangerFg, c.surface],
    ['infoFg on surface', c.infoFg, c.surface],
    ['primaryText on surface', c.primaryText, c.surface],
    // Links and section actions now sit on the page ground as often as on a
    // card, and the tab bar puts the active label on the bar surface.
    ['primaryText on bg', c.primaryText, c.bg],
    ['primaryText on surfaceAlt', c.primaryText, c.surfaceAlt],
    ['onPrimary on primary', c.onPrimary, c.primary],
  ];
}

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s theme contrast', (_name, colors) => {
  it.each(pairsFor(colors))('%s meets AA', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg, colors.surface)).toBeGreaterThanOrEqual(AA_NORMAL);
  });
});

describe('severityColors', () => {
  const severities: Severity[] = ['high', 'moderate', 'good'];

  it.each(severities)('%s badge text is readable on its own tint', (sev) => {
    for (const colors of [lightColors, darkColors]) {
      const { fg, bg } = severityColors(sev, colors);
      expect(contrastRatio(fg, bg, colors.surface)).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('keeps a separate accent for icons, so text never borrows a fill colour', () => {
    for (const colors of [lightColors, darkColors]) {
      for (const sev of severities) {
        expect(severityColors(sev, colors).accent).toBeTruthy();
      }
    }
  });
});
