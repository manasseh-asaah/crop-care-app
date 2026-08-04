// Local-first SQLite store. Source of truth for scans; works fully offline.

import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import type { DiagnosisResult, EnvironmentContext, Scan, ScanFeedback, Treatment } from '../../core/types';

// The in-flight open, not the opened handle. Callers routinely hit the store
// concurrently (the home screen loads scans and treatments at once), and
// caching only the resolved handle let every one of those callers open its own
// connection and run the migrations at the same time. Two runners racing meant
// one committed the schema transaction and the other tried to roll back a
// transaction that no longer existed. Sharing the promise makes the open and
// the migration run happen exactly once, however many callers arrive first.
let _dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// Whose scans the local queries read/write. 'guest' until a session is known.
let activeOwner = 'guest';

export function setActiveOwner(owner: string): void {
  activeOwner = owner;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!_dbPromise) {
    _dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('cropcare.db');
      await db.execAsync('PRAGMA journal_mode = WAL;'); // WAL must be set outside a transaction
      await runMigrations(db);
      return db;
    })().catch((err) => {
      // Do not cache a failed open, or one transient error would leave the app
      // with no local store until it is restarted.
      _dbPromise = null;
      throw err;
    });
  }
  return _dbPromise;
}

// --- Versioned migrations (PRAGMA user_version) ---------------------------
// Append-only and ordered. A migration's `version` is the schema version it
// brings the DB to; migrations with version > the DB's user_version run in
// order, each in its own transaction, bumping user_version on success. Never
// edit or reorder a shipped migration — always add a new one.
type Migration = { version: number; up: (db: SQLite.SQLiteDatabase) => Promise<void> };

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    // Baseline: the owner-scoped scans table. IF NOT EXISTS + a defensive
    // owner backfill so installs created before this runner converge to v1
    // without losing data.
    up: async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS scans (
          id           TEXT PRIMARY KEY NOT NULL,
          created_at   TEXT NOT NULL,
          image_uri    TEXT NOT NULL,
          result_json  TEXT NOT NULL,
          feedback     TEXT,
          context_json TEXT,
          synced       INTEGER NOT NULL DEFAULT 0,
          owner        TEXT NOT NULL DEFAULT 'guest'
        );
      `);
      await addColumnIfMissing(db, 'scans', 'owner', `owner TEXT NOT NULL DEFAULT 'guest'`);
    },
  },
  {
    version: 2,
    // Risk snapshots for disease forecasting. Cached weather-based risk alerts.
    up: async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS risk_snapshots (
          id         TEXT PRIMARY KEY NOT NULL,
          crop       TEXT NOT NULL,
          disease    TEXT NOT NULL,
          level      TEXT NOT NULL,
          alert      TEXT NOT NULL,
          valid_from TEXT NOT NULL,
          valid_to   TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_risk_valid_to ON risk_snapshots(valid_to);
      `);
    },
  },
  {
    version: 3,
    // Treatments the farmer applied. Owner-scoped like scans, since the
    // harvest-safety countdown is personal to the farm.
    up: async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS treatments (
          id                TEXT PRIMARY KEY NOT NULL,
          created_at        TEXT NOT NULL,
          applied_at        TEXT NOT NULL,
          crop              TEXT NOT NULL,
          product           TEXT NOT NULL,
          pre_harvest_days  INTEGER,
          re_entry_hours    INTEGER,
          note              TEXT,
          scan_id           TEXT,
          synced            INTEGER NOT NULL DEFAULT 0,
          owner             TEXT NOT NULL DEFAULT 'guest'
        );
        CREATE INDEX IF NOT EXISTS idx_treatments_owner_applied
          ON treatments(owner, applied_at DESC);
      `);
    },
  },
];

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    await db.withTransactionAsync(async () => {
      await m.up(db);
      // user_version takes a literal (no bound params); the value is our own int.
      await db.execAsync(`PRAGMA user_version = ${m.version};`);
    });
    current = m.version;
  }
}

// Add a column only if it isn't already present, so re-running a baseline
// migration against an existing table is a no-op instead of an error.
async function addColumnIfMissing(
  db: SQLite.SQLiteDatabase,
  table: string,
  column: string,
  ddl: string,
): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === column)) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

interface ScanRow {
  id: string;
  created_at: string;
  image_uri: string;
  result_json: string;
  feedback: string | null;
  context_json: string | null;
  synced: number;
  owner: string;
}

function rowToScan(r: ScanRow): Scan {
  return {
    id: r.id,
    createdAt: r.created_at,
    imageUri: r.image_uri,
    result: JSON.parse(r.result_json) as DiagnosisResult,
    feedback: (r.feedback as ScanFeedback | null) ?? undefined,
    context: r.context_json ? (JSON.parse(r.context_json) as EnvironmentContext) : undefined,
    synced: r.synced === 1,
  };
}

export async function insertScan(scan: Scan): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO scans
       (id, created_at, image_uri, result_json, feedback, context_json, synced, owner)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    scan.id,
    scan.createdAt,
    scan.imageUri,
    JSON.stringify(scan.result),
    scan.feedback ?? null,
    scan.context ? JSON.stringify(scan.context) : null,
    scan.synced ? 1 : 0,
    activeOwner,
  );
}

export async function listScans(owner = activeOwner): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans WHERE owner = ? ORDER BY created_at DESC`, owner);
  return rows.map(rowToScan);
}

