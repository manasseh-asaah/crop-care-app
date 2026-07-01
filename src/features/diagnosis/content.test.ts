import { describe, expect, it } from 'vitest';

import { contentFor } from './content';

describe('contentFor', () => {
  it('normalizes underscores to hyphens and finds the KB entry', () => {
    const c = contentFor('maize', 'northern_leaf_blight');
    expect(c.name).toBe('Northern Leaf Blight');
    expect(c.severity).toBe('High');
    expect(c.symptoms.length).toBeGreaterThan(0);
  });

  it('is case-insensitive on the crop name', () => {
    expect(contentFor('Maize', 'leaf_spot').name).toBe('Curvularia Leaf Spot');
  });

  it('treats healthy as a first-class good result for any crop', () => {
    const c = contentFor('cassava', 'healthy');
    expect(c.severity).toBe('Good');
    expect(c.name).toBe('Healthy');
  });

  it('passes the agronomy layer through when the entry has one', () => {
    expect(contentFor('maize', 'northern-leaf-blight').agronomy).toBeTruthy();
  });

  it('falls back gracefully for an unknown disease', () => {
    const c = contentFor('cashew', 'totally_unknown');
    expect(c.severity).toBe('Moderate');
    expect(c.symptoms).toEqual([]);
  });
});
