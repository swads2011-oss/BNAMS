import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import {
  Application,
  DailyPersonnelStateRecord,
  MonthlyMlrSheetRecord,
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import { INITIAL_BASE_ACCOUNTS } from '../data/initialData';
import { findMatchingGenformRecord } from '../utils/genformVerification';

export interface CloudSyncData {
  accounts: UserRoleProfile[];
  applications: Application[];
  genforms: OfficialGenformDocument[];
  mlrSheets?: MonthlyMlrSheetRecord[];
  dailyStates?: DailyPersonnelStateRecord[];
  auditLogs?: any[];
  version?: number;
  updatedAt?: string;
}

export const FRESH_RESET_MARKER = '2026-11-19-v3-clean';

type SyncCollectionKey = 'accounts' | 'applications' | 'genforms' | 'mlrSheets' | 'dailyStates';

interface PendingSyncItem {
  key: string;
  collection: SyncCollectionKey;
  docId: string;
  payload: any;
  savedAtMs: number;
  syncedFirestore: boolean;
  syncedServer: boolean;
}

type TombstoneMap = Record<SyncCollectionKey, Record<string, number>>;

const PENDING_SYNC_STORAGE_KEY = 'bn_pending_cloud_sync_v1';
const TOMBSTONE_STORAGE_KEY = 'bn_deleted_tombstones_v1';
const TOMBSTONE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FIRESTORE_SAFE_BYTE_LIMIT = 900_000;

const FIRESTORE_COLLECTION_NAME: Record<SyncCollectionKey, string> = {
  accounts: 'accounts',
  applications: 'applications',
  genforms: 'genforms',
  mlrSheets: 'mlr_sheets',
  dailyStates: 'daily_states',
};

const API_ENDPOINT_NAME: Record<SyncCollectionKey, string> = {
  accounts: '/api/accounts',
  applications: '/api/applications',
  genforms: '/api/genforms',
  mlrSheets: '/api/mlr-sheets',
  dailyStates: '/api/daily-states',
};

/**
 * Recursively strips undefined, functions, NaN, and Infinity so Firestore setDoc never rejects payloads.
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString() as unknown as T;
  }
  if (Array.isArray(value)) {
    const cleaned = value
      .filter((item) => item !== undefined && typeof item !== 'function')
      .map((item) => sanitizeForFirestore(item));
    return cleaned as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') {
        continue;
      }
      out[k] = sanitizeForFirestore(v);
    }
    return out as T;
  }
  return value;
}

/**
 * Ensures Firestore payload never exceeds the 1 MiB document size limit.
 * Full-size files remain persisted in Express /api/* and browser localStorage.
 */
function prepareFirestorePayload<T>(raw: T): T {
  const sanitized = sanitizeForFirestore(raw);
  try {
    const serialized = JSON.stringify(sanitized);
    if (serialized.length <= FIRESTORE_SAFE_BYTE_LIMIT) {
      return sanitized;
    }
    // Deep clone and strip oversized base64 dataUrl attachments (> 200 KB) only for the Firestore mirror
    const clone = JSON.parse(serialized);
    const stripLargeDataUrls = (node: any): any => {
      if (!node || typeof node !== 'object') return node;
      if (Array.isArray(node)) {
        return node.map(stripLargeDataUrls);
      }
      const next: Record<string, any> = {};
      for (const [k, v] of Object.entries(node)) {
        if (
          typeof v === 'string' &&
          v.startsWith('data:') &&
          v.length > 200_000 &&
          (k === 'dataUrl' || k === 'applicantPhotoUrl' || k === 'photoUrl')
        ) {
          continue;
        }
        next[k] = stripLargeDataUrls(v);
      }
      return next;
    };
    return stripLargeDataUrls(clone) as T;
  } catch {
    return sanitized;
  }
}

const APP_STATUS_RANK: Record<string, number> = {
  submitted: 1,
  under_review: 2,
  approved: 3,
  rejected: 3,
  promulgated: 4,
};

export function pickRicherApplication(a: Application, b: Application): Application {
  const aRank = APP_STATUS_RANK[a.status] || 0;
  const bRank = APP_STATUS_RANK[b.status] || 0;
  if (bRank !== aRank) return bRank > aRank ? b : a;

  if (Boolean(b.clothingIssued) !== Boolean(a.clothingIssued)) {
    return b.clothingIssued ? b : a;
  }
  if (Boolean(b.generatedGenform) !== Boolean(a.generatedGenform)) {
    return b.generatedGenform ? b : a;
  }

  const aChain = a.approvalChain?.length || 0;
  const bChain = b.approvalChain?.length || 0;
  if (bChain !== aChain) return bChain > aChain ? b : a;

  const aUpdated = (a as any).updatedAt || a.submissionDate || '';
  const bUpdated = (b as any).updatedAt || b.submissionDate || '';
  if (bUpdated !== aUpdated) return bUpdated > aUpdated ? b : a;

  return b;
}

export function pickRicherGenform(
  a: OfficialGenformDocument,
  b: OfficialGenformDocument
): OfficialGenformDocument {
  const aMembers = a.groupMembers?.length || 1;
  const bMembers = b.groupMembers?.length || 1;
  if (bMembers !== aMembers) return bMembers > aMembers ? b : a;

  const aLinks = a.linkedApplicationIds?.length || 0;
  const bLinks = b.linkedApplicationIds?.length || 0;
  if (bLinks !== aLinks) return bLinks > aLinks ? b : a;

  const aTime = (a as any).updatedAt || a.publishedAt || a.signDate || '';
  const bTime = (b as any).updatedAt || b.publishedAt || b.signDate || '';
  if (bTime !== aTime) return bTime > aTime ? b : a;

  return b;
}

export function pickRicherAccount(a: UserRoleProfile, b: UserRoleProfile): UserRoleProfile {
  const aTime = a.statusUpdatedAt || '';
  const bTime = b.statusUpdatedAt || '';
  if (bTime !== aTime) return bTime > aTime ? b : a;
  const aRich = (a.photoUrl ? 1 : 0) + (a.signatureUrl ? 1 : 0);
  const bRich = (b.photoUrl ? 1 : 0) + (b.signatureUrl ? 1 : 0);
  if (bRich !== aRich) return bRich > aRich ? b : a;
  return b;
}

class CloudService {
  private isAvailable: boolean = true;
  private lastSyncTime: number = 0;
  private isInitialized: boolean = false;
  private isFlushingQueue: boolean = false;

  private readPendingQueue(): PendingSyncItem[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(PENDING_SYNC_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writePendingQueue(items: PendingSyncItem[]): void {
    if (typeof window === 'undefined') return;
    try {
      if (items.length === 0) {
        window.localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
      } else {
        window.localStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // ignore quota errors
    }
  }

  private enqueuePendingSync(
    collectionKey: SyncCollectionKey,
    docId: string,
    payload: any,
    syncedFirestore = false,
    syncedServer = false
  ): void {
    if (syncedFirestore && syncedServer) return;
    const key = `${collectionKey}:${docId}`;
    const queue = this.readPendingQueue().filter((item) => item.key !== key);
    queue.push({
      key,
      collection: collectionKey,
      docId,
      payload,
      savedAtMs: Date.now(),
      syncedFirestore,
      syncedServer,
    });
    this.writePendingQueue(queue);
  }

  private updatePendingSyncStatus(
    collectionKey: SyncCollectionKey,
    docId: string,
    syncedFirestore: boolean,
    syncedServer: boolean
  ): void {
    const key = `${collectionKey}:${docId}`;
    const queue = this.readPendingQueue();
    if (syncedFirestore && syncedServer) {
      this.writePendingQueue(queue.filter((item) => item.key !== key));
      return;
    }
    const next = queue.map((item) =>
      item.key === key
        ? {
            ...item,
            syncedFirestore: item.syncedFirestore || syncedFirestore,
            syncedServer: item.syncedServer || syncedServer,
          }
        : item
    );
    this.writePendingQueue(
      next.filter((item) => !(item.syncedFirestore && item.syncedServer))
    );
  }

  private removePendingSync(collectionKey: SyncCollectionKey, docId: string): void {
    const key = `${collectionKey}:${docId}`;
    const queue = this.readPendingQueue().filter((item) => item.key !== key);
    this.writePendingQueue(queue);
  }

  hasPendingSync(collectionKey: SyncCollectionKey, docId: string): boolean {
    const key = `${collectionKey}:${docId}`;
    return this.readPendingQueue().some((item) => item.key === key);
  }

  getPendingCount(): number {
    return this.readPendingQueue().length;
  }

  private readTombstones(): TombstoneMap {
    const empty: TombstoneMap = {
      accounts: {},
      applications: {},
      genforms: {},
      mlrSheets: {},
      dailyStates: {},
    };
    if (typeof window === 'undefined') return empty;
    try {
      const raw = window.localStorage.getItem(TOMBSTONE_STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) || {};
      const now = Date.now();
      const cleaned: TombstoneMap = { ...empty };
      (Object.keys(empty) as SyncCollectionKey[]).forEach((k) => {
        const src = parsed[k] || {};
        const nextMap: Record<string, number> = {};
        Object.entries(src).forEach(([id, ts]) => {
          if (typeof ts === 'number' && now - ts < TOMBSTONE_TTL_MS) {
            nextMap[id] = ts;
          }
        });
        cleaned[k] = nextMap;
      });
      return cleaned;
    } catch {
      return empty;
    }
  }

  private writeTombstones(map: TombstoneMap): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(TOMBSTONE_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  private markDeleted(collectionKey: SyncCollectionKey, docId: string): void {
    if (!docId) return;
    const map = this.readTombstones();
    map[collectionKey][docId] = Date.now();
    this.writeTombstones(map);
    this.removePendingSync(collectionKey, docId);
  }

  private clearDeleted(collectionKey: SyncCollectionKey, docId: string): void {
    if (!docId) return;
    const map = this.readTombstones();
    if (map[collectionKey][docId]) {
      delete map[collectionKey][docId];
      this.writeTombstones(map);
    }
  }

  isDeleted(collectionKey: SyncCollectionKey, docId: string): boolean {
    if (!docId) return false;
    const map = this.readTombstones();
    return Boolean(map[collectionKey][docId]);
  }

  private async writeSingleToTargets(
    collectionKey: SyncCollectionKey,
    docId: string,
    payload: any
  ): Promise<{ firestoreOk: boolean; serverOk: boolean }> {
    const fsCollection = FIRESTORE_COLLECTION_NAME[collectionKey];
    const apiEndpoint = API_ENDPOINT_NAME[collectionKey];
    const firestorePayload = prepareFirestorePayload(payload);

    const [fsRes, srvRes] = await Promise.allSettled([
      setDoc(doc(db, fsCollection, docId), firestorePayload).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `${fsCollection}/${docId}`);
      }),
      fetch(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    ]);

    const firestoreOk = fsRes.status === 'fulfilled';
    const serverOk = srvRes.status === 'fulfilled' && srvRes.value.ok;

    if (!firestoreOk) {
      console.warn(`Firestore write failed for ${fsCollection}/${docId}:`, fsRes.reason);
    }
    if (!serverOk) {
      console.warn(`Server API write failed for ${apiEndpoint}/${docId}`);
    }

    return { firestoreOk, serverOk };
  }

  private async persistRecord(
    collectionKey: SyncCollectionKey,
    docId: string,
    payload: any
  ): Promise<boolean> {
    if (!docId || !payload) return false;
    this.clearDeleted(collectionKey, docId);
    // Persist immediately in pending queue BEFORE network awaits so refresh/offline never loses it
    this.enqueuePendingSync(collectionKey, docId, payload, false, false);

    const { firestoreOk, serverOk } = await this.writeSingleToTargets(
      collectionKey,
      docId,
      payload
    );
    this.updatePendingSyncStatus(collectionKey, docId, firestoreOk, serverOk);

    return firestoreOk || serverOk;
  }

  private async removeRecord(
    collectionKey: SyncCollectionKey,
    docId: string
  ): Promise<boolean> {
    if (!docId) return false;
    this.markDeleted(collectionKey, docId);

    const fsCollection = FIRESTORE_COLLECTION_NAME[collectionKey];
    const apiEndpoint = API_ENDPOINT_NAME[collectionKey];

    const [fsRes, srvRes] = await Promise.allSettled([
      deleteDoc(doc(db, fsCollection, docId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `${fsCollection}/${docId}`);
      }),
      fetch(`${apiEndpoint}/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
      }),
    ]);

    return (
      fsRes.status === 'fulfilled' ||
      (srvRes.status === 'fulfilled' && srvRes.value.ok)
    );
  }

  /**
   * Flushes any queued local writes that failed during offline/transient network windows.
   */
  async flushPendingSync(): Promise<number> {
    if (this.isFlushingQueue) return 0;
    const queue = this.readPendingQueue();
    if (queue.length === 0) return 0;

    this.isFlushingQueue = true;
    let syncedCount = 0;

    try {
      for (const item of queue) {
        if (this.isDeleted(item.collection, item.docId)) {
          this.removePendingSync(item.collection, item.docId);
          continue;
        }

        let firestoreOk = item.syncedFirestore;
        let serverOk = item.syncedServer;

        const fsCollection = FIRESTORE_COLLECTION_NAME[item.collection];
        const apiEndpoint = API_ENDPOINT_NAME[item.collection];

        const tasks: Promise<void>[] = [];
        if (!firestoreOk) {
          const fsPayload = prepareFirestorePayload(item.payload);
          tasks.push(
            setDoc(doc(db, fsCollection, item.docId), fsPayload)
              .then(() => {
                firestoreOk = true;
              })
              .catch((err) => {
                try {
                  handleFirestoreError(
                    err,
                    OperationType.WRITE,
                    `${fsCollection}/${item.docId}`
                  );
                } catch {
                  // recorded cleanly; keep in queue for next retry
                }
              })
          );
        }
        if (!serverOk) {
          tasks.push(
            fetch(apiEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(item.payload),
            })
              .then((res) => {
                if (res.ok) serverOk = true;
              })
              .catch(() => {})
          );
        }

        await Promise.all(tasks);
        this.updatePendingSyncStatus(item.collection, item.docId, firestoreOk, serverOk);
        if (firestoreOk && serverOk) {
          syncedCount++;
        }
      }
    } finally {
      this.isFlushingQueue = false;
    }

    return syncedCount;
  }

  /**
   * Fetch all cloud data by merging Firestore + Express server DB + pending local writes
   * without ever triggering destructive auto-wipes.
   */
  async getCloudData(): Promise<CloudSyncData | null> {
    await this.flushPendingSync().catch(() => 0);

    let firestoreAccounts: UserRoleProfile[] = [];
    let firestoreApps: Application[] = [];
    let firestoreGenforms: OfficialGenformDocument[] = [];
    let firestoreMlrSheets: MonthlyMlrSheetRecord[] = [];
    let firestoreDailyStates: DailyPersonnelStateRecord[] = [];
    let firestoreOk = false;

    const [accRes, appRes, genRes, mlrRes, dailyRes] = await Promise.allSettled([
      getDocs(collection(db, 'accounts')),
      getDocs(collection(db, 'applications')),
      getDocs(collection(db, 'genforms')),
      getDocs(collection(db, 'mlr_sheets')),
      getDocs(collection(db, 'daily_states')),
    ]);

    if (accRes.status === 'fulfilled') {
      firestoreAccounts = accRes.value.docs.map((d) => d.data() as UserRoleProfile);
      firestoreOk = true;
    }
    if (appRes.status === 'fulfilled') {
      firestoreApps = appRes.value.docs.map((d) => d.data() as Application);
      firestoreOk = true;
    }
    if (genRes.status === 'fulfilled') {
      firestoreGenforms = genRes.value.docs.map((d) => d.data() as OfficialGenformDocument);
      firestoreOk = true;
    }
    if (mlrRes.status === 'fulfilled') {
      firestoreMlrSheets = mlrRes.value.docs.map((d) => d.data() as MonthlyMlrSheetRecord);
    }
    if (dailyRes.status === 'fulfilled') {
      firestoreDailyStates = dailyRes.value.docs.map((d) => d.data() as DailyPersonnelStateRecord);
    }

    // Fetch Express server dataset as well so server-only & Firestore-only records merge cleanly
    let serverData: CloudSyncData | null = null;
    let serverOk = false;
    try {
      const response = await fetch('/api/cloud-data');
      if (response.ok) {
        serverData = await response.json();
        serverOk = true;
      }
    } catch {
      serverOk = false;
    }

    if (!firestoreOk && !serverOk) {
      this.isAvailable = false;
      return null;
    }

    const tombstones = this.readTombstones();
    const pendingQueue = this.readPendingQueue();

    // Auto-bootstrap default accounts ONLY if both Firestore & Express have zero accounts
    if (
      !this.isInitialized &&
      firestoreAccounts.length === 0 &&
      (!serverData?.accounts || serverData.accounts.length === 0)
    ) {
      this.isInitialized = true;
      for (const acc of INITIAL_BASE_ACCOUNTS) {
        await setDoc(
          doc(db, 'accounts', acc.pNo),
          prepareFirestorePayload(acc)
        ).catch(() => {});
      }
      firestoreAccounts = INITIAL_BASE_ACCOUNTS;
    } else {
      this.isInitialized = true;
    }

    // 1. Merge Accounts (keyed by lowercase pNo)
    const accMap = new Map<string, UserRoleProfile>();
    const addAccount = (acc: UserRoleProfile) => {
      if (!acc || !acc.pNo) return;
      if (tombstones.accounts[acc.pNo]) return;
      const key = acc.pNo.toLowerCase();
      const existing = accMap.get(key);
      accMap.set(key, existing ? pickRicherAccount(existing, acc) : acc);
    };
    (serverData?.accounts || []).forEach(addAccount);
    firestoreAccounts.forEach(addAccount);
    pendingQueue
      .filter((q) => q.collection === 'accounts')
      .forEach((q) => addAccount(q.payload as UserRoleProfile));

    // 2. Merge Applications (keyed by id)
    const appMap = new Map<string, Application>();
    const addApp = (app: Application) => {
      if (!app || !app.id) return;
      if (tombstones.applications[app.id]) return;
      const existing = appMap.get(app.id);
      appMap.set(app.id, existing ? pickRicherApplication(existing, app) : app);
    };
    (serverData?.applications || []).forEach(addApp);
    firestoreApps.forEach(addApp);
    pendingQueue
      .filter((q) => q.collection === 'applications')
      .forEach((q) => addApp(q.payload as Application));

    // 3. Merge Genforms (keyed by id)
    const genMap = new Map<string, OfficialGenformDocument>();
    const addGenform = (gen: OfficialGenformDocument) => {
      if (!gen || !gen.id) return;
      if (tombstones.genforms[gen.id]) return;
      const existing = genMap.get(gen.id);
      genMap.set(gen.id, existing ? pickRicherGenform(existing, gen) : gen);
    };
    (serverData?.genforms || []).forEach(addGenform);
    firestoreGenforms.forEach(addGenform);
    pendingQueue
      .filter((q) => q.collection === 'genforms')
      .forEach((q) => addGenform(q.payload as OfficialGenformDocument));

    // 4. Merge Monthly MLR Sheets (keyed by id)
    const mlrMap = new Map<string, MonthlyMlrSheetRecord>();
    const addMlr = (sheet: MonthlyMlrSheetRecord) => {
      if (!sheet || !sheet.id) return;
      if (tombstones.mlrSheets[sheet.id]) return;
      const existing = mlrMap.get(sheet.id);
      if (
        !existing ||
        (sheet.approvalStatus === 'approved' && existing.approvalStatus !== 'approved') ||
        (sheet.updatedAt || '') > (existing.updatedAt || '')
      ) {
        mlrMap.set(sheet.id, sheet);
      }
    };
    (serverData?.mlrSheets || []).forEach(addMlr);
    firestoreMlrSheets.forEach(addMlr);
    pendingQueue
      .filter((q) => q.collection === 'mlrSheets')
      .forEach((q) => addMlr(q.payload as MonthlyMlrSheetRecord));

    // 5. Merge Daily States (keyed by id)
    const dailyMap = new Map<string, DailyPersonnelStateRecord>();
    const addDaily = (rec: DailyPersonnelStateRecord) => {
      if (!rec || !rec.id) return;
      if (tombstones.dailyStates[rec.id]) return;
      const existing = dailyMap.get(rec.id);
      if (!existing || (rec.updatedAt || '') > (existing.updatedAt || '')) {
        dailyMap.set(rec.id, rec);
      }
    };
    (serverData?.dailyStates || []).forEach(addDaily);
    firestoreDailyStates.forEach(addDaily);
    pendingQueue
      .filter((q) => q.collection === 'dailyStates')
      .forEach((q) => addDaily(q.payload as DailyPersonnelStateRecord));

    // Gentle cross-store healing: if Express has an app/genform missing in Firestore (or vice-versa), heal missing target
    if (firestoreOk && serverOk && serverData) {
      const fsAppIds = new Set(firestoreApps.map((a) => a.id));
      const srvAppIds = new Set((serverData.applications || []).map((a) => a.id));
      const fsGenIds = new Set(firestoreGenforms.map((g) => g.id));
      const srvGenIds = new Set((serverData.genforms || []).map((g) => g.id));

      for (const app of appMap.values()) {
        if (!fsAppIds.has(app.id)) {
          setDoc(doc(db, 'applications', app.id), prepareFirestorePayload(app)).catch(() => {});
        }
        if (!srvAppIds.has(app.id)) {
          fetch('/api/applications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(app),
          }).catch(() => {});
        }
      }

      for (const gen of genMap.values()) {
        if (!fsGenIds.has(gen.id)) {
          setDoc(doc(db, 'genforms', gen.id), prepareFirestorePayload(gen)).catch(() => {});
        }
        if (!srvGenIds.has(gen.id)) {
          fetch('/api/genforms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gen),
          }).catch(() => {});
        }
      }
    }

    this.isAvailable = true;
    this.lastSyncTime = Date.now();
    return {
      accounts: Array.from(accMap.values()),
      applications: Array.from(appMap.values()),
      genforms: Array.from(genMap.values()),
      mlrSheets: Array.from(mlrMap.values()),
      dailyStates: Array.from(dailyMap.values()),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Explicit Admin-only wipe of all applications, genforms, and audit logs while keeping accounts intact
   */
  async resetApplicationsAndGenforms(): Promise<boolean> {
    try {
      const [appsSnap, genformsSnap, logsSnap] = await Promise.all([
        getDocs(collection(db, 'applications')),
        getDocs(collection(db, 'genforms')),
        getDocs(collection(db, 'audit_logs')),
      ]);
      for (const d of appsSnap.docs) {
        await deleteDoc(doc(db, 'applications', d.id)).catch(() => {});
      }
      for (const d of genformsSnap.docs) {
        await deleteDoc(doc(db, 'genforms', d.id)).catch(() => {});
      }
      for (const d of logsSnap.docs) {
        await deleteDoc(doc(db, 'audit_logs', d.id)).catch(() => {});
      }
    } catch (e) {
      console.warn('Firestore resetApplicationsAndGenforms notice:', e);
    }

    try {
      await fetch('/api/reset-records', { method: 'POST' });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Save or update an account in Firestore and server API
   */
  async saveAccount(account: UserRoleProfile): Promise<boolean> {
    return this.persistRecord('accounts', account.pNo, account);
  }

  /**
   * Delete an account from Firestore and server API
   */
  async deleteAccount(pNo: string): Promise<boolean> {
    return this.removeRecord('accounts', pNo);
  }

  /**
   * Save or update an application in Firestore and server API
   */
  async saveApplication(app: Application): Promise<boolean> {
    return this.persistRecord('applications', app.id, app);
  }

  /**
   * Delete an application from Firestore and server API
   */
  async deleteApplication(appId: string): Promise<boolean> {
    return this.removeRecord('applications', appId);
  }

  /**
   * Save or update an official genform in Firestore and server API
   */
  async saveGenform(genform: OfficialGenformDocument): Promise<boolean> {
    return this.persistRecord('genforms', genform.id, genform);
  }

  /**
   * Delete an official genform from Firestore and server API
   */
  async deleteGenform(genformId: string): Promise<boolean> {
    return this.removeRecord('genforms', genformId);
  }

  /**
   * Verify a Genform BN-238 document directly against Firestore and server DB
   * (Works both when signed in and from public QR verification URLs)
   */
  async verifyGenform(lookup: {
    id?: string;
    serial?: string;
    year?: number;
  }): Promise<OfficialGenformDocument | null> {
    const cleanId = (lookup.id || '').trim();
    const cleanSerial = (lookup.serial || '').trim();

    if (!cleanId && !cleanSerial) return null;

    // 1. Attempt bounded Firestore lookup first
    try {
      const candidates: OfficialGenformDocument[] = [];

      if (cleanId) {
        const directSnap = await getDoc(doc(db, 'genforms', cleanId)).catch((err) => {
          handleFirestoreError(err, OperationType.GET, `genforms/${cleanId}`);
        });
        if (directSnap && directSnap.exists()) {
          const data = directSnap.data() as OfficialGenformDocument;
          candidates.push(data);
          if (data.genformSlNo) {
            const siblingSnap = await getDocs(
              query(
                collection(db, 'genforms'),
                where('genformSlNo', '==', data.genformSlNo),
                limit(25)
              )
            ).catch(() => null);
            if (siblingSnap) {
              siblingSnap.docs.forEach((d) =>
                candidates.push(d.data() as OfficialGenformDocument)
              );
            }
          }
          const matched = findMatchingGenformRecord(candidates, {
            id: cleanId,
            serial: data.genformSlNo,
            year: lookup.year,
          });
          if (matched) return matched;
        }
      }

      if (cleanSerial) {
        const serialSnap = await getDocs(
          query(
            collection(db, 'genforms'),
            where('genformSlNo', '==', cleanSerial),
            limit(25)
          )
        ).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, 'genforms');
        });
        if (serialSnap && !serialSnap.empty) {
          serialSnap.docs.forEach((d) =>
            candidates.push(d.data() as OfficialGenformDocument)
          );
          const matched = findMatchingGenformRecord(candidates, lookup);
          if (matched) return matched;
        }

        const boundedSnap = await getDocs(
          query(collection(db, 'genforms'), limit(200))
        ).catch(() => null);
        if (boundedSnap && !boundedSnap.empty) {
          const allDocs = boundedSnap.docs.map((d) => d.data() as OfficialGenformDocument);
          const matched = findMatchingGenformRecord(allDocs, lookup);
          if (matched) return matched;
        }
      }
    } catch (firestoreErr) {
      console.warn('Firestore verifyGenform fallback to server API:', firestoreErr);
    }

    // 2. Fallback to Express server endpoint
    try {
      const params = new URLSearchParams();
      if (cleanId) params.set('id', cleanId);
      if (cleanSerial) params.set('sl', cleanSerial);
      if (lookup.year) params.set('yr', String(lookup.year));

      const res = await fetch(`/api/verify-genform?${params.toString()}`);
      if (res.ok) {
        const payload = await res.json();
        if (payload?.verified && payload.genform) {
          return payload.genform as OfficialGenformDocument;
        }
      }
    } catch (serverErr) {
      console.warn('Server /api/verify-genform failed:', serverErr);
    }

    return null;
  }

  /**
   * Save or update a monthly MLR, TJRA & LRA sheet in Firestore and server API
   */
  async saveMlrSheet(sheet: MonthlyMlrSheetRecord): Promise<boolean> {
    return this.persistRecord('mlrSheets', sheet.id, sheet);
  }

  /**
   * Delete a monthly MLR, TJRA & LRA sheet from Firestore and server API
   */
  async deleteMlrSheet(sheetId: string): Promise<boolean> {
    return this.removeRecord('mlrSheets', sheetId);
  }

  /**
   * Save or update a daily personnel state snapshot in Firestore and server API
   */
  async saveDailyState(record: DailyPersonnelStateRecord): Promise<boolean> {
    return this.persistRecord('dailyStates', record.id, record);
  }

  /**
   * Delete a daily personnel state snapshot from Firestore and server API
   */
  async deleteDailyState(dateId: string): Promise<boolean> {
    return this.removeRecord('dailyStates', dateId);
  }

  /**
   * Log action
   */
  async logAction(entry: any): Promise<boolean> {
    try {
      if (entry && entry.id) {
        await setDoc(
          doc(db, 'audit_logs', entry.id),
          prepareFirestorePayload(entry)
        ).catch(() => {});
      }
    } catch {
      // ignore audit log write error
    }

    try {
      await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
    } catch {
      // ignore
    }

    return true;
  }

  getIsAvailable(): boolean {
    return this.isAvailable;
  }

  getLastSyncTime(): number {
    return this.lastSyncTime;
  }
}

export const cloudService = new CloudService();
