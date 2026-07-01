// Cloud sync/backup of local-first data. No-op for guests.

export interface SyncStatus {
  enabled: boolean; // false for guests
  lastSyncedAt?: string;
  pendingCount: number;
}

export interface SyncService {
  status(): Promise<SyncStatus>;
  /** Push any unsynced local rows to the cloud. Safe no-op for guests. */
  syncNow(): Promise<SyncStatus>;
  /** Migrate all local guest data into the now-authenticated account. */
  migrateGuestData(): Promise<void>;
  /** Remove a scan's cloud copy after a local delete. Safe no-op for guests. */
  removeScan(id: string): Promise<void>;
}
