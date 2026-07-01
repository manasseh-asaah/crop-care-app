// Local-first SQLite store. Source of truth for scans; works fully offline.

import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import type { DiagnosisResult, EnvironmentContext, Scan, ScanFeedback } from '../../core/types';

let _db: SQLite.SQLiteDatabase | null = null;

// Whose scans the local queries read/write. 'guest' until a session is known.
let activeOwner = 'guest';

export function setActiveOwner(owner: string): void {
  activeOwner = owner;
}

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('cropcare.db');
  await _db.execAsync(`
    PRAGMA journal_mode = WAL;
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
  // Add owner to stores created before this column existed.
  try {
    await _db.execAsync(`ALTER TABLE scans ADD COLUMN owner TEXT NOT NULL DEFAULT 'guest'`);
  } catch {
    // column already exists
  }
  return _db;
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
}

// Collision-resistant id for a scan; it also becomes the cloud primary key once synced,
// so it must be unique across a user's devices.
export function newId(): string {
  return Crypto.randomUUID();
}
