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
import { INITIAL_BASE_ACCOUNTS, INITIAL_APPLICATIONS, INITIAL_GENFORMS } from '../data/initialData';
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

class CloudService {
  private isAvailable: boolean = true;
  private lastSyncTime: number = 0;
  private isInitialized: boolean = false;

  /**
   * Fetch all cloud data from Firestore with server API fallback
   */
  async getCloudData(): Promise<CloudSyncData | null> {
    try {
      // 1. Attempt Firestore first
      const accountsSnap = await getDocs(collection(db, 'accounts')).catch((err) => {
        handleFirestoreError(err, OperationType.GET, 'accounts');
      });

      const appsSnap = await getDocs(collection(db, 'applications')).catch((err) => {
        handleFirestoreError(err, OperationType.GET, 'applications');
      });

      const genformsSnap = await getDocs(collection(db, 'genforms')).catch((err) => {
        handleFirestoreError(err, OperationType.GET, 'genforms');
      });

      let mlrSheets: MonthlyMlrSheetRecord[] = [];
      try {
        const mlrSnap = await getDocs(collection(db, 'mlr_sheets'));
        mlrSheets = mlrSnap.docs.map((d) => d.data() as MonthlyMlrSheetRecord);
      } catch {
        // fallback if mlr_sheets collection is not yet populated/permitted
      }

      let dailyStates: DailyPersonnelStateRecord[] = [];
      try {
        const dailySnap = await getDocs(collection(db, 'daily_states'));
        dailyStates = dailySnap.docs.map((d) => d.data() as DailyPersonnelStateRecord);
      } catch {
        // fallback if daily_states collection is not yet populated/permitted
      }

      let accounts: UserRoleProfile[] = accountsSnap.docs.map((d) => d.data() as UserRoleProfile);
      let applications: Application[] = appsSnap.docs.map((d) => d.data() as Application);
      let genforms: OfficialGenformDocument[] = genformsSnap.docs.map((d) => d.data() as OfficialGenformDocument);

      // Auto-bootstrap default accounts into Firestore on first empty launch (without seeding sample apps/genforms)
      if (!this.isInitialized && accounts.length === 0) {
        this.isInitialized = true;
        for (const acc of INITIAL_BASE_ACCOUNTS) {
          await setDoc(doc(db, 'accounts', acc.pNo), {
            ...acc,
            ...(acc.pNo === 'admin' ? { freshResetMarker: FRESH_RESET_MARKER } : {}),
          }).catch(() => {});
        }
        accounts = INITIAL_BASE_ACCOUNTS;
        applications = INITIAL_APPLICATIONS;
        genforms = INITIAL_GENFORMS;
      }

      // One-time fresh reset for existing Firestore & Express databases: wipe all pre-existing applications, genforms & audit logs while preserving all accounts
      const adminDoc = accounts.find((a) => a.pNo === 'admin' || a.role === 'admin');
      const localMarker =
        typeof window !== 'undefined' ? window.localStorage.getItem('bn_fresh_reset_marker') : FRESH_RESET_MARKER;
      if ((adminDoc && adminDoc.freshResetMarker !== FRESH_RESET_MARKER) || localMarker !== FRESH_RESET_MARKER) {
        for (const d of appsSnap.docs) {
          await deleteDoc(doc(db, 'applications', d.id)).catch(() => {});
        }
        for (const d of genformsSnap.docs) {
          await deleteDoc(doc(db, 'genforms', d.id)).catch(() => {});
        }
        try {
          const logsSnap = await getDocs(collection(db, 'audit_logs'));
          for (const d of logsSnap.docs) {
            await deleteDoc(doc(db, 'audit_logs', d.id)).catch(() => {});
          }
        } catch {
          // ignore audit_logs read failure
        }

        try {
          await fetch('/api/reset-records', { method: 'POST' });
        } catch {
          // ignore server reset fallback
        }

        if (adminDoc) {
          const updatedAdmin = { ...adminDoc, freshResetMarker: FRESH_RESET_MARKER };
          await setDoc(doc(db, 'accounts', adminDoc.pNo), updatedAdmin).catch(() => {});
          accounts = accounts.map((a) => (a.pNo === adminDoc.pNo ? updatedAdmin : a));
        }
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('bn_fresh_reset_marker', FRESH_RESET_MARKER);
        }
        applications = [];
        genforms = [];
      }

      // Merge any server mlrSheets if Firestore didn't have them
      try {
        const res = await fetch('/api/mlr-sheets');
        if (res.ok) {
          const serverSheets: MonthlyMlrSheetRecord[] = await res.json();
          if (Array.isArray(serverSheets)) {
            const byId = new Map<string, MonthlyMlrSheetRecord>();
            mlrSheets.forEach((s) => byId.set(s.id, s));
            serverSheets.forEach((s) => {
              const existing = byId.get(s.id);
              if (!existing || (s.updatedAt || '') > (existing.updatedAt || '')) {
                byId.set(s.id, s);
              }
            });
            mlrSheets = Array.from(byId.values());
          }
        }
      } catch {
        // ignore server mlr-sheets merge fallback
      }

      // Merge any server dailyStates if Firestore didn't have them
      try {
        const res = await fetch('/api/daily-states');
        if (res.ok) {
          const serverDaily: DailyPersonnelStateRecord[] = await res.json();
          if (Array.isArray(serverDaily)) {
            const byId = new Map<string, DailyPersonnelStateRecord>();
            dailyStates.forEach((d) => byId.set(d.id, d));
            serverDaily.forEach((d) => {
              const existing = byId.get(d.id);
              if (!existing || (d.updatedAt || '') > (existing.updatedAt || '')) {
                byId.set(d.id, d);
              }
            });
            dailyStates = Array.from(byId.values());
          }
        }
      } catch {
        // ignore server daily-states merge fallback
      }

      this.isAvailable = true;
      this.lastSyncTime = Date.now();
      return {
        accounts,
        applications,
        genforms,
        mlrSheets,
        dailyStates,
        updatedAt: new Date().toISOString(),
      };
    } catch (firestoreErr) {
      console.warn('Firestore sync fallback to server API:', firestoreErr);

      // 2. Fallback to Express backend server
      try {
        if (typeof window !== 'undefined' && window.localStorage.getItem('bn_fresh_reset_marker') !== FRESH_RESET_MARKER) {
          await fetch('/api/reset-records', { method: 'POST' }).catch(() => {});
          window.localStorage.setItem('bn_fresh_reset_marker', FRESH_RESET_MARKER);
        }
        const response = await fetch('/api/cloud-data');
        if (response.ok) {
          const data = await response.json();
          this.isAvailable = true;
          this.lastSyncTime = Date.now();
          return data;
        }
      } catch (serverErr) {
        console.warn('Server API fallback failed:', serverErr);
      }

      this.isAvailable = false;
      return null;
    }
  }

  /**
   * Wipe all applications, genforms, and audit logs from Firestore & Express DB while keeping all accounts intact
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
    try {
      // Save to Firestore
      await setDoc(doc(db, 'accounts', account.pNo), account).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `accounts/${account.pNo}`);
      });
    } catch (e) {
      console.warn('Firestore saveAccount notice:', e);
    }

    try {
      // Also save to server DB
      await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(account),
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Delete an account from Firestore and server API
   */
  async deleteAccount(pNo: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'accounts', pNo)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `accounts/${pNo}`);
      });
    } catch (e) {
      console.warn('Firestore deleteAccount notice:', e);
    }

    try {
      await fetch(`/api/accounts/${encodeURIComponent(pNo)}`, {
        method: 'DELETE',
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Save or update an application in Firestore and server API
   */
  async saveApplication(app: Application): Promise<boolean> {
    try {
      await setDoc(doc(db, 'applications', app.id), app).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `applications/${app.id}`);
      });
    } catch (e) {
      console.warn('Firestore saveApplication notice:', e);
    }

    try {
      await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(app),
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Delete an application from Firestore and server API
   */
  async deleteApplication(appId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'applications', appId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `applications/${appId}`);
      });
    } catch (e) {
      console.warn('Firestore deleteApplication notice:', e);
    }

    try {
      await fetch(`/api/applications/${encodeURIComponent(appId)}`, {
        method: 'DELETE',
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Save or update an official genform in Firestore and server API
   */
  async saveGenform(genform: OfficialGenformDocument): Promise<boolean> {
    try {
      await setDoc(doc(db, 'genforms', genform.id), genform).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `genforms/${genform.id}`);
      });
    } catch (e) {
      console.warn('Firestore saveGenform notice:', e);
    }

    try {
      await fetch('/api/genforms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(genform),
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Delete an official genform from Firestore and server API
   */
  async deleteGenform(genformId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'genforms', genformId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `genforms/${genformId}`);
      });
    } catch (e) {
      console.warn('Firestore deleteGenform notice:', e);
    }

    try {
      await fetch(`/api/genforms/${encodeURIComponent(genformId)}`, {
        method: 'DELETE',
      });
    } catch {
      // fallback
    }

    return true;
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
          // Fetch any sibling rows with the same serial to consolidate multi-member orders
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

        // Bounded scan fallback (handles Bengali/English digit or spacing differences)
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
    try {
      await setDoc(doc(db, 'mlr_sheets', sheet.id), sheet).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `mlr_sheets/${sheet.id}`);
      });
    } catch (e) {
      console.warn('Firestore saveMlrSheet notice:', e);
    }

    try {
      await fetch('/api/mlr-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sheet),
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Delete a monthly MLR, TJRA & LRA sheet from Firestore and server API
   */
  async deleteMlrSheet(sheetId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'mlr_sheets', sheetId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `mlr_sheets/${sheetId}`);
      });
    } catch (e) {
      console.warn('Firestore deleteMlrSheet notice:', e);
    }

    try {
      await fetch(`/api/mlr-sheets/${encodeURIComponent(sheetId)}`, {
        method: 'DELETE',
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Save or update a daily personnel state snapshot in Firestore and server API
   */
  async saveDailyState(record: DailyPersonnelStateRecord): Promise<boolean> {
    try {
      await setDoc(doc(db, 'daily_states', record.id), record).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `daily_states/${record.id}`);
      });
    } catch (e) {
      console.warn('Firestore saveDailyState notice:', e);
    }

    try {
      await fetch('/api/daily-states', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Delete a daily personnel state snapshot from Firestore and server API
   */
  async deleteDailyState(dateId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, 'daily_states', dateId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `daily_states/${dateId}`);
      });
    } catch (e) {
      console.warn('Firestore deleteDailyState notice:', e);
    }

    try {
      await fetch(`/api/daily-states/${encodeURIComponent(dateId)}`, {
        method: 'DELETE',
      });
    } catch {
      // fallback
    }

    return true;
  }

  /**
   * Log action
   */
  async logAction(entry: any): Promise<boolean> {
    try {
      if (entry && entry.id) {
        await setDoc(doc(db, 'audit_logs', entry.id), entry).catch(() => {});
      }
    } catch {}

    try {
      await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
    } catch {}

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
