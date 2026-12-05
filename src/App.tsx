import React, { useState, useEffect, useRef } from 'react';
import {
  Application,
  DailyPersonnelStateRecord,
  DailyPersonnelStateSnapshotEntry,
  DailyPersonnelStateSummary,
  MonthlyMlrSheetRecord,
  OfficialGenformDocument,
  StateEditHistoryEntry,
  UserRoleProfile,
} from './types/navy';
import { INITIAL_BASE_ACCOUNTS } from './data/initialData';
import { Header, MainTabType } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { ApplicationsList } from './components/ApplicationsList';
import { ApplicationForm } from './components/ApplicationForm';
import { ManualTaDaCalculator } from './components/ManualTaDaCalculator';
import { GenformArchive } from './components/GenformArchive';
import { GenformDocumentView } from './components/GenformDocumentView';
import { GenformVerificationView } from './components/GenformVerificationView';
import { ApplicationDetailModal } from './components/ApplicationDetailModal';
import { ApplicationEditModal } from './components/ApplicationEditModal';
import { GenformPublisherModal } from './components/GenformPublisherModal';
import { BatchGenformPublisherModal } from './components/BatchGenformPublisherModal';
import { DirectGenformIssuerModal } from './components/DirectGenformIssuerModal';
import { RulesGuideModal } from './components/RulesGuideModal';
import { LoginModal } from './components/LoginModal';
import { LoginScreen } from './components/LoginScreen';
import { RegisterModal } from './components/RegisterModal';
import { BasePersonnelDirectory } from './components/BasePersonnelDirectory';
import { ShipBaseManagerModal } from './components/ShipBaseManagerModal';
import { UserProfileModal } from './components/UserProfileModal';
import { BrowseAuditLogsView } from './components/BrowseAuditLogsView';
import { TaDaFormDocumentView } from './components/TaDaFormDocumentView';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { canUserViewApplication, isSupplyClothingApplication } from './utils/workflowHelper';
import { logBrowseAction } from './utils/auditLogger';
import { formatDateDMY } from './utils/dateHelper';
import { formatTakaBn } from './utils/taDaPolicyHelper';
import {
  consolidateGenformsBySerial,
  extractGenformCycleYear,
  matchesGenformApplicant,
  mergeGenformDocuments,
  normalizeGenformSerialKey,
} from './utils/genformGenerator';
import {
  buildGenformVerificationUrl,
  readVerificationParamsFromLocation,
} from './utils/genformVerification';
import {
  cloudService,
  pickRicherAccount,
  pickRicherApplication,
  pickRicherGenform,
} from './services/cloudService';
import { OfflineIndicator } from './components/OfflineIndicator';
import navyBackgroundFleet from './assets/images/navy_background_1791978565608.jpg';

const getLocalTodayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const computeDailySnapshotSignature = (records: DailyPersonnelStateSnapshotEntry[]): string =>
  records
    .map(
      (r) =>
        `${r.pNo}:${r.serviceStatus}:${r.statusRemarks || ''}:${r.statusIncidentDate || ''}:${r.statusGxoRef || ''}:${r.type}`
    )
    .sort()
    .join('|');

const buildDailyStateSnapshot = (
  dateIso: string,
  accountsList: UserRoleProfile[],
  updatedByName?: string,
  updatedByPNo?: string,
  existingRecord?: DailyPersonnelStateRecord
): DailyPersonnelStateRecord => {
  const eligible = accountsList.filter(
    (a) => a.role === 'applicant_officer' || a.role === 'applicant_sailor'
  );
  const records: DailyPersonnelStateSnapshotEntry[] = eligible.map((acc) => ({
    pNo: acc.pNo,
    nameBn: acc.nameBn,
    nameEn: acc.nameEn,
    rank: acc.rank,
    rankBn: acc.rankBn,
    rankEn: acc.rankEn,
    type: acc.type,
    branchBn: acc.branchBn,
    appointmentBn: acc.appointmentBn,
    baseUnitBn: acc.baseUnitBn,
    residenceType: acc.residenceType,
    dutyPostingType: acc.dutyPostingType,
    photoUrl: acc.photoUrl,
    serviceStatus: acc.serviceStatus || 'present',
    statusRemarks: acc.statusRemarks || '',
    statusIncidentDate: acc.statusIncidentDate || '',
    statusGxoRef: acc.statusGxoRef || '',
    statusUpdatedAt: acc.statusUpdatedAt,
    statusUpdatedBy: acc.statusUpdatedBy,
  }));

  const officers = records.filter((r) => r.type === 'officer');
  const sailors = records.filter((r) => r.type !== 'officer');
  const officersPresent = officers.filter((r) => r.serviceStatus === 'present').length;
  const sailorsPresent = sailors.filter((r) => r.serviceStatus === 'present').length;
  const present = officersPresent + sailorsPresent;
  const total = records.length;
  const leave = records.filter((r) => r.serviceStatus === 'leave').length;

  const summary: DailyPersonnelStateSummary = {
    total,
    present,
    absentTotal: total - present,
    officersTotal: officers.length,
    officersPresent,
    officersAbsent: officers.length - officersPresent,
    sailorsTotal: sailors.length,
    sailorsPresent,
    sailorsAbsent: sailors.length - sailorsPresent,
    leave,
  };

  const nowIso = new Date().toISOString();
  return {
    id: dateIso,
    date: dateIso,
    records,
    summary,
    createdAt: existingRecord?.createdAt || nowIso,
    updatedAt: nowIso,
    updatedByName: updatedByName || existingRecord?.updatedByName,
    updatedByPNo: updatedByPNo || existingRecord?.updatedByPNo,
    ...(existingRecord?.editHistory ? { editHistory: existingRecord.editHistory } : {}),
    ...(existingRecord?.lastEditReason ? { lastEditReason: existingRecord.lastEditReason } : {}),
  };
};

