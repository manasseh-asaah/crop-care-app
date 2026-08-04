// Concurrent callers must share one open and one migration run. Two runners
// racing on a cold start left one committing the schema transaction while the
// other tried to roll back a transaction that no longer existed, surfacing as
// "cannot rollback - no transaction is active".

import { beforeEach, describe, expect, it, vi } from 'vitest';

const openDatabaseAsync = vi.fn();

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: (...args: unknown[]) => openDatabaseAsync(...args),
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'test-id' }));

function fakeDb() {
  const calls = { migrationRuns: 0 };
  const db = {
    execAsync: vi.fn(async () => {}),
    runAsync: vi.fn(async () => {}),
    getAllAsync: vi.fn(async () => []),
    getFirstAsync: vi.fn(async () => ({ user_version: 0 })),
    withTransactionAsync: vi.fn(async (fn: () => Promise<void>) => {
      calls.migrationRuns += 1;
      await fn();
    }),
  };
  return { db, calls };
}

// Defer resolution so both callers are genuinely in flight at the same time.
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('getDb', () => {
  beforeEach(() => {
    vi.resetModules();
    openDatabaseAsync.mockReset();
  });

  it('opens once and migrates once when callers race', async () => {
    const { db, calls } = fakeDb();
    const gate = deferred<typeof db>();
    openDatabaseAsync.mockReturnValue(gate.promise);

    const { getDb } = await import('./index');

    // Both start before the open resolves, which is the cold-start case.
    const a = getDb();
    const b = getDb();
    gate.resolve(db);
    const [dbA, dbB] = await Promise.all([a, b]);

    expect(openDatabaseAsync).toHaveBeenCalledTimes(1);
    expect(dbA).toBe(dbB);
    // One transaction per pending migration, not per caller.
    expect(calls.migrationRuns).toBe(3);
  });

  it('reuses the handle on later calls', async () => {
    const { db } = fakeDb();
    openDatabaseAsync.mockResolvedValue(db);

    const { getDb } = await import('./index');
    await getDb();
    await getDb();

    expect(openDatabaseAsync).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failed open, so the store recovers on retry', async () => {
    const { db } = fakeDb();
    openDatabaseAsync.mockRejectedValueOnce(new Error('disk full'));
    openDatabaseAsync.mockResolvedValueOnce(db);

    const { getDb } = await import('./index');
    await expect(getDb()).rejects.toThrow('disk full');
    await expect(getDb()).resolves.toBe(db);

    expect(openDatabaseAsync).toHaveBeenCalledTimes(2);
  });
});
