import { describe, expect, it } from 'vitest';

import type { Scan } from '@/core/types';

import { contentFor, summarize } from './content';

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

describe('summarize on a scan with nothing detected', () => {
  const rejected: Scan = {
    id: 'r1',
    createdAt: '2026-07-01T09:00:00Z',
    imageUri: 'file://x.jpg',
    result: { status: 'rejected', detections: [], reason: 'not a supported leaf' },
    synced: false,
  };

  it('names the row instead of leaving it blank', () => {
    const s = summarize(rejected);
    expect(s.name).not.toBe('');
    expect(s.nameKey).toBe('disease.rejectedTitle');
  });

  it('flags that there is nothing to report about it', () => {
    // crop, severity and confidence are meaningless here, and a screen that
    // renders them turns a failed scan into a moderate diagnosis.
    const s = summarize(rejected);
    expect(s.identified).toBe(false);
    expect(s.crop).toBe('');
    expect(s.confidence).toBe(0);
  });

  it('still marks a real detection as identified', () => {
    const ok: Scan = {
      id: 'o1',
      createdAt: '2026-07-01T09:00:00Z',
      imageUri: 'file://x.jpg',
      result: { status: 'ok', detections: [{ crop: 'cassava', disease: 'mosaic', confidence: 0.9 }] },
      synced: false,
    };
    const s = summarize(ok);
    expect(s.identified).toBe(true);
    expect(s.name).not.toBe('');
  });
});