export async function recentScans(limit: number, owner = activeOwner): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans WHERE owner = ? ORDER BY created_at DESC LIMIT ?`, owner, limit);
  return rows.map(rowToScan);
}

export async function getScanById(id: string): Promise<Scan | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ScanRow>(`SELECT * FROM scans WHERE id = ?`, id);
  return row ? rowToScan(row) : null;
}

export async function setScanFeedback(id: string, feedback: ScanFeedback): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE scans SET feedback = ? WHERE id = ?`, feedback, id);
}

export async function markScansSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const placeholders = ids.map(() => '?').join(',');
  await db.runAsync(`UPDATE scans SET synced = 1 WHERE id IN (${placeholders})`, ...ids);
}

export async function deleteScan(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM scans WHERE id = ?`, id);
}

export async function unsyncedScans(): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans WHERE owner = ? AND synced = 0`, activeOwner);
  return rows.map(rowToScan);
}

// Claim local guest scans for a signed-in user (and queue them to upload).
export async function reassignGuestScans(owner: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE scans SET owner = ?, synced = 0 WHERE owner = 'guest'`, owner);
  await db.runAsync(`UPDATE treatments SET owner = ?, synced = 0 WHERE owner = 'guest'`, owner);
}

// --- Treatments -----------------------------------------------------------

interface TreatmentRow {
  id: string;
  created_at: string;
  applied_at: string;
  crop: string;
  product: string;
  pre_harvest_days: number | null;
  re_entry_hours: number | null;
  note: string | null;
  scan_id: string | null;
  synced: number;
  owner: string;
}

function rowToTreatment(r: TreatmentRow): Treatment {
  return {
    id: r.id,
    createdAt: r.created_at,
    appliedAt: r.applied_at,
    crop: r.crop,
    product: r.product,
    preHarvestDays: r.pre_harvest_days ?? undefined,
    reEntryHours: r.re_entry_hours ?? undefined,
    note: r.note ?? undefined,
    scanId: r.scan_id ?? undefined,
    synced: r.synced === 1,
  };
}

export async function insertTreatment(t: Treatment): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO treatments
       (id, created_at, applied_at, crop, product, pre_harvest_days, re_entry_hours, note, scan_id, synced, owner)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    t.id,
    t.createdAt,
    t.appliedAt,
    t.crop,
    t.product,
    t.preHarvestDays ?? null,
    t.reEntryHours ?? null,
    t.note ?? null,
    t.scanId ?? null,
    t.synced ? 1 : 0,
    activeOwner,
  );
}

export async function listTreatments(owner = activeOwner): Promise<Treatment[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TreatmentRow>(
    `SELECT * FROM treatments WHERE owner = ? ORDER BY applied_at DESC`,
    owner,
  );
  return rows.map(rowToTreatment);
}

export async function deleteTreatment(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM treatments WHERE id = ?`, id);
}

// Distinct products the farmer has used before, most recent first. Lets the log
// form offer them again so a label only has to be read once per product.
export async function recentProducts(limit = 8, owner = activeOwner): Promise<Treatment[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TreatmentRow>(
    `SELECT * FROM treatments WHERE owner = ? GROUP BY product ORDER BY applied_at DESC LIMIT ?`,
    owner,
    limit,
  );
  return rows.map(rowToTreatment);
}

// Collision-resistant id for a scan; it also becomes the cloud primary key once synced,
// so it must be unique across a user's devices.
export function newId(): string {
  return Crypto.randomUUID();
}
