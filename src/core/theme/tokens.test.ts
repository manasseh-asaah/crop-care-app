// The lint rule stops a screen inventing a font size. This stops the token file
// itself drifting back into sixteen sizes and nine off-grid paddings, which is
// how the last design system was lost.

import { describe, expect, it } from 'vitest';

import { hit, radius, spacing, typography } from './tokens';

describe('type ramp', () => {
  const steps = Object.entries(typography);

  it('has exactly the six documented steps', () => {
    expect(Object.keys(typography)).toEqual(['display', 'title', 'heading', 'body', 'label', 'caption']);
  });

  it('never renders below 12px, the outdoor floor', () => {
    for (const [name, style] of steps) {
      expect(style.fontSize, `${name} is below the 12px floor`).toBeGreaterThanOrEqual(12);
    }
  });

  it('descends without ties, so every step is a real step', () => {
    const sizes = steps.map(([, s]) => s.fontSize as number);
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i], `${steps[i][0]} does not descend`).toBeLessThan(sizes[i - 1]);
    }
  });

  it('gives every step a line height with room to breathe', () => {
    for (const [name, style] of steps) {
      const ratio = (style.lineHeight as number) / (style.fontSize as number);
      expect(ratio, `${name} line height is too tight`).toBeGreaterThanOrEqual(1.15);
    }
  });
});

describe('spacing', () => {
  it('sits on the 4-point grid', () => {
    for (const [name, value] of Object.entries(spacing)) {
      expect(value % 4, `spacing.${name} = ${value} is off the grid`).toBe(0);
    }
  });
});

describe('radius', () => {
  it('offers three real steps plus a pill', () => {
    expect(Object.keys(radius)).toEqual(['control', 'card', 'sheet', 'pill']);
    expect(radius.control).toBeLessThan(radius.card);
    expect(radius.card).toBeLessThan(radius.sheet);
  });
});

describe('touch targets', () => {
  it('never falls below the 44px minimum', () => {
    for (const [name, value] of Object.entries(hit)) {
      expect(value, `hit.${name} is below 44px`).toBeGreaterThanOrEqual(44);
    }
  });
});