function AppContent() {
  const { language, t } = useLanguage();

  // Base accounts: Synchronized with navy command chain
  const [accounts, setAccounts] = useState<UserRoleProfile[]>(() => {
    const saved = localStorage.getItem('bn_base_accounts_v5');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge in any missing accounts from INITIAL_BASE_ACCOUNTS (e.g. Regulating Office, Genform Cells)
          const merged = [...parsed];
          INITIAL_BASE_ACCOUNTS.forEach((initAcc) => {
            if (!merged.some((a) => a.pNo === initAcc.pNo || a.id === initAcc.id)) {
              merged.push(initAcc);
            }
          });
          return merged;
        }
      } catch (e) {
        // fallback
      }
    }
    localStorage.setItem('bn_base_accounts_v5', JSON.stringify(INITIAL_BASE_ACCOUNTS));
    return INITIAL_BASE_ACCOUNTS;
  });

  // Current logged in user (null by default on initial URL load to force login gate)
  const [currentUser, setCurrentUser] = useState<UserRoleProfile | null>(() => {
    const savedUser = sessionStorage.getItem('bn_current_user');
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        return null;
      }
    }
    return null; // Forces login screen when URL is freshly loaded
  });

  const [currentTab, setCurrentTab] = useState<MainTabType>('dashboard');

  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);

  // Load saved applications from LocalStorage without destructive auto-wipe
  const [applications, setApplications] = useState<Application[]>(() => {
    const saved = localStorage.getItem('bn_genform_applications_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Load genforms from LocalStorage (clean empty start after reset)
  const [genforms, setGenforms] = useState<OfficialGenformDocument[]>(() => {
    const saved = localStorage.getItem('bn_genforms_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Load Monthly MLR/TJRA/LRA Sheets
  const [mlrSheets, setMlrSheets] = useState<MonthlyMlrSheetRecord[]>(() => {
    const saved = localStorage.getItem('bn_mlr_sheets_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Load Archived Daily Personnel States
  const [dailyStates, setDailyStates] = useState<DailyPersonnelStateRecord[]>(() => {
    const saved = localStorage.getItem('bn_daily_states_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const lastAutoDailySigRef = useRef<string>('');
  const syncEpochRef = useRef<number>(0);
  const recentLocalMutationRef = useRef<Map<string, number>>(new Map());
  const genformsRef = useRef<OfficialGenformDocument[]>(genforms);
  useEffect(() => {
    genformsRef.current = genforms;
  }, [genforms]);

  const markLocalMutation = (
    collection: 'accounts' | 'applications' | 'genforms' | 'mlrSheets' | 'dailyStates',
    ids?: string | string[]
  ) => {
    syncEpochRef.current += 1;
    const now = Date.now();
    if (ids) {
      const list = Array.isArray(ids) ? ids : [ids];
      list.forEach((id) => {
        if (id) recentLocalMutationRef.current.set(`${collection}:${id}`, now);
      });
    }
  };

  const isRecentlyMutatedLocally = (
    collection: 'accounts' | 'applications' | 'genforms' | 'mlrSheets' | 'dailyStates',
    id: string
  ): boolean => {
    if (!id) return false;
    if (cloudService.hasPendingSync(collection, id)) return true;
    const ts = recentLocalMutationRef.current.get(`${collection}:${id}`);
    if (!ts) return false;
    if (Date.now() - ts < 90_000) return true;
    recentLocalMutationRef.current.delete(`${collection}:${id}`);
    return false;
  };

  // Modals & Active Views
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [editingApplication, setEditingApplication] = useState<Application | null>(null);
  const [publishingApplication, setPublishingApplication] = useState<Application | null>(null);
  const [batchPublishingApps, setBatchPublishingApps] = useState<Application[] | null>(null);
  const [activeGenformView, setActiveGenformView] = useState<OfficialGenformDocument | null>(null);
  const [genformStartInEditMode, setGenformStartInEditMode] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UserRoleProfile | null>(null);
  const [isBasesManagerOpen, setIsBasesManagerOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [activeTaDaPreviewApp, setActiveTaDaPreviewApp] = useState<Application | null>(null);
  const [isDirectGenformOpen, setIsDirectGenformOpen] = useState(false);
  const [directGenformOptions, setDirectGenformOptions] = useState<{
    selectAll?: boolean;
    mode?: 'joint' | 'individual';
    scope?: 'sailor' | 'officer' | 'all';
  }>({});
  const [lastIssuedDirectBatch, setLastIssuedDirectBatch] = useState<OfficialGenformDocument[]>([]);
  const [verificationRoute, setVerificationRoute] = useState<{
    active: boolean;
    id?: string;
    serial?: string;
    year?: number;
    genform?: OfficialGenformDocument | null;
  }>(() => readVerificationParamsFromLocation());

  useEffect(() => {
    const onPopState = () => {
      setVerificationRoute(readVerificationParamsFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openGenformVerificationView = (target?: OfficialGenformDocument) => {
    if (target) {
      const targetUrl = buildGenformVerificationUrl(target);
      window.history.pushState({}, '', targetUrl);
      setVerificationRoute({
        active: true,
        id: target.id,
        serial: target.genformSlNo,
        year: extractGenformCycleYear(target),
        genform: target,
      });
    } else {
      window.history.pushState({}, '', `${window.location.pathname}?verify=genform`);
      setVerificationRoute({ active: true });
    }
  };

  const closeGenformVerificationView = () => {
    if (window.location.search.includes('verify')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setVerificationRoute({ active: false });
  };

  const isAdmin = currentUser?.role === 'admin' || currentUser?.pNo === 'admin';
  const isApplicant =
    currentUser?.role === 'applicant_officer' ||
    currentUser?.role === 'applicant_sailor';
  const canIssueDirectGenform =
    isAdmin ||
    currentUser?.role === 'genform_cell' ||
    currentUser?.role === 'genform_cell_officers' ||
    currentUser?.role === 'genform_cell_sailors';

  // Cloud Synchronization: Non-destructive merge across Firestore + Express + localStorage
  useEffect(() => {
    let isMounted = true;

    const syncWithCloud = async () => {
      const startEpoch = syncEpochRef.current;
      try {
        const cloudData = await cloudService.getCloudData();
        if (!cloudData || !isMounted) return;
        // Abort merge if a local submit/issue occurred while the remote fetch was in-flight
        if (syncEpochRef.current !== startEpoch) return;

        setIsCloudSynced(true);

        if (Array.isArray(cloudData.accounts) && cloudData.accounts.length > 0) {
          setAccounts((prev) => {
            const byPNo = new Map<string, UserRoleProfile>();
            prev.forEach((acc) => {
              if (!acc?.pNo || cloudService.isDeleted('accounts', acc.pNo)) return;
              if (isRecentlyMutatedLocally('accounts', acc.pNo)) {
                byPNo.set(acc.pNo.toLowerCase(), acc);
              } else {
                byPNo.set(acc.pNo.toLowerCase(), acc);
              }
            });
            cloudData.accounts.forEach((incoming) => {
              if (!incoming?.pNo || cloudService.isDeleted('accounts', incoming.pNo)) return;
              const key = incoming.pNo.toLowerCase();
              const existing = byPNo.get(key);
              if (existing && isRecentlyMutatedLocally('accounts', incoming.pNo)) {
                byPNo.set(key, pickRicherAccount(incoming, existing));
              } else {
                byPNo.set(key, existing ? pickRicherAccount(existing, incoming) : incoming);
              }
            });
            INITIAL_BASE_ACCOUNTS.forEach((initAcc) => {
              const key = initAcc.pNo.toLowerCase();
              if (!byPNo.has(key) && !cloudService.isDeleted('accounts', initAcc.pNo)) {
                byPNo.set(key, initAcc);
              }
            });
            return Array.from(byPNo.values());
          });
        }

        if (Array.isArray(cloudData.applications)) {
          setApplications((prev) => {
            const byId = new Map<string, Application>();
            cloudData.applications.forEach((incoming) => {
              if (!incoming?.id || cloudService.isDeleted('applications', incoming.id)) return;
              byId.set(incoming.id, incoming);
            });
            prev.forEach((localApp) => {
              if (!localApp?.id || cloudService.isDeleted('applications', localApp.id)) return;
              const remote = byId.get(localApp.id);
              if (!remote) {
                if (isRecentlyMutatedLocally('applications', localApp.id)) {
                  byId.set(localApp.id, localApp);
                }
              } else {
                byId.set(localApp.id, pickRicherApplication(remote, localApp));
              }
            });
            return Array.from(byId.values()).sort((a, b) =>
              (b.submissionDate || '').localeCompare(a.submissionDate || '')
            );
          });
        }

        if (Array.isArray(cloudData.genforms)) {
          setGenforms((prev) => {
            const byId = new Map<string, OfficialGenformDocument>();
            cloudData.genforms.forEach((incoming) => {
              if (!incoming?.id || cloudService.isDeleted('genforms', incoming.id)) return;
              byId.set(incoming.id, incoming);
            });
            prev.forEach((localDoc) => {
              if (!localDoc?.id || cloudService.isDeleted('genforms', localDoc.id)) return;
              const remote = byId.get(localDoc.id);
              if (!remote) {
                if (isRecentlyMutatedLocally('genforms', localDoc.id)) {
                  byId.set(localDoc.id, localDoc);
                }
              } else {
                byId.set(localDoc.id, pickRicherGenform(remote, localDoc));
              }
            });
            return consolidateGenformsBySerial(Array.from(byId.values()));
          });
        }

        if (Array.isArray(cloudData.mlrSheets)) {
          setMlrSheets((prev) => {
            const byId = new Map<string, MonthlyMlrSheetRecord>();
            cloudData.mlrSheets!.forEach((incoming) => {
              if (!incoming?.id || cloudService.isDeleted('mlrSheets', incoming.id)) return;
              byId.set(incoming.id, incoming);
            });
            prev.forEach((localSheet) => {
              if (!localSheet?.id || cloudService.isDeleted('mlrSheets', localSheet.id)) return;
              const remote = byId.get(localSheet.id);
              if (!remote) {
                if (isRecentlyMutatedLocally('mlrSheets', localSheet.id)) {
                  byId.set(localSheet.id, localSheet);
                }
              } else if (
                (localSheet.approvalStatus === 'approved' &&
                  remote.approvalStatus !== 'approved') ||
                (localSheet.updatedAt || '') > (remote.updatedAt || '')
              ) {
                byId.set(localSheet.id, localSheet);
              }
            });
            return Array.from(byId.values());
          });
        }

        if (Array.isArray(cloudData.dailyStates)) {
          setDailyStates((prev) => {
            const byId = new Map<string, DailyPersonnelStateRecord>();
            cloudData.dailyStates!.forEach((incoming) => {
              if (!incoming?.id || cloudService.isDeleted('dailyStates', incoming.id)) return;
              byId.set(incoming.id, incoming);
            });
            prev.forEach((localDaily) => {
              if (!localDaily?.id || cloudService.isDeleted('dailyStates', localDaily.id)) return;
              const remote = byId.get(localDaily.id);
              if (!remote) {
                if (isRecentlyMutatedLocally('dailyStates', localDaily.id)) {
                  byId.set(localDaily.id, localDaily);
                }
              } else if ((localDaily.updatedAt || '') > (remote.updatedAt || '')) {
                byId.set(localDaily.id, localDaily);
              }
            });
            return Array.from(byId.values());
          });
        }
      } catch {
        // Fallback to local cache
      }
    };

    syncWithCloud();

    const handleReconnectOrFocus = () => {
      cloudService.flushPendingSync().then(() => syncWithCloud()).catch(() => {});
    };

    window.addEventListener('online', handleReconnectOrFocus);
    window.addEventListener('focus', handleReconnectOrFocus);

    // Poll every 25 seconds for cross-device live sync while conserving Firestore quota
    const pollInterval = setInterval(syncWithCloud, 25000);
    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      window.removeEventListener('online', handleReconnectOrFocus);
      window.removeEventListener('focus', handleReconnectOrFocus);
    };
  }, []);

  // Sync to LocalStorage as instant local mirror (guarded against storage quota errors)
  useEffect(() => {
    try {
      localStorage.setItem('bn_base_accounts_v5', JSON.stringify(accounts));
    } catch {}
  }, [accounts]);

  useEffect(() => {
    try {
      if (currentUser) {
        sessionStorage.setItem('bn_current_user', JSON.stringify(currentUser));
      } else {
        sessionStorage.removeItem('bn_current_user');
      }
    } catch {}
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_genform_applications_v2', JSON.stringify(applications));
    } catch {}
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_genforms_v2', JSON.stringify(genforms));
    } catch {}
  }, [genforms]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_mlr_sheets_v1', JSON.stringify(mlrSheets));
    } catch {}
  }, [mlrSheets]);

  useEffect(() => {
    try {
      localStorage.setItem('bn_daily_states_v1', JSON.stringify(dailyStates));
    } catch {}
  }, [dailyStates]);

  // Automatically save & maintain today's Daily Personnel State snapshot every day
  useEffect(() => {
    const eligible = accounts.filter(
      (a) => a.role === 'applicant_officer' || a.role === 'applicant_sailor'
    );
    if (eligible.length === 0) return;

    const todayIso = getLocalTodayIso();
    const existingToday = dailyStates.find((d) => d.date === todayIso || d.id === todayIso);
    const nextSnapshot = buildDailyStateSnapshot(
      todayIso,
      accounts,
      currentUser?.nameBn || 'অটো-সেভ সিস্টেম',
      currentUser?.pNo || 'system',
      existingToday
    );
    const nextSig = `${todayIso}::${computeDailySnapshotSignature(nextSnapshot.records)}`;
    const existingSig = existingToday
      ? `${todayIso}::${computeDailySnapshotSignature(existingToday.records)}`
      : '';

    if (existingToday && existingSig === nextSig) {
      lastAutoDailySigRef.current = nextSig;
      return;
    }
    if (lastAutoDailySigRef.current === nextSig) return;
    lastAutoDailySigRef.current = nextSig;

    setDailyStates((prev) => {
      const idx = prev.findIndex((d) => d.date === todayIso || d.id === todayIso);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextSnapshot;
        return copy;
      }
      return [nextSnapshot, ...prev];
    });
    cloudService.saveDailyState(nextSnapshot);
  }, [accounts, dailyStates, currentUser?.nameBn, currentUser?.pNo]);

  // Redirect non-applicants out of 'new_app', 'ta_da', 'ta_da_manual' if role changes
  useEffect(() => {
    if (
      currentUser &&
      !isApplicant &&
      (currentTab === 'new_app' ||
        currentTab === 'ta_da' ||
        currentTab === 'ta_da_manual')
    ) {
      setCurrentTab('dashboard');
    }
  }, [currentUser, isApplicant, currentTab]);

  // Log tab changes for Admin telemetry
  const handleTabChange = (tab: MainTabType) => {
    // STRICT RULE: Only applicants can access 'new_app', 'ta_da', and 'ta_da_manual'
    if (
      (tab === 'new_app' || tab === 'ta_da' || tab === 'ta_da_manual') &&
      !isApplicant
    ) {
      setCurrentTab('dashboard');
      return;
    }
    // STRICT RULE: Directory ('ইউজার ও একাউন্টস') is ONLY accessible by Admin ID
    if (tab === 'directory' && !isAdmin) {
      setCurrentTab('dashboard');
      return;
    }
    if (tab === 'logs' && !isAdmin) {
      setCurrentTab('dashboard');
      return;
    }

    setCurrentTab(tab);
    setActiveGenformView(null);
    if (currentUser) {
      const tabLabels: Record<string, string> = {
        dashboard: 'ড্যাশবোর্ড',
        applications: 'আবেদনপত্র তালিকা',
        new_app: 'নতুন আবেদন ফরম',
        ta_da: 'ভ্রমণ ও দৈনিক ভাতা (TA/DA)',
        ta_da_manual: 'ম্যানুয়াল ভ্রমণ ও দৈনিক ভাতা (TA/DA)',
        archive: 'জেনফর্ম ২৩৮ আর্কাইভ',
        directory: 'ইউজার ও একাউন্টস ডিরেক্টরি',
        logs: 'ব্রাউজিং ও এক্সেস অডিট লগ',
      };
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: 'পেজ / ফিচার পরিদর্শন',
        pageOrFeature: tabLabels[tab] || tab,
      });
    }
  };

  // Handle user creation by Admin -> Immediately stored in Cloud DB
  const handleRegisterAccount = (newAccount: UserRoleProfile) => {
    markLocalMutation('accounts', newAccount.pNo);
    setAccounts((prev) => [newAccount, ...prev.filter((a) => a.pNo !== newAccount.pNo)]);
    cloudService.saveAccount(newAccount); // Universal Cloud sync
    setIsRegisterOpen(false);
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `নতুন ক্লাউড একাউন্ট সৃষ্টি (${newAccount.pNo} - ${newAccount.role})`,
        pageOrFeature: 'ব্যবহারকারী ব্যবস্থাপনা',
      });
    }
  };

  // Handle user edit/update by Admin -> Immediately stored in Cloud DB
  const handleUpdateAccount = (updatedAccount: UserRoleProfile) => {
    markLocalMutation('accounts', updatedAccount.pNo);
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === updatedAccount.id ? updatedAccount : acc))
    );
    cloudService.saveAccount(updatedAccount); // Universal Cloud sync
    if (currentUser?.id === updatedAccount.id) {
      setCurrentUser(updatedAccount);
    }
    setEditingAccount(null);
  };

  // Handle user deletion by Admin (cannot delete root admin) -> Stored in Cloud DB
  const handleDeleteAccount = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (target?.pNo === 'admin') {
      alert(
        language === 'bn'
          ? 'সুপার অ্যাডমিন একাউন্ট মুছে ফেলা যাবে না!'
          : 'Root Admin account cannot be deleted!'
      );
      return;
    }
    markLocalMutation('accounts');
    if (target) {
      cloudService.deleteAccount(target.pNo); // Universal Cloud sync
    }
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `একাউন্ট অপসারণ (${target?.pNo || accountId})`,
        pageOrFeature: 'ব্যবহারকারী ব্যবস্থাপনা',
      });
    }
    if (currentUser?.id === accountId) {
      handleLogout();
    }
  };

  // Handle member login
  const handleLogin = (account: UserRoleProfile) => {
    setCurrentUser(account);
    sessionStorage.setItem('bn_current_user', JSON.stringify(account));
    setIsLoginOpen(false);
    logBrowseAction({
      pNo: account.pNo,
      userName: account.nameBn,
      userRole: account.role,
      action: 'সিস্টেমে সফল লগইন (Login)',
      pageOrFeature: 'লগইন স্ক্রিন',
    });
  };

  // Handle member logout
  const handleLogout = () => {
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: 'সিস্টেম হতে লগআউট (Logout)',
        pageOrFeature: 'লগআউট',
      });
    }
    setCurrentUser(null);
    sessionStorage.removeItem('bn_current_user');
    setSelectedApplication(null);
    setEditingApplication(null);
    setActiveGenformView(null);
  };

  // Save or Approve Monthly MLR / TJRA / LRA Sheet to Cloud DB + LocalStorage
  const handleSaveMlrSheet = async (sheet: MonthlyMlrSheetRecord): Promise<boolean> => {
    markLocalMutation('mlrSheets', sheet.id);
    setMlrSheets((prev) => {
      const idx = prev.findIndex((s) => s.id === sheet.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = sheet;
        return next;
      }
      return [sheet, ...prev];
    });
    const ok = await cloudService.saveMlrSheet(sheet);
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action:
          sheet.lastEditReason
            ? `মাসিক MLR/TJRA/LRA অ্যাডমিন সংশোধন (${sheet.month}/${sheet.year} · কারণ: ${sheet.lastEditReason})`
            : sheet.approvalStatus === 'approved'
            ? `মাসিক MLR/TJRA/LRA সংরক্ষণ (${sheet.month}/${sheet.year})`
            : `মাসিক MLR/TJRA/LRA খসড়া সংরক্ষণ (${sheet.month}/${sheet.year})`,
        pageOrFeature: 'মাসিক MLR, TJRA ও LRA তালিকা',
      });
    }
    return ok;
  };

  // Delete saved Monthly MLR/TJRA/LRA sheet (Admin only)
  const handleDeleteMlrSheet = async (sheetId: string): Promise<boolean> => {
    if (!isAdmin) return false;
    markLocalMutation('mlrSheets');
    setMlrSheets((prev) => prev.filter((s) => s.id !== sheetId));
    const ok = await cloudService.deleteMlrSheet(sheetId);
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `মাসিক MLR/TJRA/LRA তালিকা মুছে ফেলা (${sheetId})`,
        pageOrFeature: 'মাসিক MLR, TJRA ও LRA তালিকা',
      });
    }
    return ok;
  };

  // Delete saved Daily Personnel State record (Admin only)
  const handleDeleteDailyState = async (dateId: string) => {
    if (!isAdmin) return;
    markLocalMutation('dailyStates');
    setDailyStates((prev) => prev.filter((d) => d.id !== dateId && d.date !== dateId));
    await cloudService.deleteDailyState(dateId);
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `দৈনিক পার্সোনেল স্টেট মুছে ফেলা (${dateId})`,
        pageOrFeature: 'দৈনিক পার্সোনেল স্টেট বোর্ড',
      });
    }
  };

  // Create new application
  const handleCreateApplication = (newApp: Application, stayOnTaDa: boolean = false) => {
    markLocalMutation('applications', newApp.id);
    setApplications((prev) => [newApp, ...prev.filter((a) => a.id !== newApp.id)]);
    cloudService.saveApplication(newApp); // Universal Cloud sync
    if (stayOnTaDa) {
      setActiveTaDaPreviewApp(newApp);
    } else {
      handleTabChange('applications');
    }
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `নতুন আবেদন দাখিল (${newApp.trackingNumber})`,
        pageOrFeature: stayOnTaDa ? 'ভ্রমণ ও দৈনিক ভাতা (TA/DA)' : 'আবেদন ফরম',
      });
    }
  };

  // Save edited application
  const handleSaveEditedApplication = (updatedApp: Application) => {
    markLocalMutation('applications', updatedApp.id);
    setApplications((prev) =>
      prev.map((app) => (app.id === updatedApp.id ? updatedApp : app))
    );
    cloudService.saveApplication(updatedApp); // Universal Cloud sync
    if (selectedApplication?.id === updatedApp.id) {
      setSelectedApplication(updatedApp);
    }
    setEditingApplication(null);
  };

  // Delete application
  const handleDeleteApplication = (appId: string) => {
    markLocalMutation('applications');
    setApplications((prev) => prev.filter((app) => app.id !== appId));
    cloudService.deleteApplication(appId); // Universal Cloud sync
    if (selectedApplication?.id === appId) {
      setSelectedApplication(null);
    }
    if (editingApplication?.id === appId) {
      setEditingApplication(null);
    }
  };

  // Multi-tier forwarding application (DO Officers, ADO, DO Sailors, XO)
  const handleForward = (appId: string, comments: string, targetStage: string) => {
    markLocalMutation('applications', appId);
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const stageLabelsBn: Record<string, string> = {
            'Divisional Officer (Sailors)': 'সহকারী বিভাগীয় কর্মকর্তা যাচাই ও অগ্রগামী',
            'Regulating Office': 'বিভাগীয় কর্মকর্তা সুপারিশ ও রেগুলেটিং অফিসে অগ্রগামী',
            'Supply Officer': 'বিভাগীয় কর্মকর্তা সুপারিশ ও সরবরাহ কর্মকর্তার সদয় অনুমোদনে অগ্রগামী',
            'Executive Officer':
              currentUser?.role === 'regulating_office'
                ? 'রেগুলেটিং অফিস যাচাই ও নির্বাহী কর্মকর্তার সদয় পর্যালোচনায় অগ্রগামী'
                : 'বিভাগীয় কর্মকর্তা সুপারিশ ও অগ্রগামী',
            'Commanding Officer': 'নির্বাহী কর্মকর্তা পর্যালোচনা ও অধিনায়কের সদয় অনুমোদনে অগ্রগামী',
          };

          const newStep = {
            stage: targetStage,
            stageBn: stageLabelsBn[targetStage] || `${targetStage} পর্যালোচনা ও অগ্রগামী`,
            officerNameBn: currentUser?.nameBn || 'কর্তব্যরত কর্মকর্তা',
            officerRankBn: currentUser?.rankBn || '',
            actorRole: currentUser?.role,
            targetRole:
              targetStage === 'Commanding Officer'
                ? 'commanding_officer'
                : targetStage === 'Executive Officer'
                ? 'executive_officer'
                : targetStage === 'Supply Officer'
                ? 'supply_officer'
                : targetStage === 'Regulating Office'
                ? 'regulating_office'
                : 'divisional_officer_sailors',
            status: 'forwarded' as const,
            comments:
              comments ||
              (language === 'bn'
                ? 'নিয়মানুযায়ী সুপারিশপূর্বক পরবর্তী প্রশাসনিক বিবেচনার জন্য অগ্রগামী করা হলো।'
                : 'Recommended and forwarded for next review.'),
            timestamp: new Date().toISOString().split('T')[0],
          };

          const updatedApp: Application = {
            ...app,
            status: 'under_review',
            approvalChain: [...app.approvalChain, newStep],
          };
          cloudService.saveApplication(updatedApp); // Universal Cloud sync
          return updatedApp;
        }
        return app;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `আবেদন অগ্রগামী (${targetStage})`,
        pageOrFeature: 'আবেদনপত্র অনুমোদন চেইন',
      });
    }

    setSelectedApplication(null);
  };

  // Update Personnel Service Status & Remarks (Same-day only for Regulating Office; Any date with reason for Admin)
  const handleUpdatePersonnelState = (
    pNo: string,
    serviceStatus: 'present' | 'absent' | 'leave' | 'ty_duty' | 'break_out' | 'awol' | 'hospital' | 'custody',
    statusRemarks: string,
    statusIncidentDate: string,
    statusGxoRef: string,
    options?: { targetDate?: string; adminReason?: string }
  ) => {
    const todayIso = getLocalTodayIso();
    const effectiveDate = options?.targetDate || todayIso;
    const isHistorical = effectiveDate !== todayIso;
    const nowIso = new Date().toISOString();
    const updatedBy = currentUser?.nameBn || 'রেগুলেটিং অফিস';

    if (isHistorical && !isAdmin) {
      return;
    }

    const existingRecord = dailyStates.find(
      (d) => d.date === effectiveDate || d.id === effectiveDate
    );
    const trimmedReason = options?.adminReason?.trim();
    const newHistoryEntry: StateEditHistoryEntry | null =
      isAdmin && trimmedReason
        ? {
            id: `state_edit_${Date.now()}`,
            editedByName: currentUser?.nameBn || 'সিস্টেম অ্যাডমিন',
            editedByPNo: currentUser?.pNo || 'admin',
            editedByRank: currentUser?.rankBn || currentUser?.rank || 'Admin',
            reason: trimmedReason,
            editedAt: nowIso,
            actionType: 'edit',
          }
        : null;

    if (isHistorical) {
      if (!newHistoryEntry) return;
      const baseRecord =
        existingRecord ||
        buildDailyStateSnapshot(effectiveDate, accounts, updatedBy, currentUser?.pNo);
      const updatedRecords: DailyPersonnelStateSnapshotEntry[] = baseRecord.records.map((rec) =>
        rec.pNo.toLowerCase() === pNo.toLowerCase()
          ? {
              ...rec,
              serviceStatus,
              statusRemarks,
              statusIncidentDate,
              statusGxoRef,
              statusUpdatedAt: nowIso,
              statusUpdatedBy: updatedBy,
            }
          : rec
      );
      const officers = updatedRecords.filter((r) => r.type === 'officer');
      const sailors = updatedRecords.filter((r) => r.type !== 'officer');
      const officersPresent = officers.filter((r) => r.serviceStatus === 'present').length;
      const sailorsPresent = sailors.filter((r) => r.serviceStatus === 'present').length;
      const present = officersPresent + sailorsPresent;
      const total = updatedRecords.length;
      const leave = updatedRecords.filter((r) => r.serviceStatus === 'leave').length;

      const updatedHistorical: DailyPersonnelStateRecord = {
        ...baseRecord,
        records: updatedRecords,
        summary: {
          total,
          present,
          absentTotal: total - present,
          officersTotal: officers.length,
          officersPresent,
          officersAbsent: officers.length - officersPresent,
          sailorsTotal: sailors.length,
          sailorsPresent,
          sailorsAbsent: sailors.length - sailorsPresent,
          leave,
        },
        updatedAt: nowIso,
        updatedByName: updatedBy,
        updatedByPNo: currentUser?.pNo || 'admin',
        editHistory: [newHistoryEntry, ...(baseRecord.editHistory || [])],
        lastEditReason: trimmedReason,
      };

      markLocalMutation('dailyStates', effectiveDate);
      setDailyStates((prev) => {
        const idx = prev.findIndex((d) => d.date === effectiveDate || d.id === effectiveDate);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updatedHistorical;
          return copy;
        }
        return [updatedHistorical, ...prev];
      });
      cloudService.saveDailyState(updatedHistorical);

      if (currentUser) {
        logBrowseAction({
          pNo: currentUser.pNo,
          userName: currentUser.nameBn,
          userRole: currentUser.role,
          action: `পূর্ববর্তী পার্সোনেল স্টেট সংশোধন (${effectiveDate} · ${pNo}: ${serviceStatus} · কারণ: ${trimmedReason})`,
          pageOrFeature: 'দৈনিক পার্সোনেল স্টেট আর্কাইভ',
        });
      }
      return;
    }

    let savedTargetAccount: UserRoleProfile | null = null;
    const nextAccountsList = accounts.map((acc) => {
      if (acc.pNo.toLowerCase() === pNo.toLowerCase()) {
        savedTargetAccount = {
          ...acc,
          serviceStatus,
          statusRemarks,
          statusIncidentDate,
          statusGxoRef,
          statusUpdatedAt: nowIso,
          statusUpdatedBy: updatedBy,
        };
        return savedTargetAccount;
      }
      return acc;
    });
    markLocalMutation('accounts', pNo);
    markLocalMutation('dailyStates', todayIso);
    setAccounts(nextAccountsList);
    try {
      localStorage.setItem('bn_base_accounts_v5', JSON.stringify(nextAccountsList));
    } catch {}

    if (savedTargetAccount) {
      cloudService.saveAccount(savedTargetAccount);
      if (currentUser && currentUser.pNo.toLowerCase() === pNo.toLowerCase()) {
        setCurrentUser(savedTargetAccount);
      }
    }

    const existingHistory = existingRecord?.editHistory || [];
    const mergedRecordMeta: DailyPersonnelStateRecord | undefined = existingRecord
      ? {
          ...existingRecord,
          editHistory: newHistoryEntry ? [newHistoryEntry, ...existingHistory] : existingHistory,
          lastEditReason: trimmedReason || existingRecord.lastEditReason,
        }
      : newHistoryEntry
      ? {
          id: todayIso,
          date: todayIso,
          records: [],
          summary: {
            total: 0,
            present: 0,
            absentTotal: 0,
            officersTotal: 0,
            officersPresent: 0,
            officersAbsent: 0,
            sailorsTotal: 0,
            sailorsPresent: 0,
            sailorsAbsent: 0,
            leave: 0,
          },
          createdAt: nowIso,
          updatedAt: nowIso,
          editHistory: [newHistoryEntry],
          lastEditReason: trimmedReason,
        }
      : undefined;

    const todaySnapshot = buildDailyStateSnapshot(
      todayIso,
      nextAccountsList,
      updatedBy,
      currentUser?.pNo,
      mergedRecordMeta
    );
    lastAutoDailySigRef.current = `${todayIso}::${computeDailySnapshotSignature(todaySnapshot.records)}`;
    setDailyStates((prev) => {
      const idx = prev.findIndex((d) => d.date === todayIso || d.id === todayIso);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = todaySnapshot;
        return copy;
      }
      return [todaySnapshot, ...prev];
    });
    cloudService.saveDailyState(todaySnapshot);

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `পার্সোনেল স্টেট পরিবর্তন (${pNo}: ${serviceStatus}${
          trimmedReason ? ` · কারণ: ${trimmedReason}` : ''
        })`,
        pageOrFeature: 'দৈনিক পার্সোনেল স্টেট বোর্ড',
      });
    }
  };

  // Approve application (CO, XO, or Supply Officer for clothing items without Genform)
  const handleApprove = (appId: string, comments: string) => {
    markLocalMutation('applications', appId);
    const isXO = currentUser?.role === 'executive_officer';
    const isSupplyOfficerUser = currentUser?.role === 'supply_officer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const isSupplyApproval = isSupplyOfficerUser || app.category === 'clothing';
          const newStep = {
            stage: isSupplyApproval
              ? 'Supply Officer Approval'
              : isXO
              ? 'Executive Officer Approval'
              : 'Commanding Officer Approval',
            stageBn: isSupplyApproval
              ? 'সরবরাহ কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদন (কোনো জেনফর্ম জারি হবে না)'
              : isXO
              ? 'নির্বাহী কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদন (জেনফর্ম জারির নির্দেশ)'
              : 'অধিনায়ক কর্তৃক চূড়ান্ত অনুমোদন (জেনফর্ম জারির নির্দেশ)',
            officerNameBn:
              currentUser?.nameBn ||
              (isSupplyApproval
                ? 'সরবরাহ কর্মকর্তা (Supply Officer)'
                : isXO
                ? 'নির্বাহী কর্মকর্তা (XO)'
                : 'অধিনায়ক (কমান্ডিং অফিসার)'),
            officerRankBn:
              currentUser?.rankBn ||
              (isSupplyApproval ? 'Lt Cdr, (S), BN' : isXO ? 'Cdr BN' : 'Capt BN'),
            actorRole: currentUser?.role,
            status: 'approved' as const,
            comments:
              comments ||
              (isSupplyApproval
                ? language === 'bn'
                  ? 'আবেদনটি সরবরাহ কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদিত হলো। সরকারি ক্লোথিং আইটেম পরিবর্তনের নিয়মানুযায়ী স্টোর থেকে ইস্যুর কার্যক্রম গ্রহণ করা হইবে (এই আবেদনের প্রেক্ষিতে কোনো জেনফর্ম জারি হবে না)।'
                  : 'Clothing item exchange application approved by Supply Officer. No Genform will be issued for this request.'
                : language === 'bn'
                ? `আবেদনটি ${isXO ? 'নির্বাহী কর্মকর্তা' : 'অধিনায়ক'} কর্তৃক অনুমোদিত হলো। সাধারণ তথ্য (বাঃ নৌঃ ২৩৮)${app.category === 'leave' ? ' ও ছুটির ছাড়পত্র' : ''} জারির জন্য জেনফর্ম ইস্যু সেলকে নির্দেশ প্রদান করা হলো।`
                : `Application approved by ${isXO ? 'Executive Officer' : 'Commanding Officer'}. Directed to Genform Issue Cell for Form BN-238 promulgation.`),
            timestamp: new Date().toISOString().split('T')[0],
          };

          const updatedApp: Application = {
            ...app,
            status: 'approved',
            approvalChain: [...app.approvalChain, newStep],
          };
          cloudService.saveApplication(updatedApp); // Universal Cloud sync
          return updatedApp;
        }
        return app;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `আবেদন চূড়ান্ত অনুমোদন (${
          isSupplyOfficerUser
            ? 'সরবরাহ কর্মকর্তা - Supply Officer'
            : isXO
            ? 'নির্বাহী কর্মকর্তা - XO'
            : 'অধিনায়ক - CO'
        })`,
        pageOrFeature: isSupplyOfficerUser
          ? 'সরবরাহ কর্মকর্তা অনুমোদন'
          : isXO
          ? 'নির্বাহী কর্মকর্তা অনুমোদন'
          : 'কমান্ডিং অফিসার অনুমোদন',
      });
    }

    setSelectedApplication(null);
  };

  // Batch approve multiple selected applications (CO, XO, or Supply Officer)
  const handleBatchApprove = (appIds: string[], commonComment: string): number => {
    if (!appIds || appIds.length === 0) return 0;
    const isXO = currentUser?.role === 'executive_officer';
    const isSupplyOfficerUser = currentUser?.role === 'supply_officer';
    const isCO = currentUser?.role === 'commanding_officer';
    if (!isXO && !isSupplyOfficerUser && !isCO) return 0;

    const targetIdSet = new Set(appIds);
    const todayDateStr = new Date().toISOString().split('T')[0];
    const matchedIds = applications
      .filter(
        (app) =>
          targetIdSet.has(app.id) &&
          (app.status === 'submitted' || app.status === 'under_review')
      )
      .map((app) => app.id);

    if (matchedIds.length === 0) return 0;
    markLocalMutation('applications', matchedIds);
    const matchedSet = new Set(matchedIds);

    setApplications((prev) =>
      prev.map((app) => {
        if (!matchedSet.has(app.id)) return app;
        const isSupplyApproval = isSupplyOfficerUser || app.category === 'clothing';
        const newStep = {
          stage: isSupplyApproval
            ? 'Supply Officer Approval'
            : isXO
            ? 'Executive Officer Approval'
            : 'Commanding Officer Approval',
          stageBn: isSupplyApproval
            ? 'সরবরাহ কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদন (কোনো জেনফর্ম জারি হবে না)'
            : isXO
            ? 'নির্বাহী কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদন (জেনফর্ম জারির নির্দেশ)'
            : 'অধিনায়ক কর্তৃক চূড়ান্ত অনুমোদন (জেনফর্ম জারির নির্দেশ)',
          officerNameBn:
            currentUser?.nameBn ||
            (isSupplyApproval
              ? 'সরবরাহ কর্মকর্তা (Supply Officer)'
              : isXO
              ? 'নির্বাহী কর্মকর্তা (XO)'
              : 'অধিনায়ক (কমান্ডিং অফিসার)'),
          officerRankBn:
            currentUser?.rankBn ||
            (isSupplyApproval ? 'Lt Cdr, (S), BN' : isXO ? 'Cdr BN' : 'Capt BN'),
          actorRole: currentUser?.role,
          status: 'approved' as const,
          comments:
            commonComment ||
            (isSupplyApproval
              ? language === 'bn'
                ? 'আবেদনটি সরবরাহ কর্মকর্তা কর্তৃক চূড়ান্ত অনুমোদিত হলো। সরকারি ক্লোথিং আইটেম পরিবর্তনের নিয়মানুযায়ী স্টোর থেকে ইস্যুর কার্যক্রম গ্রহণ করা হইবে (এই আবেদনের প্রেক্ষিতে কোনো জেনফর্ম জারি হবে না)।'
                : 'Clothing item exchange application approved by Supply Officer. No Genform will be issued for this request.'
              : language === 'bn'
              ? `আবেদনটি ${isXO ? 'নির্বাহী কর্মকর্তা' : 'অধিনায়ক'} কর্তৃক অনুমোদিত হলো। সাধারণ তথ্য (বাঃ নৌঃ ২৩৮)${app.category === 'leave' ? ' ও ছুটির ছাড়পত্র' : ''} জারির জন্য জেনফর্ম ইস্যু সেলকে নির্দেশ প্রদান করা হলো।`
              : `Application approved by ${isXO ? 'Executive Officer' : 'Commanding Officer'}. Directed to Genform Issue Cell for Form BN-238 promulgation.`),
          timestamp: todayDateStr,
        };

        const updatedApp: Application = {
          ...app,
          status: 'approved',
          approvalChain: [...app.approvalChain, newStep],
        };
        cloudService.saveApplication(updatedApp);
        return updatedApp;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `ব্যাচ অনুমোদন (${matchedIds.length}টি আবেদন · ${
          isSupplyOfficerUser
            ? 'সরবরাহ কর্মকর্তা'
            : isXO
            ? 'নির্বাহী কর্মকর্তা - XO'
            : 'অধিনায়ক - CO'
        })`,
        pageOrFeature: 'আবেদনসমূহের তালিকা (ব্যাচ অনুমোদন)',
      });
    }

    return matchedIds.length;
  };

  // Reject application
  const handleReject = (appId: string, reason: string) => {
    markLocalMutation('applications', appId);
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const newStep = {
            stage: 'Application Rejected',
            stageBn: 'প্রত্যাখ্যান ও পর্যবেক্ষণ',
            officerNameBn: currentUser?.nameBn || 'নৌ কর্তৃপক্ষ',
            officerRankBn: currentUser?.rankBn || '',
            actorRole: currentUser?.role,
            status: 'rejected' as const,
            comments:
              reason ||
              (language === 'bn'
                ? 'প্রশাসনিক ও সেবা বিধিমালা অনুযায়ী আবেদনটি অনুমোদনযোগ্য নয়।'
                : 'Application rejected under naval regulations.'),
            timestamp: new Date().toISOString().split('T')[0],
          };

          const updatedApp: Application = {
            ...app,
            status: 'rejected',
            approvalChain: [...app.approvalChain, newStep],
          };
          cloudService.saveApplication(updatedApp); // Universal Cloud sync
          return updatedApp;
        }
        return app;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: 'আবেদন প্রত্যাখ্যান (Reject)',
        pageOrFeature: 'আবেদন পর্যালোচনা',
      });
    }

    setSelectedApplication(null);
  };

  // Promulgate Genform (Sole privilege of Genform Issue Officer)
  const handlePublishGenform = (publishedDoc: OfficialGenformDocument) => {
    const incomingKey = normalizeGenformSerialKey(
      publishedDoc.genformSlNo,
      extractGenformCycleYear(publishedDoc)
    );
    const existingMatch = genformsRef.current.find(
      (g) =>
        g.id === publishedDoc.id ||
        (incomingKey &&
          normalizeGenformSerialKey(g.genformSlNo, extractGenformCycleYear(g)) === incomingKey)
    );

    const finalDoc = existingMatch
      ? mergeGenformDocuments(existingMatch, publishedDoc)
      : publishedDoc;

    const targetAppIds = new Set(
      [
        ...(finalDoc.linkedApplicationIds || []),
        ...(finalDoc.applicationId ? [finalDoc.applicationId] : []),
        ...(publishedDoc.linkedApplicationIds || []),
        ...(publishedDoc.applicationId ? [publishedDoc.applicationId] : []),
      ].filter(Boolean)
    );

    markLocalMutation('genforms', finalDoc.id);
    markLocalMutation('applications', Array.from(targetAppIds));

    setGenforms((prev) => {
      if (existingMatch) {
        return prev.map((g) => (g.id === existingMatch.id ? finalDoc : g));
      }
      return [finalDoc, ...prev];
    });
    cloudService.saveGenform(finalDoc); // Universal Cloud sync

    setApplications((prev) =>
      prev.map((app) => {
        if (targetAppIds.has(app.id)) {
          const updatedApp: Application = {
            ...app,
            status: 'promulgated',
            generatedGenform: finalDoc,
          };
          cloudService.saveApplication(updatedApp); // Universal Cloud sync
          return updatedApp;
        }
        return app;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `জেনফর্ম বাঃ নৌঃ ২৩৮ জারি (${finalDoc.genformSlNo})`,
        pageOrFeature: 'জেনফর্ম ইস্যু সেল',
      });
    }

    setPublishingApplication(null);
    setActiveGenformView(finalDoc);
  };

  // Clothing Office one-time item issuance (permanently locked once issued)
  const handleIssueClothingItems = (appId: string, remarks: string) => {
    const target = applications.find((a) => a.id === appId);
    if (
      !target ||
      target.clothingIssued ||
      target.status !== 'approved' ||
      !isSupplyClothingApplication(target)
    ) {
      return;
    }
    markLocalMutation('applications', appId);

    const todayDateStr = new Date().toISOString().split('T')[0];
    const trimmedRemarks = remarks.trim();
    const issueStep = {
      stage: 'Clothing Office Item Issuance',
      stageBn: 'ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন (মালামাল ইস্যু হয়েছে)',
      officerNameBn: currentUser?.nameBn || 'ক্লোথিং অফিস (Clothing Office)',
      officerRankBn: currentUser?.rankBn || currentUser?.rank || 'Clothing Office',
      actorRole: 'clothing_office' as const,
      status: 'approved' as const,
      comments:
        trimmedRemarks ||
        'সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত আবেদন অনুযায়ী ক্লোথিং স্টোর হতে মালামাল ইস্যু হয়েছে। এই আবেদনের প্রেক্ষিতে পরবর্তীতে পুনরায় মালামাল ইস্যু বন্ধ করা হলো।',
      timestamp: todayDateStr,
    };

    const updatedApp: Application = {
      ...target,
      clothingIssued: true,
      clothingIssuedAt: todayDateStr,
      clothingIssuedByName: currentUser?.nameBn || 'ক্লোথিং অফিস',
      clothingIssuedByRank: currentUser?.rankBn || currentUser?.rank || '',
      clothingIssuedByPNo: currentUser?.pNo || '',
      clothingIssueRemarks: trimmedRemarks,
      approvalChain: [...target.approvalChain, issueStep],
    };

    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? updatedApp : a))
    );
    setSelectedApplication((prev) => (prev?.id === appId ? updatedApp : prev));
    cloudService.saveApplication(updatedApp);

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `ক্লোথিং মালামাল ইস্যু সম্পন্ন (${target.trackingNumber} · ${target.applicant.nameBn})`,
        pageOrFeature: 'ক্লোথিং অফিস ইস্যু',
      });
    }
  };

  // Batch & Multi-category Genform promulgation from selected applications
  const handleBatchPublishGenforms = (publishedDocs: OfficialGenformDocument[]) => {
    if (!publishedDocs || publishedDocs.length === 0) return;

    const mergedAll = consolidateGenformsBySerial([...publishedDocs, ...genformsRef.current]);
    const docByAppId = new Map<string, OfficialGenformDocument>();

    publishedDocs.forEach((pDoc) => {
      const pKey = normalizeGenformSerialKey(
        pDoc.genformSlNo,
        extractGenformCycleYear(pDoc)
      );
      const savedDoc =
        mergedAll.find(
          (m) =>
            m.id === pDoc.id ||
            (pKey &&
              normalizeGenformSerialKey(m.genformSlNo, extractGenformCycleYear(m)) === pKey)
        ) || pDoc;

      const appIds = [
        ...(savedDoc.linkedApplicationIds || []),
        ...(savedDoc.applicationId ? [savedDoc.applicationId] : []),
        ...(pDoc.linkedApplicationIds || []),
        ...(pDoc.applicationId ? [pDoc.applicationId] : []),
      ].filter(Boolean);

      appIds.forEach((id) => docByAppId.set(id, savedDoc));
    });

    const touchedDocs = mergedAll.filter((doc) =>
      publishedDocs.some(
        (n) =>
          n.id === doc.id ||
          normalizeGenformSerialKey(n.genformSlNo, extractGenformCycleYear(n)) ===
            normalizeGenformSerialKey(doc.genformSlNo, extractGenformCycleYear(doc))
      )
    );

    markLocalMutation('genforms', touchedDocs.map((d) => d.id));
    markLocalMutation('applications', Array.from(docByAppId.keys()));

    setGenforms(mergedAll);
    touchedDocs.forEach((doc) => {
      cloudService.saveGenform(doc);
    });

    setApplications((prev) =>
      prev.map((app) => {
        const matchedDoc = docByAppId.get(app.id);
        if (!matchedDoc) return app;
        const updatedApp: Application = {
          ...app,
          status: 'promulgated',
          generatedGenform: matchedDoc,
        };
        cloudService.saveApplication(updatedApp);
        return updatedApp;
      })
    );

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `ব্যাচ / সমন্বিত জেনফর্ম বাঃ নৌঃ ২৩৮ জারি (${publishedDocs.length}টি: ${publishedDocs
          .slice(0, 3)
          .map((d) => d.genformSlNo)
          .join(', ')})`,
        pageOrFeature: 'জেনফর্ম ইস্যু সেল (ব্যাচ জেনফর্ম)',
      });
    }

    setBatchPublishingApps(null);
    const previewBatch = touchedDocs.length > 0 ? touchedDocs : publishedDocs;
    setLastIssuedDirectBatch(previewBatch);
    setActiveGenformView(previewBatch[0]);
  };

  // Batch or Single MLR Grant / Cancel Genform issuance (Regulating Office & Genform Issue Cell)
  const handleBulkIssueGenforms = (newGenforms: OfficialGenformDocument[]) => {
    if (!newGenforms || newGenforms.length === 0) return;
    const merged = consolidateGenformsBySerial([...newGenforms, ...genformsRef.current]);
    const touchedDocs = merged.filter((doc) =>
      newGenforms.some(
        (n) =>
          n.id === doc.id ||
          normalizeGenformSerialKey(n.genformSlNo, extractGenformCycleYear(n)) ===
            normalizeGenformSerialKey(doc.genformSlNo, extractGenformCycleYear(doc))
      )
    );
    markLocalMutation('genforms', touchedDocs.map((d) => d.id));
    setGenforms(merged);
    touchedDocs.forEach((doc) => {
      cloudService.saveGenform(doc);
    });
    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `MLR জেনফর্ম জারি (${newGenforms.length}টি: ${newGenforms[0]?.mlrStatus || 'mlr'})`,
        pageOrFeature: 'MLR মঞ্জুর / বাতিল ব্যবস্থাপনা',
      });
    }
  };

  // Direct Genform issuance for any officer or sailor at any time (Single, Multi-select, or Joint All-Together)
  const handleDirectIssueGenforms = (newDocs: OfficialGenformDocument[]) => {
    if (!newDocs || newDocs.length === 0) return;
    const merged = consolidateGenformsBySerial([...newDocs, ...genformsRef.current]);
    const touchedDocs = merged.filter((doc) =>
      newDocs.some(
        (n) =>
          n.id === doc.id ||
          normalizeGenformSerialKey(n.genformSlNo, extractGenformCycleYear(n)) ===
            normalizeGenformSerialKey(doc.genformSlNo, extractGenformCycleYear(doc))
      )
    );
    markLocalMutation('genforms', touchedDocs.map((d) => d.id));
    setGenforms(merged);
    touchedDocs.forEach((doc) => {
      cloudService.saveGenform(doc);
    });

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `তাৎক্ষণিক সরাসরি জেনফর্ম জারি (${newDocs.length}টি: ${newDocs
          .slice(0, 3)
          .map((d) => d.genformSlNo)
          .join(', ')})`,
        pageOrFeature: 'তাৎক্ষণিক জেনফর্ম ইস্যু সেল',
      });
    }

    setIsDirectGenformOpen(false);
    const previewBatch = touchedDocs.length > 0 ? touchedDocs : newDocs;
    setLastIssuedDirectBatch(previewBatch);
    setActiveGenformView(previewBatch[0]);
  };

  const openDirectGenformModal = (options?: {
    selectAll?: boolean;
    mode?: 'joint' | 'individual';
    scope?: 'sailor' | 'officer' | 'all';
  }) => {
    setDirectGenformOptions(options || {});
    setIsDirectGenformOpen(true);
  };

  // Update existing Genform (Strictly Admin-only once issued)
  const handleUpdateGenform = (updatedDoc: OfficialGenformDocument) => {
    if (!isAdmin) return;
    markLocalMutation('genforms', updatedDoc.id);
    const prevDoc = genforms.find((g) => g.id === updatedDoc.id);
    const oldSerialKey = prevDoc
      ? normalizeGenformSerialKey(prevDoc.genformSlNo, extractGenformCycleYear(prevDoc))
      : '';

    const matchedIds = new Set(
      genforms
        .filter(
          (g) =>
            g.id === updatedDoc.id ||
            (oldSerialKey &&
              normalizeGenformSerialKey(g.genformSlNo, extractGenformCycleYear(g)) === oldSerialKey)
        )
        .map((g) => g.id)
    );
    if (matchedIds.size === 0) matchedIds.add(updatedDoc.id);

    setGenforms((prev) => {
      let replaced = false;
      const next: OfficialGenformDocument[] = [];
      for (const g of prev) {
        if (matchedIds.has(g.id)) {
          if (!replaced) {
            next.push(updatedDoc);
            replaced = true;
          } else {
            cloudService.deleteGenform(g.id);
          }
        } else {
          next.push(g);
        }
      }
      if (!replaced) next.unshift(updatedDoc);
      return next;
    });
    cloudService.saveGenform(updatedDoc); // Universal Cloud sync

    const linkedAppIds = new Set(
      [
        ...(updatedDoc.linkedApplicationIds || []),
        ...(updatedDoc.applicationId ? [updatedDoc.applicationId] : []),
      ].filter(Boolean)
    );
    markLocalMutation('applications', Array.from(linkedAppIds));

    setApplications((prev) =>
      prev.map((app) => {
        if (
          matchedIds.has(app.generatedGenform?.id || '') ||
          linkedAppIds.has(app.id)
        ) {
          const updatedApp: Application = {
            ...app,
            generatedGenform: updatedDoc,
          };
          cloudService.saveApplication(updatedApp); // Universal Cloud sync
          return updatedApp;
        }
        return app;
      })
    );
    if (activeGenformView && matchedIds.has(activeGenformView.id)) {
      setActiveGenformView(updatedDoc);
    }

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `জেনফর্ম ডাটা এডিট (${updatedDoc.genformSlNo})`,
        pageOrFeature: 'জেনফর্ম সম্পাদন',
      });
    }
  };

  // Delete Genform (Strictly Admin-only)
  const handleDeleteGenform = (targetDoc: OfficialGenformDocument) => {
    if (!isAdmin) return;
    markLocalMutation('genforms');
    markLocalMutation('applications');
    const targetKey = normalizeGenformSerialKey(
      targetDoc.genformSlNo,
      extractGenformCycleYear(targetDoc)
    );
    const matchingDocs = genforms.filter(
      (g) =>
        g.id === targetDoc.id ||
        (targetKey &&
          normalizeGenformSerialKey(g.genformSlNo, extractGenformCycleYear(g)) === targetKey)
    );
    const matchedIds = new Set<string>([
      targetDoc.id,
      ...matchingDocs.map((d) => d.id),
    ]);

    matchedIds.forEach((docId) => {
      cloudService.deleteGenform(docId);
    });

    setGenforms((prev) => prev.filter((g) => !matchedIds.has(g.id)));

    const linkedAppIds = new Set<string>(
      [
        ...(targetDoc.linkedApplicationIds || []),
        ...(targetDoc.applicationId ? [targetDoc.applicationId] : []),
        ...matchingDocs.flatMap((d) => [
          ...(d.linkedApplicationIds || []),
          ...(d.applicationId ? [d.applicationId] : []),
        ]),
      ].filter(Boolean)
    );

    setApplications((prev) =>
      prev.map((app) => {
        const hasLinkedGenform =
          matchedIds.has(app.generatedGenform?.id || '') ||
          linkedAppIds.has(app.id);
        if (!hasLinkedGenform) return app;
        const { generatedGenform: _removed, ...restApp } = app;
        const updatedApp: Application = {
          ...restApp,
          status: app.status === 'promulgated' ? 'approved' : app.status,
        };
        cloudService.saveApplication(updatedApp);
        return updatedApp;
      })
    );

    if (
      activeGenformView &&
      (matchedIds.has(activeGenformView.id) ||
        (targetKey &&
          normalizeGenformSerialKey(
            activeGenformView.genformSlNo,
            extractGenformCycleYear(activeGenformView)
          ) === targetKey))
    ) {
      setActiveGenformView(null);
      setGenformStartInEditMode(false);
    }

    setLastIssuedDirectBatch((prev) => prev.filter((d) => !matchedIds.has(d.id)));

    if (currentUser) {
      logBrowseAction({
        pNo: currentUser.pNo,
        userName: currentUser.nameBn,
        userRole: currentUser.role,
        action: `জেনফর্ম মুছে ফেলা (${targetDoc.genformSlNo})`,
        pageOrFeature: 'জেনফর্ম আর্কাইভ / অ্যাডমিন',
      });
    }
  };

  const canUserOpenVerifiedGenform = (doc: OfficialGenformDocument): boolean => {
    if (!currentUser) return false;
    if (
      currentUser.role === 'admin' ||
      currentUser.pNo === 'admin' ||
      currentUser.role === 'genform_cell' ||
      currentUser.role === 'genform_cell_officers' ||
      currentUser.role === 'genform_cell_sailors' ||
      currentUser.role === 'executive_officer' ||
      currentUser.role === 'commanding_officer'
    ) {
      return true;
    }
    if (
      currentUser.role === 'regulating_office' &&
      (doc.prefixType !== 'O/' ||
        doc.mlrStatus === 'granted' ||
        doc.mlrStatus === 'cancelled')
    ) {
      return true;
    }
    return matchesGenformApplicant(
      doc,
      currentUser.pNo,
      currentUser.nameBn,
      currentUser.nameEn
    );
  };

  // Render Verification View for both direct QR links (?verify=genform) and in-app verification requests
  if (verificationRoute.active) {
    return (
      <GenformVerificationView
        initialId={verificationRoute.id}
        initialSerial={verificationRoute.serial}
        initialYear={verificationRoute.year}
        initialGenform={verificationRoute.genform || null}
        localGenforms={genforms}
        currentUser={currentUser}
        canOpenFullDocument={canUserOpenVerifiedGenform}
        onOpenFullGenform={(doc) => {
          closeGenformVerificationView();
          setGenformStartInEditMode(false);
          setActiveGenformView(doc);
        }}
        onBackToPortal={closeGenformVerificationView}
      />
    );
  }

  // If user is not logged in, enforce the official Navy Login Gate Screen
  if (!currentUser) {
    return (
      <>
        <LoginScreen
          accounts={accounts}
          onLogin={handleLogin}
          onOpenRegister={() => setIsRegisterOpen(true)}
          onOpenVerifyGenform={() => openGenformVerificationView()}
        />
        {/* Register Modal accessible from Login screen for admin/signup */}
        {isRegisterOpen && (
          <RegisterModal
            onRegister={handleRegisterAccount}
            onClose={() => setIsRegisterOpen(false)}
          />
        )}
      </>
    );
  }

  // Data Scoping:
  // "যার যার আবেদন ও ডাটা তার তার একাউন্ট এ থাকবে। সকল ডাটা এডমিন, জেনফর্ম ইস্যু সেল, নির্বাহী কর্মকর্তা ও অধিনায়ক দেখতে পারবে।"
  const visibleApplications = applications.filter((app) =>
    canUserViewApplication(app, currentUser)
  );

  return (
    <div className="min-h-screen relative flex flex-col font-sans">
      {/* Background with Bangladesh Navy Warships, Submarine, Aircraft & Naval Training Fleet */}
      <div 
        className="no-print print:hidden fixed inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0 opacity-35"
        style={{
          backgroundImage: `url('${navyBackgroundFleet}')`,
        }}
      />
      <div className="no-print print:hidden fixed inset-0 bg-gradient-to-b from-slate-100/80 via-slate-50/65 to-slate-100/85 pointer-events-none z-0" />

      {/* Header */}
      <Header
        currentTab={currentTab}
        onTabChange={handleTabChange}
        currentUser={currentUser}
        accounts={accounts}
        onUserChange={(acc) => {
          setCurrentUser(acc);
          logBrowseAction({
            pNo: acc.pNo,
            userName: acc.nameBn,
            userRole: acc.role,
            action: 'ভূমিকা পরিবর্তন / অ্যাকাউন্ট সুইচ',
            pageOrFeature: 'সুইচ ইউজার',
          });
        }}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenRules={() => {
          if (isAdmin) setIsRulesOpen(true);
        }}
        onOpenBasesManager={isAdmin ? () => setIsBasesManagerOpen(true) : undefined}
        onOpenPhotoModal={() => setIsProfileModalOpen(true)}
        onOpenDirectGenform={canIssueDirectGenform ? () => openDirectGenformModal() : undefined}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeGenformView ? (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => {
                  setActiveGenformView(null);
                  setGenformStartInEditMode(false);
                  setLastIssuedDirectBatch([]);
                }}
                className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1 cursor-pointer"
              >
                ← {language === 'bn' ? 'পূর্ববর্তী তালিকায় ফিরে যান' : 'Back to previous view'}
              </button>

              {lastIssuedDirectBatch.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs">
                  <span className="font-bold text-emerald-900">
                    সফলভাবে {lastIssuedDirectBatch.length}টি জেনফর্ম জারি হয়েছে:
                  </span>
                  {lastIssuedDirectBatch.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setGenformStartInEditMode(false);
                        setActiveGenformView(doc);
                      }}
                      className={`px-2 py-0.5 rounded font-mono font-bold cursor-pointer transition-colors ${
                        activeGenformView.id === doc.id
                          ? 'bg-blue-900 text-white'
                          : 'bg-white text-blue-900 border border-blue-200 hover:bg-blue-50'
                      }`}
                    >
                      {doc.genformSlNo} ({doc.nameBn || doc.nameEn})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <GenformDocumentView
              genform={activeGenformView}
              application={applications.find(
                (a) =>
                  a.id === activeGenformView.applicationId ||
                  a.generatedGenform?.id === activeGenformView.id ||
                  activeGenformView.linkedApplicationIds?.includes(a.id)
              )}
              currentUser={currentUser}
              initialEditMode={genformStartInEditMode}
              onUpdateGenform={isAdmin ? handleUpdateGenform : undefined}
              onDeleteGenform={isAdmin ? handleDeleteGenform : undefined}
              onOpenVerificationView={(doc) => openGenformVerificationView(doc)}
              onClose={() => {
                setActiveGenformView(null);
                setGenformStartInEditMode(false);
                setLastIssuedDirectBatch([]);
              }}
            />
          </div>
        ) : (
          <>
            {currentTab === 'dashboard' && (
              <Dashboard
                currentUser={currentUser}
                applications={visibleApplications}
                allApplications={applications}
                genforms={genforms}
                mlrSheets={mlrSheets}
                onSaveMlrSheet={handleSaveMlrSheet}
                onDeleteMlrSheet={handleDeleteMlrSheet}
                dailyStates={dailyStates}
                onDeleteDailyState={handleDeleteDailyState}
                personnelList={accounts}
                onUpdatePersonnelState={handleUpdatePersonnelState}
                onIssueMlrGenforms={handleBulkIssueGenforms}
                onOpenDirectGenform={
                  canIssueDirectGenform ? (opts) => openDirectGenformModal(opts) : undefined
                }
                onNavigate={handleTabChange}
                onSelectApplication={setSelectedApplication}
                onSelectGenform={(g) => {
                  setGenformStartInEditMode(false);
                  setActiveGenformView(g);
                }}
                onOpenRules={() => {
                  if (isAdmin) setIsRulesOpen(true);
                }}
              />
            )}

            {currentTab === 'applications' && (
              <ApplicationsList
                applications={visibleApplications}
                currentUser={currentUser}
                onSelectApplication={setSelectedApplication}
                onOpenNewApplication={
                  isApplicant
                    ? () => handleTabChange('new_app')
                    : () => handleTabChange('dashboard')
                }
                onViewGenform={(app) => {
                  if (app.generatedGenform) {
                    const consolidated = consolidateGenformsBySerial(genforms);
                    const matched =
                      consolidated.find(
                        (g) =>
                          g.id === app.generatedGenform?.id ||
                          normalizeGenformSerialKey(
                            g.genformSlNo,
                            extractGenformCycleYear(g)
                          ) ===
                            normalizeGenformSerialKey(
                              app.generatedGenform?.genformSlNo,
                              extractGenformCycleYear(app.generatedGenform!)
                            )
                      ) || app.generatedGenform;
                    setGenformStartInEditMode(false);
                    setActiveGenformView(matched);
                  }
                }}
                onEditApplication={(app) => setEditingApplication(app)}
                onDeleteApplication={handleDeleteApplication}
                onBatchApprove={handleBatchApprove}
                onBatchPublishGenforms={(apps) => setBatchPublishingApps(apps)}
              />
            )}

            {currentTab === 'new_app' && isApplicant && (
              <ApplicationForm
                currentUser={currentUser}
                applications={applications}
                genforms={genforms}
                onSubmit={(app) => handleCreateApplication(app, false)}
                onCancel={() => handleTabChange('applications')}
                onUpdateCurrentUser={handleUpdateAccount}
              />
            )}

            {currentTab === 'ta_da' && isApplicant && (
              <div className="space-y-6">
                <ApplicationForm
                  currentUser={currentUser}
                  applications={applications}
                  genforms={genforms}
                  initialCategory="ta_da"
                  taDaOnlyMode={true}
                  onSubmit={(app) => handleCreateApplication(app, true)}
                  onCancel={() => handleTabChange('dashboard')}
                  onUpdateCurrentUser={handleUpdateAccount}
                />

                {/* Dedicated List of Self-Prepared TA/DA Claims (বা সে ফ গ - ১৭১৫) */}
                <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
                    <div>
                      <h3 className="font-bold text-sm text-amber-300">
                        প্রস্তুতকৃত ভ্রমণ ও দৈনিক ভাতা (স্বয়ং-প্রস্তুত) ফরমসমূহ (বা সে ফ গ - ১৭১৫)
                      </h3>
                      <p className="text-[11px] text-slate-300">
                        আপনার নিজের প্রস্তুতকৃত সকল টিএ/ডিএ ফরম এখান থেকে সরাসরি ল্যান্ডস্কেপ লিগ্যাল পেপারে প্রিন্ট ও এক্সপোর্ট করুন
                      </p>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-blue-950 text-blue-200 border border-blue-800">
                      মোট বিল: {visibleApplications.filter((a) => a.category === 'ta_da').length}টি
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {visibleApplications.filter((a) => a.category === 'ta_da').length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        এখনও কোনো ভ্রমণ ভাতা ও দৈনিক ভাতা (TA/DA) ফরম প্রস্তুত করা হয়নি। উপরের ফরম পূরণ করে সংরক্ষণ করুন অথবা প্রিভিউ দেখুন।
                      </div>
                    ) : (
                      visibleApplications
                        .filter((a) => a.category === 'ta_da')
                        .map((taApp) => {
                          const canDeleteTaDa =
                            isAdmin ||
                            taApp.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase();
                          return (
                            <div
                              key={taApp.id}
                              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-xs"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-bold text-blue-950 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                    {taApp.trackingNumber}
                                  </span>
                                  <span className="font-bold text-slate-900">
                                    {taApp.applicant.rankBn} {taApp.applicant.nameBn}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ({taApp.applicant.type === 'officer' ? 'P.' : 'O.'}{taApp.applicant.pNo})
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                    স্বয়ং-প্রস্তুত
                                  </span>
                                </div>
                                <div className="text-slate-700 font-medium">{taApp.titleBn}</div>
                                <div className="text-[11px] text-slate-500 flex flex-wrap gap-3 font-mono">
                                  <span>তারিখ: {formatDateDMY(taApp.submissionDate)}</span>
                                  {taApp.details.taDa && (
                                    <span>
                                      মোট দাবি: ৳ {formatTakaBn(taApp.details.taDa.grossTotalAmount)} · নিট পাওনা: ৳{' '}
                                      {formatTakaBn(taApp.details.taDa.netPayableAmount)}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setActiveTaDaPreviewApp(taApp)}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-xs cursor-pointer"
                                >
                                  বা সে ফ গ - ১৭১৫ প্রিন্ট
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedApplication(taApp)}
                                  className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-semibold rounded-lg cursor-pointer"
                                >
                                  বিস্তারিত
                                </button>
                                {canDeleteTaDa && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteApplication(taApp.id)}
                                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg cursor-pointer"
                                  >
                                    মুছুন
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentTab === 'ta_da_manual' && isApplicant && (
              <div className="space-y-6">
                <ManualTaDaCalculator
                  currentUser={currentUser}
                  genforms={genforms}
                  onSubmit={(app) => handleCreateApplication(app, true)}
                  onCancel={() => handleTabChange('dashboard')}
                />

                {/* Saved Manual TA/DA Claims List */}
                <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
                    <div>
                      <h3 className="font-bold text-sm text-amber-300">
                        সংরক্ষিত ম্যানুয়াল TA/DA বিলসমূহ (বা সে ফ গ - ১৭১৫)
                      </h3>
                      <p className="text-[11px] text-slate-300">
                        সম্পূর্ণ ম্যানুয়াল ক্যালকুলেশন থেকে সংরক্ষিত সকল ফরম এখান থেকে সরাসরি প্রিন্ট ও এক্সপোর্ট করুন
                      </p>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-teal-950 text-teal-200 border border-teal-800">
                      মোট ম্যানুয়াল বিল: {visibleApplications.filter((a) => a.category === 'ta_da' && a.details.taDa?.isManualMode).length}টি
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {visibleApplications.filter((a) => a.category === 'ta_da' && a.details.taDa?.isManualMode).length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        এখনও কোনো ম্যানুয়াল TA/DA ফরম সংরক্ষণ করা হয়নি। উপরের ম্যানুয়াল ফরম পূরণ করে &quot;সংরক্ষণ ও প্রিন্ট করুন&quot; বাটনে ক্লিক করুন।
                      </div>
                    ) : (
                      visibleApplications
                        .filter((a) => a.category === 'ta_da' && a.details.taDa?.isManualMode)
                        .map((taApp) => {
                          const canDeleteTaDa =
                            isAdmin ||
                            taApp.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase();
                          return (
                            <div
                              key={taApp.id}
                              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-xs"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-bold text-teal-950 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                                    {taApp.trackingNumber}
                                  </span>
                                  <span className="font-bold text-slate-900">
                                    {taApp.details.taDa?.customApplicantOverride?.rankBn || taApp.applicant.rankBn}{' '}
                                    {taApp.details.taDa?.customApplicantOverride?.nameBn || taApp.applicant.nameBn}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-900 text-[10px] font-bold">
                                    ম্যানুয়াল ক্যালকুলেশন
                                  </span>
                                </div>
                                <div className="text-slate-700 font-medium">{taApp.titleBn}</div>
                                <div className="text-[11px] text-slate-500 flex flex-wrap gap-3 font-mono">
                                  <span>তারিখ: {formatDateDMY(taApp.submissionDate)}</span>
                                  {taApp.details.taDa && (
                                    <span>
                                      মোট দাবি: ৳ {formatTakaBn(taApp.details.taDa.grossTotalAmount)} · নিট পাওনা: ৳{' '}
                                      {formatTakaBn(taApp.details.taDa.netPayableAmount)}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setActiveTaDaPreviewApp(taApp)}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-xs cursor-pointer"
                                >
                                  বা সে ফ গ - ১৭১৫ প্রিন্ট
                                </button>
                                {canDeleteTaDa && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteApplication(taApp.id)}
                                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg cursor-pointer"
                                  >
                                    মুছুন
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentTab === 'archive' && (
              <GenformArchive
                genforms={genforms}
                currentUser={currentUser}
                onSelectGenform={(g) => {
                  setGenformStartInEditMode(false);
                  setActiveGenformView(g);
                }}
                onEditGenform={
                  isAdmin
                    ? (g) => {
                        setGenformStartInEditMode(true);
                        setActiveGenformView(g);
                      }
                    : undefined
                }
                onDeleteGenform={isAdmin ? handleDeleteGenform : undefined}
                onOpenVerificationView={(doc) => openGenformVerificationView(doc)}
                onOpenRules={() => {
                  if (isAdmin) setIsRulesOpen(true);
                }}
                onOpenDirectGenform={
                  canIssueDirectGenform ? () => openDirectGenformModal() : undefined
                }
              />
            )}

            {currentTab === 'directory' && isAdmin && (
              <BasePersonnelDirectory
                accounts={accounts}
                applications={applications}
                currentUser={currentUser}
                onSwitchUser={(acc) => {
                  setCurrentUser(acc);
                  handleTabChange('dashboard');
                }}
                onOpenRegister={() => setIsRegisterOpen(true)}
                onEditAccount={(acc) => setEditingAccount(acc)}
                onDeleteAccount={handleDeleteAccount}
              />
            )}

            {currentTab === 'logs' && isAdmin && (
              <BrowseAuditLogsView />
            )}
          </>
        )}
      </main>

      {/* Detail / Scrutiny Modal */}
      {selectedApplication && (
        <ApplicationDetailModal
          application={selectedApplication}
          currentUser={currentUser}
          accounts={accounts}
          onClose={() => setSelectedApplication(null)}
          onForward={handleForward}
          onApprove={handleApprove}
          onReject={handleReject}
          onIssueClothingItems={handleIssueClothingItems}
          onOpenPublisher={(app) => {
            setSelectedApplication(null);
            setPublishingApplication(app);
          }}
          onViewGenform={(app) => {
            setSelectedApplication(null);
            if (app.generatedGenform) {
              setActiveGenformView(app.generatedGenform);
            }
          }}
          onEdit={(app) => {
            setSelectedApplication(null);
            setEditingApplication(app);
          }}
          onDelete={(appId) => {
            handleDeleteApplication(appId);
            setSelectedApplication(null);
          }}
        />
      )}

      {/* Application Edit Modal */}
      {editingApplication && (
        <ApplicationEditModal
          application={editingApplication}
          onSave={handleSaveEditedApplication}
          onDelete={handleDeleteApplication}
          onClose={() => setEditingApplication(null)}
        />
      )}

      {/* Genform Publisher Modal */}
      {publishingApplication && (
        <GenformPublisherModal
          application={publishingApplication}
          existingGenforms={genforms}
          allApplications={applications}
          accounts={accounts}
          onPublish={handlePublishGenform}
          onClose={() => setPublishingApplication(null)}
        />
      )}

      {/* Batch & Multi-Category Genform Publisher Modal */}
      {batchPublishingApps && batchPublishingApps.length > 0 && (
        <BatchGenformPublisherModal
          applications={batchPublishingApps}
          existingGenforms={genforms}
          currentUser={currentUser}
          onPublishBatch={handleBatchPublishGenforms}
          onClose={() => setBatchPublishingApps(null)}
        />
      )}

      {/* Direct Anytime Single / Joint Genform Issuer Modal */}
      {canIssueDirectGenform && isDirectGenformOpen && (
        <DirectGenformIssuerModal
          accounts={accounts}
          existingGenforms={genforms}
          currentUser={currentUser}
          initialSelectAll={directGenformOptions.selectAll}
          initialIssuanceMode={directGenformOptions.mode}
          initialTargetScope={directGenformOptions.scope}
          onIssueGenforms={handleDirectIssueGenforms}
          onClose={() => setIsDirectGenformOpen(false)}
        />
      )}

      {/* Rules Guide Modal (Strictly Admin Only) */}
      {isAdmin && isRulesOpen && (
        <RulesGuideModal onClose={() => setIsRulesOpen(false)} />
      )}

      {/* Login Modal */}
      {isLoginOpen && (
        <LoginModal
          accounts={accounts}
          onLogin={handleLogin}
          onOpenRegister={() => {
            setIsLoginOpen(false);
            setIsRegisterOpen(true);
          }}
          onClose={() => setIsLoginOpen(false)}
        />
      )}

      {/* Register / Create User Modal */}
      {isRegisterOpen && (
        <RegisterModal
          onRegister={handleRegisterAccount}
          onClose={() => setIsRegisterOpen(false)}
        />
      )}

      {/* Edit User Modal */}
      {editingAccount && (
        <RegisterModal
          existingAccount={editingAccount}
          onRegister={() => {}}
          onUpdateAccount={handleUpdateAccount}
          onClose={() => setEditingAccount(null)}
        />
      )}

      {/* User Profile / Photo Edit Modal */}
      {isProfileModalOpen && (
        <UserProfileModal
          user={currentUser}
          onSave={handleUpdateAccount}
          onClose={() => setIsProfileModalOpen(false)}
        />
      )}

      {/* Ships & Bases Manager Modal (Strictly Admin Only) */}
      {isAdmin && isBasesManagerOpen && (
        <ShipBaseManagerModal
          onClose={() => setIsBasesManagerOpen(false)}
        />
      )}

      {/* Standalone TA/DA Form BN-1715 Preview & Print Modal */}
      {activeTaDaPreviewApp && (
        <TaDaFormDocumentView
          application={activeTaDaPreviewApp}
          onClose={() => setActiveTaDaPreviewApp(null)}
        />
      )}

      {/* Official Navy Footer */}
      <footer className="no-print relative z-10 bg-slate-900 text-slate-400 border-t border-slate-800 py-6 px-4 text-center text-xs space-y-1">
        <p className="font-semibold text-slate-300">
          {language === 'bn'
            ? 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম · বাংলাদেশ নৌবাহিনী'
            : 'BANGLADESH NAVY AUTOMATION SYSTEM · BANGLADESH NAVY'}
        </p>
        <p className="text-[11px] text-slate-500">
          BANGLADESH NAVY AUTOMATION SYSTEM · DIRECTORATE OF NAVAL PERSONNEL (DNP)
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
      <OfflineIndicator />
    </LanguageProvider>
  );
}
