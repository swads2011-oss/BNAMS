import React, { useState, useEffect } from 'react';
import { Application, UserRoleProfile } from '../types/navy';
import {
  Search,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Stamp,
  Edit3,
  Trash2,
  User,
  Lock,
  CheckSquare,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  canUserPublishGenform,
  canUserViewApplication,
  isSupplyClothingApplication,
} from '../utils/workflowHelper';
import { formatDateDMY } from '../utils/dateHelper';

interface BulkProcessedSessionItem {
  id: string;
  trackingNumber: string;
  applicantNameBn: string;
  applicantNameEn: string;
  titleBn: string;
  titleEn: string;
  processedAt: string;
  comment: string;
}

interface ApplicationsListProps {
  applications: Application[];
  currentUser: UserRoleProfile;
  onSelectApplication: (app: Application) => void;
  onOpenNewApplication: () => void;
  onViewGenform: (app: Application) => void;
  onEditApplication?: (app: Application) => void;
  onDeleteApplication?: (appId: string) => void;
  onBatchApprove?: (
    appIds: string[],
    commonComment: string
  ) => number | void | Promise<number | void>;
  onBatchPublishGenforms?: (apps: Application[]) => void;
}

export const ApplicationsList: React.FC<ApplicationsListProps> = ({
  applications,
  currentUser,
  onSelectApplication,
  onViewGenform,
  onEditApplication,
  onDeleteApplication,
  onBatchApprove,
  onBatchPublishGenforms,
}) => {
  const { language, t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchComment, setBatchComment] = useState('');
  const [batchSuccessMsg, setBatchSuccessMsg] = useState<string | null>(null);
  const [sessionProcessedItems, setSessionProcessedItems] = useState<BulkProcessedSessionItem[]>([]);
  const [lastBatchAttemptIds, setLastBatchAttemptIds] = useState<string[]>([]);
  const [pendingGenformSessionApps, setPendingGenformSessionApps] = useState<Application[]>([]);
  const [deleteAppTarget, setDeleteAppTarget] = useState<Application | null>(null);

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const isClothingOffice = currentUser.role === 'clothing_office';
  const isGenformIssuer =
    isAdmin ||
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors';
  const isPrivileged =
    isAdmin ||
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors';

  // Apply Data Scoping:
  // "যার যার আবেদন ও ডাটা তার তার একাউন্ট এ থাকবে। সকল ডাটা এডমিন, জেনফর্ম ইস্যু সেল, নির্বাহী কর্মকর্তা ও অধিনায়ক দেখতে পারবে।"
  // "সরবরাহ কর্মকর্তার নিকট আবেদন করলে রেগুলেটিং অফিস ও জেনফর্ম ইস্যু সেল যেন দেখতে না পায়।"
  const scopedApplications = applications.filter((app) =>
    canUserViewApplication(app, currentUser)
  );

  const isAuthorizedApprover =
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'supply_officer';

  const hasBatchToolbar =
    isAuthorizedApprover || (isGenformIssuer && Boolean(onBatchPublishGenforms));

  const isBatchApprovable = (app: Application): boolean => {
    if (!isAuthorizedApprover) return false;
    if (app.status !== 'submitted' && app.status !== 'under_review') return false;
    if (app.category === 'ta_da') return false;
    if (currentUser.role === 'supply_officer') {
      return isSupplyClothingApplication(app);
    }
    return !isSupplyClothingApplication(app);
  };

  const isRowBatchSelectable = (app: Application): boolean => {
    if (isAuthorizedApprover) return isBatchApprovable(app);
    if (isGenformIssuer && onBatchPublishGenforms) {
      return canUserPublishGenform(app, currentUser);
    }
    return false;
  };

  const filtered = scopedApplications.filter((app) => {
    const matchesSearch =
      app.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.applicant.pNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.applicant.nameBn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.applicant.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.titleBn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.titleEn.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || app.status === statusFilter;

    const matchesCategory =
      categoryFilter === 'all' || app.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  useEffect(() => {
    if (pendingGenformSessionApps.length === 0) return;
    const promoted = pendingGenformSessionApps.filter((pendingApp) => {
      const live = applications.find((a) => a.id === pendingApp.id);
      return live?.status === 'promulgated';
    });
    if (promoted.length === 0) return;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const promotedSnapshots: BulkProcessedSessionItem[] = promoted.map((app) => {
      const live = applications.find((a) => a.id === app.id);
      return {
        id: app.id,
        trackingNumber: app.trackingNumber,
        applicantNameBn: app.applicant.nameBn,
        applicantNameEn: app.applicant.nameEn,
        titleBn: app.titleBn,
        titleEn: app.titleEn,
        processedAt: nowTime,
        comment: live?.generatedGenform
          ? `জেনফর্ম ${live.generatedGenform.genformSlNo} জারি`
          : 'জেনফর্ম জারি সম্পন্ন',
      };
    });

    setSessionProcessedItems((prev) => {
      const byId = new Map<string, BulkProcessedSessionItem>();
      for (const item of prev) byId.set(item.id, item);
      for (const item of promotedSnapshots) byId.set(item.id, item);
      return Array.from(byId.values());
    });
    const promotedSet = new Set(promoted.map((p) => p.id));
    setPendingGenformSessionApps((prev) => prev.filter((p) => !promotedSet.has(p.id)));
  }, [applications, pendingGenformSessionApps]);

  const eligibleFilteredIds = filtered
    .filter((app) => isRowBatchSelectable(app))
    .map((app) => app.id);

  const selectedEligibleIds = selectedIds.filter((id) =>
    eligibleFilteredIds.includes(id)
  );
  const selectedApplications = filtered.filter((app) =>
    selectedEligibleIds.includes(app.id)
  );
  const allEligibleSelected =
    eligibleFilteredIds.length > 0 &&
    eligibleFilteredIds.every((id) => selectedEligibleIds.includes(id));

  const toggleSelectRow = (appId: string) => {
    setBatchSuccessMsg(null);
    setSelectedIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const toggleSelectAll = () => {
    setBatchSuccessMsg(null);
    if (allEligibleSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !eligibleFilteredIds.includes(id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...eligibleFilteredIds]))
      );
    }
  };

  const handleOpenBatchGenform = () => {
    if (!onBatchPublishGenforms || selectedApplications.length === 0) return;
    setBatchSuccessMsg(null);
    setLastBatchAttemptIds([...selectedEligibleIds]);
    setPendingGenformSessionApps([...selectedApplications]);
    onBatchPublishGenforms([...selectedApplications]);
    setSelectedIds([]);
  };

  const handleConfirmBatchApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onBatchApprove || selectedEligibleIds.length === 0) return;

    const targetApps = [...selectedApplications];
    const targetIds = [...selectedEligibleIds];
    const commentText = batchComment.trim();
    const result = await Promise.resolve(onBatchApprove(targetIds, commentText));
    const verifiedCount =
      typeof result === 'number' ? result : targetIds.length;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (verifiedCount > 0) {
      const processedSnapshots: BulkProcessedSessionItem[] = targetApps.map((app) => ({
        id: app.id,
        trackingNumber: app.trackingNumber,
        applicantNameBn: app.applicant.nameBn,
        applicantNameEn: app.applicant.nameEn,
        titleBn: app.titleBn,
        titleEn: app.titleEn,
        processedAt: nowTime,
        comment: commentText,
      }));

      setSessionProcessedItems((prev) => {
        const byId = new Map<string, BulkProcessedSessionItem>();
        for (const item of prev) byId.set(item.id, item);
        for (const item of processedSnapshots) byId.set(item.id, item);
        return Array.from(byId.values());
      });
      setLastBatchAttemptIds(targetIds);
    }

    setSelectedIds([]);
    setBatchComment('');
    setIsBatchModalOpen(false);
    setBatchSuccessMsg(
      language === 'bn'
        ? `${verifiedCount}টি নির্বাচিত আবেদন সফলভাবে একত্রে অনুমোদন করা হয়েছে।`
        : `${verifiedCount} selected applications approved successfully.`
    );
  };

  // Verified live session tracking for the Bulk Processed summary view
  const verifiedSessionItems = sessionProcessedItems.filter((item) => {
    const live = applications.find((a) => a.id === item.id);
    return !live || live.status === 'approved' || live.status === 'promulgated';
  });
  const verifiedSessionIdSet = new Set(verifiedSessionItems.map((item) => item.id));

  const isMultiSelected = selectedEligibleIds.length > 1;
  const showBulkProcessedSummary =
    hasBatchToolbar && (isMultiSelected || sessionProcessedItems.length > 0);

  const selectedUpdatedCount = selectedEligibleIds.filter((id) =>
    verifiedSessionIdSet.has(id)
  ).length;
  const lastBatchUpdatedCount = lastBatchAttemptIds.filter((id) =>
    verifiedSessionIdSet.has(id)
  ).length;

  const activeTrackingTotal = isMultiSelected
    ? selectedEligibleIds.length
    : lastBatchAttemptIds.length;
  const activeTrackingUpdated = isMultiSelected
    ? selectedUpdatedCount
    : lastBatchUpdatedCount;
  const activeProgressPct =
    activeTrackingTotal > 0
      ? Math.round((activeTrackingUpdated / activeTrackingTotal) * 100)
      : 0;

  const hideClothingCategoryOption =
    currentUser.role === 'regulating_office' ||
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors';

  return (
    <div className="space-y-4">
      {/* Scope Banner */}
      <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-900"></span>
          <span className="font-bold text-slate-800">
            {isPrivileged
              ? (language === 'bn' ? 'সকল কর্মকর্তা ও নাবিকদের সমন্বিত ডাটাবেজ' : 'All Navy Personnel Applications (Full Access)')
              : currentUser.role === 'regulating_office'
              ? (language === 'bn' ? 'রেগুলেটিং অফিস - সকল আবেদনকারী নাবিকদের সমন্বিত আবেদন তালিকা' : 'Regulating Office - All Sailors Applications')
              : currentUser.role === 'divisional_officer_officers'
              ? (language === 'bn' ? 'কর্মকর্তাদের বিভাগীয় আবেদন তালিকা' : 'Officers Divisional Applications')
              : currentUser.role === 'additional_divisional_officer' || currentUser.role === 'divisional_officer_sailors'
              ? (language === 'bn' ? 'নাবিকদের বিভাগীয় আবেদন তালিকা' : 'Sailors Divisional Applications')
              : currentUser.role === 'supply_officer'
              ? (language === 'bn' ? 'সরবরাহ কর্মকর্তা - নাবিকদের সরকারি ক্লোথিং আইটেম পরিবর্তনের আবেদন তালিকা' : 'Supply Officer - Clothing Exchange Applications')
              : isClothingOffice
              ? (language === 'bn' ? 'ক্লোথিং অফিস - সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত ক্লোথিং আবেদন তালিকা' : 'Clothing Office - Approved Clothing Applications')
              : (language === 'bn' ? 'আপনার নিজস্ব আবেদন ডসিয়ার' : 'My Personal Applications Dossier')}
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            ({filtered.length}টি রেকর্ড প্রদর্শিত)
          </span>
        </div>

        <div className="text-[11px] text-slate-600">
          {isPrivileged ? (
            <span className="text-emerald-700 font-medium">
              {currentUser.role === 'genform_cell' ||
              currentUser.role === 'genform_cell_officers' ||
              currentUser.role === 'genform_cell_sailors'
                ? '* জেনফর্ম সেল (সরবরাহ কর্মকর্তা বরাবর প্রেরিত ক্লোথিং আবেদন ব্যতীত সকল প্রযোজ্য আবেদন)'
                : '* এডমিন, জেনফর্ম সেল, নির্বাহী কর্মকর্তা ও অধিনায়ক হিসেবে সকল ডাটা দেখার অধিকার সংরক্ষিত'}
            </span>
          ) : currentUser.role === 'regulating_office' ? (
            <span className="text-blue-900 font-medium">
              * রেগুলেটিং অফিস সেল হিসেবে সকল আবেদনকারী নাবিকদের আবেদন যাচাইয়ের অধিকার সংরক্ষিত (ক্লোথিং ব্যতীত)
            </span>
          ) : isClothingOffice ? (
            <span className="text-teal-800 font-medium">
              * সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত আবেদনসমূহ PDF প্রিন্ট ও এককালীন মালামাল ইস্যুর জন্য সংরক্ষিত
            </span>
          ) : (
            <span className="text-blue-900 font-medium">
              * যার যার আবেদন ও ডাটা তার তার একাউন্টে সংরক্ষিত
            </span>
          )}
        </div>
      </div>

      {/* Search and Filters Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs bg-slate-50/50 focus:bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            />
          </div>

          {/* Category Filter + Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto text-xs">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-blue-800"
            >
              <option value="all">{language === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
              <option value="transfer">{t.categoryTransfer}</option>
              <option value="temporary_transfer">{language === 'bn' ? 'অস্থায়ী বদলি (TAD)' : 'Temporary Transfer'}</option>
              <option value="leave">{t.categoryLeave}</option>
              <option value="ta_da">{language === 'bn' ? 'ভ্রমণ ও দৈনিক ভাতা (TA/DA)' : 'TA / DA (BN-1715)'}</option>
              <option value="marriage">{t.categoryMarriage}</option>
              <option value="education">{t.categoryEducation}</option>
              <option value="retirement">{t.categoryRetirement}</option>
              {!hideClothingCategoryOption && (
                <option value="clothing">{t.categoryClothing || 'সরকারি ক্লোথিং আইটেম পরিবর্তন'}</option>
              )}
              <option value="other">{t.categoryOther || 'অন্যান্য'}</option>
            </select>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'all', label: language === 'bn' ? 'সকল আবেদন' : 'All' },
                { id: 'submitted', label: language === 'bn' ? 'দাখিলকৃত' : 'Submitted' },
                { id: 'under_review', label: language === 'bn' ? 'যাচাইাধীন' : 'Under Review' },
                { id: 'approved', label: language === 'bn' ? 'অনুমোদিত' : 'Approved' },
                { id: 'promulgated', label: language === 'bn' ? 'জেনফর্ম প্রকাশিত' : 'Promulgated' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-blue-900 text-white font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Batch Action Toolbar (Authorized Approvers CO/XO/Supply OR Genform Issue Cell) */}
        {hasBatchToolbar && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <CheckSquare className={`w-4 h-4 ${isAuthorizedApprover ? 'text-emerald-700' : 'text-blue-900'}`} />
              <span>
                {isAuthorizedApprover
                  ? language === 'bn'
                    ? `ব্যাচ অনুমোদন: ${selectedEligibleIds.length}টি নির্বাচিত (যোগ্য ${eligibleFilteredIds.length}টি)`
                    : `Batch Selection: ${selectedEligibleIds.length} selected (${eligibleFilteredIds.length} eligible)`
                  : language === 'bn'
                  ? `ব্যাচ / যৌথ জেনফর্ম জারি: ${selectedEligibleIds.length}টি নির্বাচিত (যোগ্য ${eligibleFilteredIds.length}টি · একই বা ভিন্ন ক্যাটাগরি একত্রে/একক)`
                  : `Batch Genform Selection: ${selectedEligibleIds.length} selected (${eligibleFilteredIds.length} ready)`}
              </span>
              {selectedEligibleIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  {language === 'bn' ? 'নির্বাচন মুছুন' : 'Clear'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {batchSuccessMsg && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                  {batchSuccessMsg}
                </span>
              )}
              {isAuthorizedApprover ? (
                <button
                  type="button"
                  disabled={selectedEligibleIds.length === 0 || !onBatchApprove}
                  onClick={() => {
                    setBatchSuccessMsg(null);
                    setIsBatchModalOpen(true);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold text-xs transition-all ${
                    selectedEligibleIds.length > 0 && onBatchApprove
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm cursor-pointer'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {language === 'bn'
                    ? `ব্যাচ অনুমোদন (${selectedEligibleIds.length})`
                    : `Batch Approve (${selectedEligibleIds.length})`}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={selectedEligibleIds.length === 0 || !onBatchPublishGenforms}
                  onClick={handleOpenBatchGenform}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold text-xs transition-all ${
                    selectedEligibleIds.length > 0 && onBatchPublishGenforms
                      ? 'bg-blue-900 hover:bg-blue-950 text-white shadow-sm cursor-pointer'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  <Stamp className="w-3.5 h-3.5 text-amber-300" />
                  {language === 'bn'
                    ? `একত্রে / ব্যাচ জেনফর্ম জারি (${selectedEligibleIds.length})`
                    : `Batch Issue Genform (${selectedEligibleIds.length})`}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Processed Summary View (Shown when multiple applications are selected or processed in this session) */}
      {showBulkProcessedSummary && (
        <section
          aria-label={language === 'bn' ? 'ব্যাচ প্রক্রিয়াকরণ সারাংশ' : 'Bulk Processed Summary'}
          className="bg-white rounded-xl border border-emerald-200 shadow-sm p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <div>
                <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
                  {language === 'bn'
                    ? 'Bulk Processed — ব্যাচ প্রক্রিয়াকরণ সারাংশ (বর্তমান সেশন)'
                    : 'Bulk Processed — Current Session Summary'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isMultiSelected
                    ? language === 'bn'
                      ? `${selectedEligibleIds.length}টি আবেদন নির্বাচিত রয়েছে · বর্তমান সেশনে সফলভাবে হালনাগাদ ট্র্যাকিং`
                      : `${selectedEligibleIds.length} applications selected · tracking successful updates in the current session`
                    : language === 'bn'
                    ? `বর্তমান সেশনে ব্যাচ প্রক্রিয়ায় মোট ${verifiedSessionItems.length}টি আবেদন সফলভাবে হালনাগাদ হয়েছে`
                    : `${verifiedSessionItems.length} selected applications successfully updated in the current session`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isMultiSelected && isAuthorizedApprover && onBatchApprove && (
                <button
                  type="button"
                  onClick={() => {
                    setBatchSuccessMsg(null);
                    setIsBatchModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {language === 'bn'
                    ? `ব্যাচ অনুমোদন শুরু করুন (${selectedEligibleIds.length})`
                    : `Process Selected (${selectedEligibleIds.length})`}
                </button>
              )}
              {isMultiSelected && !isAuthorizedApprover && isGenformIssuer && onBatchPublishGenforms && (
                <button
                  type="button"
                  onClick={handleOpenBatchGenform}
                  className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Stamp className="w-3.5 h-3.5 text-amber-300" />
                  {language === 'bn'
                    ? `ব্যাচ জেনফর্ম জারি শুরু করুন (${selectedEligibleIds.length})`
                    : `Batch Issue Genforms (${selectedEligibleIds.length})`}
                </button>
              )}
              {sessionProcessedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSessionProcessedItems([]);
                    setLastBatchAttemptIds([]);
                    setBatchSuccessMsg(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 text-[11px] font-semibold cursor-pointer"
                >
                  {language === 'bn' ? 'সারাংশ মুছুন' : 'Clear Log'}
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500 font-medium">
                {isMultiSelected
                  ? language === 'bn'
                    ? 'বর্তমানে নির্বাচিত আবেদন'
                    : 'Currently Selected'
                  : language === 'bn'
                  ? 'সর্বশেষ ব্যাচে নির্বাচিত'
                  : 'Last Batch Selected'}
              </div>
              <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                {activeTrackingTotal}
                <span className="text-xs font-normal text-slate-500 ml-1">
                  {language === 'bn' ? 'টি' : 'apps'}
                </span>
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3">
              <div className="text-[11px] text-emerald-800 font-medium">
                {language === 'bn'
                  ? 'বর্তমান সেশনে সফল হালনাগাদ (Bulk Processed)'
                  : 'Successfully Updated in Session'}
              </div>
              <div className="text-lg font-extrabold text-emerald-800 font-mono tabular-nums mt-0.5">
                {verifiedSessionItems.length}
                <span className="text-xs font-normal text-emerald-700 ml-1">
                  {language === 'bn' ? 'টি অনুমোদিত' : 'updated'}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">
                  {isMultiSelected
                    ? language === 'bn'
                      ? 'নির্বাচিত হতে হালনাগাদ'
                      : 'Selected Updated'
                    : language === 'bn'
                    ? 'ব্যাচ হালনাগাদ অগ্রগতি'
                    : 'Batch Completion'}
                </span>
                <span className="font-mono font-bold text-slate-800 tabular-nums">
                  {activeTrackingUpdated} / {activeTrackingTotal} ({activeProgressPct}%)
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${activeProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Session Processed Applications Compact List */}
          {verifiedSessionItems.length > 0 && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-50 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>
                  {language === 'bn'
                    ? `সেশনে সফলভাবে হালনাগাদকৃত আবেদন তালিকা (${verifiedSessionItems.length}টি)`
                    : `Session Bulk Processed Records (${verifiedSessionItems.length})`}
                </span>
                <span className="font-normal text-slate-500">
                  {language === 'bn' ? 'বিস্তারিত দেখতে ক্লিক করুন' : 'Click any item to inspect'}
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-[11px]">
                {verifiedSessionItems.map((item) => {
                  const liveApp = applications.find((a) => a.id === item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => liveApp && onSelectApplication(liveApp)}
                      className={`px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 ${
                        liveApp ? 'hover:bg-slate-50 cursor-pointer' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-blue-950 shrink-0">
                          {item.trackingNumber}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {language === 'bn' ? item.applicantNameBn : item.applicantNameEn}
                        </span>
                        <span className="text-slate-500 truncate hidden sm:inline">
                          · {language === 'bn' ? item.titleBn : item.titleEn}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-slate-400 font-mono">{item.processedAt}</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          {language === 'bn' ? 'হালনাগাদ সম্পন্ন' : 'Updated'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Table view */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-semibold uppercase text-[11px] tracking-wider">
              <tr>
                {hasBatchToolbar && (
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allEligibleSelected}
                      disabled={eligibleFilteredIds.length === 0}
                      onChange={toggleSelectAll}
                      aria-label={language === 'bn' ? 'সবগুলো নির্বাচন করুন' : 'Select all eligible applications'}
                      className={`w-4 h-4 rounded cursor-pointer disabled:cursor-not-allowed ${
                        isAuthorizedApprover ? 'accent-emerald-700' : 'accent-blue-900'
                      }`}
                    />
                  </th>
                )}
                <th className="py-3 px-4">{t.colTrackingNo}</th>
                <th className="py-3 px-4">{t.colApplicant}</th>
                <th className="py-3 px-4">{t.colCategory}</th>
                <th className="py-3 px-4">{t.colDate}</th>
                <th className="py-3 px-4">{t.colStatus}</th>
                <th className="py-3 px-4 text-right">{t.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filtered.map((app) => {
                const isOwner = app.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase();
                // Rule: আবেদনকারী আবেদন সাবমিট করলে তার পরবর্তী কর্মকর্তা গ্রহণ করলে তা আর আবেদনকারী এডিট ও মুছে ফেলতে পারবে না
                const isNextOfficerAccepted = app.status !== 'submitted' || app.approvalChain.length > 1;
                const canModify = isAdmin || (isOwner && !isNextOfficerAccepted);
                const photoSrc = app.applicantPhotoUrl || app.applicant.photoUrl;
                const rowSelectable = isRowBatchSelectable(app);
                const isRowSelected = selectedEligibleIds.includes(app.id);

                return (
                  <tr
                    key={app.id}
                    className={`transition-colors group cursor-pointer ${
                      isRowSelected ? 'bg-emerald-50/70 hover:bg-emerald-50' : 'hover:bg-slate-50/80'
                    }`}
                    onClick={() => onSelectApplication(app)}
                  >
                    {hasBatchToolbar && (
                      <td
                        className="py-3.5 px-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          disabled={!rowSelectable}
                          onChange={() => toggleSelectRow(app.id)}
                          aria-label={`Select ${app.trackingNumber}`}
                          title={
                            rowSelectable
                              ? isAuthorizedApprover
                                ? language === 'bn'
                                  ? 'ব্যাচ অনুমোদনের জন্য নির্বাচন করুন'
                                  : 'Select for batch approval'
                                : language === 'bn'
                                ? 'ব্যাচ / যৌথ জেনফর্ম জারির জন্য নির্বাচন করুন'
                                : 'Select for batch Genform issuance'
                              : language === 'bn'
                              ? 'এই আবেদনটি ব্যাচ প্রক্রিয়ার জন্য প্রযোজ্য নয়'
                              : 'Not eligible for batch action'
                          }
                          className={`w-4 h-4 rounded cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isAuthorizedApprover ? 'accent-emerald-700' : 'accent-blue-900'
                          }`}
                        />
                      </td>
                    )}
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-950 whitespace-nowrap">
                      {app.trackingNumber}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-9 rounded overflow-hidden border border-slate-300 bg-slate-100 shrink-0 shadow-sm flex items-center justify-center">
                          {photoSrc ? (
                            <img
                              src={photoSrc}
                              alt={app.applicant.nameBn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {language === 'bn' ? app.applicant.nameBn : app.applicant.nameEn}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {language === 'bn' ? 'পি/ও' : 'P/O'}: {app.applicant.pNo} · {language === 'bn' ? app.applicant.rankBn : app.applicant.rankEn}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 line-clamp-1">
                        {language === 'bn' ? app.titleBn : app.titleEn}
                      </div>
                      <div className="text-[11px] text-blue-900 font-medium">
                        {app.category === 'marriage'
                          ? t.categoryMarriage
                          : app.category === 'transfer'
                          ? t.categoryTransfer
                          : app.category === 'temporary_transfer'
                          ? (language === 'bn' ? 'অস্থায়ী বদলি (TAD)' : 'Temporary Transfer (TAD)')
                          : app.category === 'leave'
                          ? t.categoryLeave
                          : app.category === 'ta_da'
                          ? (language === 'bn' ? 'ভ্রমণ ও দৈনিক ভাতা (বা সে ফ গ - ১৭১৫)' : 'TA/DA Claim (Form BN-1715)')
                          : app.category === 'education'
                          ? t.categoryEducation
                          : app.category === 'retirement'
                          ? t.categoryRetirement
                          : app.category === 'clothing'
                          ? (t.categoryClothing || 'সরকারি ক্লোথিং আইটেম পরিবর্তন')
                          : app.category === 'other'
                          ? (t.categoryOther || 'অন্যান্য আবেদন')
                          : app.category}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatDateDMY(app.submissionDate)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {app.status === 'submitted' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" /> {t.statusSubmitted}
                        </span>
                      )}
                      {app.status === 'under_review' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          <Clock className="w-3 h-3" /> {t.statusUnderReview}
                        </span>
                      )}
                      {app.status === 'approved' && isSupplyClothingApplication(app) && app.clothingIssued && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-teal-100 text-teal-900 border border-teal-300">
                          <Lock className="w-3 h-3" /> {language === 'bn' ? 'মালামাল ইস্যু হয়েছে' : 'Items Issued'}
                        </span>
                      )}
                      {app.status === 'approved' && isSupplyClothingApplication(app) && !app.clothingIssued && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />{' '}
                          {language === 'bn' ? 'সরবরাহ অনুমোদিত (ইস্যু বাকি)' : 'Approved (Pending Issue)'}
                        </span>
                      )}
                      {app.status === 'approved' && !isSupplyClothingApplication(app) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> {t.statusApproved}
                        </span>
                      )}
                      {app.status === 'promulgated' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-blue-900 text-white">
                          <Stamp className="w-3 h-3 text-amber-300" /> {t.statusPromulgated}
                        </span>
                      )}
                      {app.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                          <AlertCircle className="w-3 h-3" /> {t.statusRejected}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div
                        className="flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Promulgated Genform View */}
                        {app.status === 'promulgated' && app.generatedGenform && (
                          <button
                            onClick={() => onViewGenform(app)}
                            className="px-2 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded text-[11px] font-bold transition-colors cursor-pointer"
                            title={language === 'bn' ? 'জেনফর্ম বাঃ নৌঃ ২৩৮ দেখুন' : 'View Genform 238'}
                          >
                            ২৩৮
                          </button>
                        )}

                        {/* Edit Button */}
                        {canModify && onEditApplication && (
                          <button
                            onClick={() => onEditApplication(app)}
                            className="p-1.5 text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                            title={t.actionEdit}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete Button */}
                        {canModify && onDeleteApplication && (
                          <button
                            onClick={() => setDeleteAppTarget(app)}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title={t.actionDelete}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Locked for Applicant indicator */}
                        {isOwner && !isAdmin && isNextOfficerAccepted && (
                          <span
                            className="p-1 text-slate-400 hover:text-amber-700 transition-colors"
                            title={
                              language === 'bn'
                                ? 'পরবর্তী কর্মকর্তা আবেদনটি গ্রহণ করায় আবেদনকারী কর্তৃক এডিট ও ডিলিট লক রয়েছে'
                                : 'Locked: Received by reviewing officer'
                            }
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          </span>
                        )}

                        <button
                          onClick={() => onSelectApplication(app)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={hasBatchToolbar ? 7 : 6} className="py-8 text-center text-slate-500">
                    {t.noApplicationsFound}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Batch Approve Modal with Common Comment */}
      {isAuthorizedApprover && isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmBatchApprove}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm">
                  {language === 'bn'
                    ? `একাধিক আবেদন ব্যাচ অনুমোদন (${selectedApplications.length}টি)`
                    : `Batch Approve Applications (${selectedApplications.length})`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-40 overflow-y-auto space-y-1.5">
                <div className="font-bold text-slate-700 text-[11px] mb-1">
                  {language === 'bn'
                    ? 'নির্বাচিত আবেদনসমূহ:'
                    : 'Selected Applications:'}
                </div>
                {selectedApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-slate-200"
                  >
                    <span className="font-mono font-bold text-blue-950">
                      {app.trackingNumber}
                    </span>
                    <span className="text-slate-700 truncate flex-1">
                      {language === 'bn' ? app.applicant.nameBn : app.applicant.nameEn}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {language === 'bn' ? app.titleBn : app.titleEn}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  {language === 'bn'
                    ? 'সাধারণ অনুমোদন মন্তব্য (সকল নির্বাচিত আবেদনে প্রযোজ্য হবে):'
                    : 'Common Approval Comment (applied to all selected applications):'}
                </label>
                <textarea
                  rows={3}
                  value={batchComment}
                  onChange={(e) => setBatchComment(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'যেমন: বিধি মোতাবেক যাচাইপূর্বক চূড়ান্ত অনুমোদন প্রদান করা হলো (ঐচ্ছিক - খালি রাখলে ডিফল্ট নোট যুক্ত হবে)...'
                      : 'Optional common approval comment...'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {language === 'bn'
                    ? `সকল অনুমোদন নিশ্চিত করুন (${selectedApplications.length}টি)`
                    : `Approve Selected (${selectedApplications.length})`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* In-App Delete Application Confirmation Modal */}
      {deleteAppTarget && onDeleteApplication && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full overflow-hidden">
            <div className="bg-rose-800 text-white px-5 py-3.5 flex items-center gap-2 font-bold text-sm">
              <AlertCircle className="w-4 h-4 text-amber-300" />
              {language === 'bn' ? 'আবেদন মুছে ফেলার নিশ্চিতকরণ' : 'Confirm Application Deletion'}
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="font-bold text-sm text-slate-900">
                {language === 'bn'
                  ? `আপনি কি নিশ্চিতভাবে "${deleteAppTarget.trackingNumber}" (${deleteAppTarget.applicant.nameBn}) আবেদনটি স্থায়ীভাবে মুছে ফেলতে চান?`
                  : `Are you sure you want to permanently delete application "${deleteAppTarget.trackingNumber}"?`}
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteAppTarget(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteApplication(deleteAppTarget.id);
                    setDeleteAppTarget(null);
                  }}
                  className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
