// Local-first SQLite store. Source of truth for scans; works fully offline.

import * as SQLite from 'expo-sqlite';

import type { DiagnosisResult, EnvironmentContext, Scan, ScanFeedback } from '../../core/types';

let _db: SQLite.SQLiteDatabase | null = null;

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
      synced       INTEGER NOT NULL DEFAULT 0
    );
  `);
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
       (id, created_at, image_uri, result_json, feedback, context_json, synced)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    scan.id,
    scan.createdAt,
    scan.imageUri,
    JSON.stringify(scan.result),
    scan.feedback ?? null,
    scan.context ? JSON.stringify(scan.context) : null,
    scan.synced ? 1 : 0,
  );
}

export async function listScans(): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans ORDER BY created_at DESC`);
  return rows.map(rowToScan);
}

export async function recentScans(limit: number): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans ORDER BY created_at DESC LIMIT ?`, limit);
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

export async function unsyncedScans(): Promise<Scan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ScanRow>(`SELECT * FROM scans WHERE synced = 0`);
  return rows.map(rowToScan);
}

// Local id for a scan — timestamp-based so ids sort by creation, plus a random tail.
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
