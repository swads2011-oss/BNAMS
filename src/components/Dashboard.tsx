import React, { useState } from 'react';
import {
  Application,
  DailyPersonnelStateRecord,
  MonthlyMlrSheetRecord,
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import {
  FileText,
  CheckCircle2,
  Clock,
  Printer,
  ChevronRight,
  Plus,
  BookOpen,
  Stamp,
  Users,
  User,
  Receipt,
  FileSpreadsheet,
  CheckSquare,
  Calculator,
  PackageCheck,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDMY } from '../utils/dateHelper';
import { isSupplyClothingApplication } from '../utils/workflowHelper';
import {
  consolidateGenformsBySerial,
  getGenformMembers,
  matchesGenformApplicant,
  toBengaliDigits,
} from '../utils/genformGenerator';
import { PersonnelStateDashboard } from './PersonnelStateDashboard';
import { PersonnelStateModal } from './PersonnelStateModal';
import { GenformStateSheetModal } from './GenformStateSheetModal';
import { PersonnelStatusChart } from './PersonnelStatusChart';
import { BiodataSheetModal } from './BiodataSheetModal';
import { MlrMonthlyListModal } from './MlrMonthlyListModal';
import { BulkMlrGenformModal } from './BulkMlrGenformModal';
import { MonthlyCategorySummaryCard } from './MonthlyCategorySummaryCard';
import { ClothingApplicationPrintModal } from './ClothingApplicationPrintModal';

interface DashboardProps {
  currentUser: UserRoleProfile;
  applications: Application[];
  allApplications?: Application[];
  genforms: OfficialGenformDocument[];
  mlrSheets?: MonthlyMlrSheetRecord[];
  onSaveMlrSheet?: (sheet: MonthlyMlrSheetRecord) => Promise<boolean> | void;
  onDeleteMlrSheet?: (sheetId: string) => Promise<boolean> | void;
  dailyStates?: DailyPersonnelStateRecord[];
  onDeleteDailyState?: (dateId: string) => void;
  onNavigate: (
    tab: 'dashboard' | 'applications' | 'new_app' | 'ta_da' | 'ta_da_manual' | 'archive'
  ) => void;
  onSelectApplication: (app: Application) => void;
  onSelectGenform: (genform: OfficialGenformDocument) => void;
  onOpenRules: () => void;
  personnelList?: UserRoleProfile[];
  onUpdatePersonnelState?: (
    pNo: string,
    serviceStatus: 'present' | 'absent' | 'leave' | 'ty_duty' | 'break_out' | 'awol' | 'hospital' | 'custody',
    statusRemarks: string,
    statusIncidentDate: string,
    statusGxoRef: string,
    options?: { targetDate?: string; adminReason?: string }
  ) => void;
  onIssueMlrGenforms?: (newGenforms: OfficialGenformDocument[]) => void;
  onOpenDirectGenform?: (options?: {
    selectAll?: boolean;
    mode?: 'joint' | 'individual';
    scope?: 'sailor' | 'officer' | 'all';
  }) => void;
}

const getLocalTodayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const Dashboard: React.FC<DashboardProps> = ({
  currentUser,
  applications,
  allApplications,
  genforms,
  mlrSheets = [],
  onSaveMlrSheet,
  onDeleteMlrSheet,
  dailyStates = [],
  onDeleteDailyState,
  onNavigate,
  onSelectApplication,
  onSelectGenform,
  onOpenRules,
  personnelList = [],
  onUpdatePersonnelState,
  onIssueMlrGenforms,
  onOpenDirectGenform,
}) => {
  const { language, t } = useLanguage();
  const todayIso = getLocalTodayIso();
  const [isStateModalOpen, setIsStateModalOpen] = useState(false);
  const [selectedPersonForState, setSelectedPersonForState] = useState<UserRoleProfile | null>(null);
  const [selectedStateDate, setSelectedStateDate] = useState<string>(todayIso);
  const [isGenformStateOpen, setIsGenformStateOpen] = useState(false);
  const [isMyBiodataOpen, setIsMyBiodataOpen] = useState(false);
  const [isMlrModalOpen, setIsMlrModalOpen] = useState(false);
  const [isBulkMlrOpen, setIsBulkMlrOpen] = useState(false);
  const [clothingPrintApp, setClothingPrintApp] = useState<Application | null>(null);

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';

  const isApplicant =
    currentUser.role === 'applicant_officer' ||
    currentUser.role === 'applicant_sailor';

  const isRegulatingOffice = currentUser.role === 'regulating_office';
  const isClothingOffice = currentUser.role === 'clothing_office';
  const isGenformCellRole =
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors';

  const canMonitorState =
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    isRegulatingOffice ||
    isAdmin;

  // Strictly count ONLY applicant officers and applicant sailors in Personnel State
  const stateEligiblePersonnel = personnelList.filter(
    (p) => p.role === 'applicant_officer' || p.role === 'applicant_sailor'
  );

  const isPrivileged =
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    isGenformCellRole ||
    isAdmin;

  const isCommandOrAdmin =
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    isAdmin;

  const canViewAndPrepareAllMlr = isRegulatingOffice || isAdmin;
  const canOpenMonthlyMlrModal = canViewAndPrepareAllMlr || isApplicant;

  const canManageMlr =
    Boolean(onIssueMlrGenforms) && canViewAndPrepareAllMlr;

  const consolidatedGenforms = consolidateGenformsBySerial(genforms);

  const userGenforms = isPrivileged
    ? consolidatedGenforms
    : currentUser.role === 'regulating_office'
    ? consolidatedGenforms.filter(
        (g) => g.prefixType !== 'O/' || g.mlrStatus === 'granted' || g.mlrStatus === 'cancelled'
      )
    : consolidatedGenforms.filter((g) =>
        matchesGenformApplicant(g, currentUser.pNo, currentUser.nameBn, currentUser.nameEn)
      );

  const isOwnerOfApp = (a: Application) =>
    a.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase() ||
    a.applicant.id === currentUser.id;

  const scopedApps = isCommandOrAdmin
    ? applications
    : currentUser.role === 'genform_cell'
    ? applications.filter((a) => !isSupplyClothingApplication(a) || isOwnerOfApp(a))
    : currentUser.role === 'genform_cell_officers'
    ? applications.filter(
        (a) =>
          (a.applicant.type === 'officer' && !isSupplyClothingApplication(a)) ||
          isOwnerOfApp(a)
      )
    : currentUser.role === 'genform_cell_sailors'
    ? applications.filter(
        (a) =>
          (a.applicant.type === 'sailor' && !isSupplyClothingApplication(a)) ||
          isOwnerOfApp(a)
      )
    : currentUser.role === 'regulating_office'
    ? applications.filter(
        (a) =>
          (a.applicant.type === 'sailor' && !isSupplyClothingApplication(a)) ||
          isOwnerOfApp(a)
      )
    : isClothingOffice
    ? applications.filter(
        (a) => (isSupplyClothingApplication(a) && a.status === 'approved') || isOwnerOfApp(a)
      )
    : currentUser.role === 'divisional_officer_officers'
    ? applications.filter((a) => a.applicant.type === 'officer' || isOwnerOfApp(a))
    : currentUser.role === 'additional_divisional_officer' || currentUser.role === 'divisional_officer_sailors'
    ? applications.filter((a) => a.applicant.type === 'sailor' || isOwnerOfApp(a))
    : currentUser.role === 'supply_officer'
    ? applications.filter((a) => isSupplyClothingApplication(a) || isOwnerOfApp(a))
    : applications.filter((a) => isOwnerOfApp(a));

  const pendingCount = scopedApps.filter(
    (a) => a.status === 'submitted' || a.status === 'under_review'
  ).length;
  const approvedReadyCount = scopedApps.filter((a) => a.status === 'approved').length;
  const clothingPendingIssueApps = scopedApps.filter(
    (a) => isSupplyClothingApplication(a) && a.status === 'approved' && !a.clothingIssued
  );
  const clothingIssuedCount = scopedApps.filter(
    (a) => isSupplyClothingApplication(a) && a.status === 'approved' && Boolean(a.clothingIssued)
  ).length;
  const promulgatedCount = userGenforms.length;

  // Monthly category-wise application count visibility:
  // - Applicants see ONLY their own applications.
  // - CO, XO, Regulating Office (and Admin / central Genform Cell) see ALL personnel applications
  //   (excluding Supply Officer clothing applications for Regulating Office & Genform Cell).
  // - DO (Officers) sees Officer applicants; DO (Sailors) & Additional DO see Sailor applicants.
  const baseAppsPool = allApplications || applications;

  const canSeeAllInMonthlySummary =
    isAdmin ||
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'regulating_office' ||
    currentUser.role === 'genform_cell';

  const isOfficerBranchSummary =
    currentUser.role === 'divisional_officer_officers' ||
    currentUser.role === 'staff_officer' ||
    currentUser.role === 'genform_cell_officers';

  const isSailorBranchSummary =
    currentUser.role === 'additional_divisional_officer' ||
    currentUser.role === 'divisional_officer_sailors' ||
    currentUser.role === 'genform_cell_sailors';

  const monthlySummaryApps = isAdmin
    ? baseAppsPool
    : canSeeAllInMonthlySummary
    ? baseAppsPool.filter((a) => {
        if (isOwnerOfApp(a)) return true;
        if (a.category === 'ta_da') return false;
        if ((isRegulatingOffice || isGenformCellRole) && isSupplyClothingApplication(a)) {
          return false;
        }
        return true;
      })
    : isOfficerBranchSummary
    ? baseAppsPool.filter(
        (a) =>
          (a.applicant.type === 'officer' &&
            a.category !== 'ta_da' &&
            (!isGenformCellRole || !isSupplyClothingApplication(a))) ||
          isOwnerOfApp(a)
      )
    : isSailorBranchSummary
    ? baseAppsPool.filter(
        (a) =>
          (a.applicant.type === 'sailor' &&
            a.category !== 'ta_da' &&
            (!isGenformCellRole || !isSupplyClothingApplication(a))) ||
          isOwnerOfApp(a)
      )
    : currentUser.role === 'supply_officer'
    ? baseAppsPool.filter((a) => isSupplyClothingApplication(a) || isOwnerOfApp(a))
    : isClothingOffice
    ? baseAppsPool.filter(
        (a) => (isSupplyClothingApplication(a) && a.status === 'approved') || isOwnerOfApp(a)
      )
    : baseAppsPool.filter((a) => isOwnerOfApp(a));

  const monthlyScopeLabelBn = canSeeAllInMonthlySummary
    ? 'সকল কর্মকর্তা ও নাবিক'
    : isOfficerBranchSummary
    ? 'নিজ শাখা (সকল কর্মকর্তা আবেদনকারী)'
    : isSailorBranchSummary
    ? 'নিজ শাখা (সকল নাবিক আবেদনকারী)'
    : currentUser.role === 'supply_officer'
    ? 'ক্লোথিং আবেদন ও নিজস্ব'
    : isClothingOffice
    ? 'সরবরাহ অনুমোদিত ও ইস্যুকৃত ক্লোথিং আবেদন'
    : 'শুধুমাত্র আপনার নিজস্ব আবেদন';

  const monthlyScopeLabelEn = canSeeAllInMonthlySummary
    ? 'All Officers & Sailors'
    : isOfficerBranchSummary
    ? 'Own Branch (Officer Applicants)'
    : isSailorBranchSummary
    ? 'Own Branch (Sailor Applicants)'
    : currentUser.role === 'supply_officer'
    ? 'Clothing & Own Applications'
    : isClothingOffice
    ? 'Approved & Issued Clothing Applications'
    : 'Your Own Applications Only';

  return (
    <div className="space-y-6">
      {/* Naval Hero Card */}
      <div className="relative rounded-2xl overflow-hidden bg-slate-950 text-white border border-slate-800 shadow-md">
        {/* Background frigate image overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity"
          style={{ backgroundImage: `url('/src/assets/images/bn_navy_frigate_1791619890814.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-blue-950/70" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-bold text-amber-400 font-mono">
                BANGLADESH NAVY · PERSONNEL ADMINISTRATION
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {language === 'bn'
                ? 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম'
                : 'Bangladesh Navy Automation System'}
            </h1>

            <p className="text-xs sm:text-sm text-amber-300 font-semibold tracking-wide">
              {language === 'bn'
                ? 'Bangladesh Navy Automation System'
                : 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম'}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {isApplicant && (
                <>
                  <button
                    onClick={() => onNavigate('new_app')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {t.createNewAppAction}
                  </button>

                  <button
                    onClick={() => onNavigate('ta_da')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-lg shadow transition-colors cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    {language === 'bn' ? 'ভ্রমণ ও দৈনিক ভাতা (TA/DA)' : 'TA / DA Bill'}
                  </button>

                  <button
                    onClick={() => onNavigate('ta_da_manual')}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs rounded-lg shadow transition-colors cursor-pointer"
                  >
                    <Calculator className="w-4 h-4" />
                    {language === 'bn' ? 'ম্যানুয়াল TA/DA' : 'Manual TA/DA'}
                  </button>

                  <button
                    onClick={() => setIsMyBiodataOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-400/95 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow transition-colors cursor-pointer"
                    title="আপনার নিজস্ব সার্ভিস বায়োডাটা PDF আকারে প্রদর্শন ও প্রিন্ট করুন"
                  >
                    <FileText className="w-4 h-4 text-slate-950" />
                    {language === 'bn' ? 'আমার বায়োডাটা (PDF)' : 'My Biodata (PDF)'}
                  </button>
                </>
              )}

              <button
                onClick={() => onNavigate('archive')}
                className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-lg backdrop-blur-sm border border-white/20 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                {t.viewArchiveAction}
              </button>

              <button
                onClick={() => setIsGenformStateOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600/80 hover:bg-blue-600 text-white font-bold text-xs rounded-lg backdrop-blur-sm border border-blue-400/50 transition-colors cursor-pointer"
                title="আপনার জেনফর্মসমূহ স্টেট মতো (A4 Landscape টেবিল) আকারে প্রিন্ট করুন"
              >
                <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                {language === 'bn' ? 'স্টেট আকারে জেনফর্ম প্রিন্ট' : 'Print Genform State'}
              </button>

              {canOpenMonthlyMlrModal && (
                <button
                  onClick={() => setIsMlrModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-600/90 hover:bg-teal-500 text-white font-bold text-xs rounded-lg border border-teal-300/40 transition-colors cursor-pointer"
                  title={
                    canViewAndPrepareAllMlr
                      ? 'মাসিক MLR, TJRA ও LRA তালিকা (A4 Landscape) প্রস্তুত ও PDF প্রিন্ট করুন'
                      : 'আপনার নিজস্ব মাসিক MLR, TJRA ও LRA দেখুন ও PDF প্রিন্ট করুন'
                  }
                >
                  <FileSpreadsheet className="w-4 h-4 text-amber-300" />
                  {canViewAndPrepareAllMlr
                    ? language === 'bn'
                      ? 'মাসিক MLR তালিকা (PDF)'
                      : 'Monthly MLR List (PDF)'
                    : language === 'bn'
                    ? 'আমার মাসিক MLR (PDF)'
                    : 'My Monthly MLR (PDF)'}
                </button>
              )}

              {onOpenDirectGenform && (
                <button
                  onClick={() => onOpenDirectGenform({ selectAll: false, mode: 'joint' })}
                  className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow transition-colors cursor-pointer"
                  title="যেকোনো সময় যেকোনো কর্মকর্তা বা নাবিকের একক বা যৌথ জেনফর্ম সরাসরি জারি করুন"
                >
                  <Stamp className="w-4 h-4 text-slate-950" />
                  {language === 'bn'
                    ? 'তাৎক্ষণিক জেনফর্ম জারি (একক / যৌথ)'
                    : 'Direct Issue Genform'}
                </button>
              )}

              {canManageMlr && (
                <button
                  onClick={() => setIsBulkMlrOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-700/90 hover:bg-cyan-600 text-white font-bold text-xs rounded-lg border border-cyan-300/40 transition-colors cursor-pointer"
                  title="রেগুলেটিং অফিস ও এডমিন: একত্রে ও টিক মার্ক দিয়ে MLR মঞ্জুর/বাতিল করুন"
                >
                  <CheckSquare className="w-4 h-4 text-amber-300" />
                  {language === 'bn' ? 'MLR মঞ্জুর / বাতিল' : 'Grant / Cancel MLR'}
                </button>
              )}

              {isAdmin && (
                <button
                  onClick={onOpenRules}
                  className="flex items-center gap-1.5 px-3 py-2 text-slate-300 hover:text-white text-xs transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-blue-400" />
                  {t.rulesGuide}
                </button>
              )}
            </div>
          </div>

          {/* Crest & Current role card */}
          <div className="bg-slate-900/90 border border-slate-700/80 backdrop-blur-md rounded-xl p-4 min-w-[260px] flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-full overflow-hidden border border-amber-400/60 bg-slate-950 shrink-0 shadow-md">
              {currentUser.photoUrl ? (
                <img
                  src={currentUser.photoUrl}
                  alt={currentUser.nameBn}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src="/src/assets/images/bn_navy_crest_1791619872028.jpg"
                  alt="Bangladesh Navy Crest"
                  className="w-full h-full object-contain p-0.5"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            <div className="text-xs">
              <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider block">
                {language === 'bn' ? 'লগইনকৃত ভূমিকা' : 'Logged-in Account'}
              </span>
              <div className="font-bold text-white text-sm">
                {language === 'bn' ? currentUser.nameBn : currentUser.nameEn}
              </div>
              <div className="text-slate-400 font-mono text-[11px] mt-0.5">
                {currentUser.rank} · {language === 'bn' ? 'পি/ও:' : 'P/O:'} {currentUser.pNo}
              </div>
              <div className="text-slate-400 text-[10px] mt-0.5 line-clamp-1">
                {currentUser.baseUnitBn || (currentUser as any).unit}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Direct Anytime Genform Issuance Command Card for Genform Issue Cell (Sailors / Officers / Central) & Admin */}
      {onOpenDirectGenform && (
        <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-950 text-white rounded-2xl border border-amber-400/40 shadow-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold text-[11px]">
                {currentUser.role === 'genform_cell_sailors'
                  ? 'জেনফর্ম ইস্যু সেল (নাবিক শাখা)'
                  : currentUser.role === 'genform_cell_officers'
                  ? 'জেনফর্ম ইস্যু সেল (কর্মকর্তা শাখা)'
                  : 'জেনফর্ম ইস্যু সেল (কর্মকর্তা ও নাবিক)'}
              </span>
              <span className="text-xs font-mono text-amber-300">
                বাঃ নৌঃ ২৩৮ · আবেদন ছাড়াই তাৎক্ষণিক জারি
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              যেকোনো সময় সরাসরি জেনফর্ম জারি (একক, টিক মার্ক বা সবাইকে একত্রে যৌথ জেনফর্ম)
            </h2>
            <p className="text-xs text-slate-300">
              {currentUser.role === 'genform_cell_sailors'
                ? 'কোনো আবেদন ছাড়াই যেকোনো নাবিকের জন্য ১টি যৌথ জেনফর্ম অথবা আলাদা আলাদা ক্রমিক জেনফর্ম তাৎক্ষণিক জারি করুন।'
                : currentUser.role === 'genform_cell_officers'
                ? 'কোনো আবেদন ছাড়াই যেকোনো কর্মকর্তার জন্য ১টি যৌথ জেনফর্ম অথবা আলাদা আলাদা ক্রমিক জেনফর্ম তাৎক্ষণিক জারি করুন।'
                : 'কোনো আবেদন ছাড়াই যেকোনো কর্মকর্তা ও নাবিকের জন্য ১টি যৌথ জেনফর্ম অথবা আলাদা আলাদা ক্রমিক জেনফর্ম তাৎক্ষণিক জারি করুন।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDirectGenform({ selectAll: false, mode: 'joint' })}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer transition-colors"
            >
              <CheckSquare className="w-4 h-4" />
              একক / পছন্দমতো একাধিক সিলেক্ট
            </button>
            <button
              type="button"
              onClick={() => onOpenDirectGenform({ selectAll: true, mode: 'joint' })}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Users className="w-4 h-4 text-amber-200" />
              সবাইকে একত্রে যৌথ জেনফর্ম
            </button>
            <button
              type="button"
              onClick={() => onOpenDirectGenform({ selectAll: false, mode: 'individual' })}
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/25 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Stamp className="w-4 h-4 text-amber-300" />
              আলাদা ক্রমিক জেনফর্ম
            </button>
          </div>
        </div>
      )}

      {/* Daily Personnel State Board & Printable State Sheet for Command, Regulating Office, DOs, Genform Cell, and Admin (Only Applicant Officers & Sailors counted) */}
      {canMonitorState && (stateEligiblePersonnel.length > 0 || dailyStates.length > 0) && (
        <PersonnelStateDashboard
          personnelList={stateEligiblePersonnel}
          currentUser={currentUser}
          dailyStates={dailyStates}
          onDeleteDailyState={onDeleteDailyState}
          onOpenStateModal={(person, targetDate) => {
            setSelectedPersonForState(person || null);
            setSelectedStateDate(targetDate || todayIso);
            setIsStateModalOpen(true);
          }}
          onOpenMlrList={canViewAndPrepareAllMlr ? () => setIsMlrModalOpen(true) : undefined}
          onOpenBulkMlr={canManageMlr ? () => setIsBulkMlrOpen(true) : undefined}
        />
      )}

      {/* Clothing Office Approved Applications & Issuance Command Card */}
      {isClothingOffice && (
        <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-emerald-950 text-white rounded-2xl border border-teal-400/40 shadow-md p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-teal-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1">
                  <PackageCheck className="w-3.5 h-3.5" />
                  ক্লোথিং অফিস (Clothing Office)
                </span>
                <span className="text-xs font-mono text-amber-300">
                  ইস্যুর অপেক্ষায়: {toBengaliDigits(clothingPendingIssueApps.length)}টি · মালামাল ইস্যু সম্পন্ন:{' '}
                  {toBengaliDigits(clothingIssuedCount)}টি
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                {clothingPendingIssueApps.length > 0
                  ? `সরবরাহ কর্মকর্তা কর্তৃক ${toBengaliDigits(clothingPendingIssueApps.length)}টি ক্লোথিং আবেদন অনুমোদিত হয়েছে`
                  : 'সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত ক্লোথিং আবেদনসমূহ'}
              </h2>
              <p className="text-xs text-slate-300">
                {clothingPendingIssueApps.length > 0
                  ? 'অনুমোদিত আবেদনটি PDF আকারে প্রিন্ট করুন এবং মালামাল প্রদানের পর "মালামাল ইস্যু হয়েছে" নিশ্চিত করুন (ইস্যুর পর পুনরায় আর ইস্যু করা যাবে না)।'
                  : 'সরবরাহ কর্মকর্তা কোনো ক্লোথিং আবেদন মঞ্জুর করলে এখানে তাৎক্ষণিক বার্তা প্রদর্শিত হবে এবং PDF প্রিন্ট ও এককালীন মালামাল ইস্যু করা যাবে।'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer shrink-0"
            >
              <FileText className="w-4 h-4" />
              সকল ক্লোথিং আবেদন দেখুন
            </button>
          </div>

          {scopedApps.filter((a) => isSupplyClothingApplication(a) && a.status === 'approved').length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {scopedApps
                .filter((a) => isSupplyClothingApplication(a) && a.status === 'approved')
                .slice(0, 4)
                .map((cApp) => (
                  <div
                    key={cApp.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                      cApp.clothingIssued
                        ? 'bg-slate-900/80 border-teal-500/40'
                        : 'bg-white/10 border-amber-400/50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-amber-300">
                          {cApp.trackingNumber}
                        </span>
                        {cApp.clothingIssued ? (
                          <span className="px-2 py-0.5 rounded bg-teal-500 text-slate-950 font-extrabold text-[10px] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            মালামাল ইস্যু হয়েছে
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-emerald-400 text-slate-950 font-extrabold text-[10px]">
                            সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-white">
                        {cApp.applicant.rankBn} {cApp.applicant.nameBn} (পি/ও: {cApp.applicant.pNo})
                      </div>
                      <div className="text-[11px] text-slate-300 line-clamp-1">
                        {cApp.titleBn}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setClothingPrintApp(cApp)}
                        className="px-3 py-1.5 rounded-lg bg-white text-slate-950 hover:bg-amber-100 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-900" />
                        আবেদন PDF প্রিন্ট
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectApplication(cApp)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1.5 cursor-pointer ${
                          cApp.clothingIssued
                            ? 'bg-slate-800 text-teal-300 border border-teal-500/40 hover:bg-slate-700'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        {cApp.clothingIssued ? 'ইস্যু তথ্য দেখুন' : 'মালামাল ইস্যু করুন'}
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {isClothingOffice
                ? (language === 'bn' ? 'প্রাপ্ত ক্লোথিং আবেদন' : 'Approved Clothing Apps')
                : isPrivileged
                ? (language === 'bn' ? 'মোট দাখিলকৃত আবেদন' : 'Total Applications')
                : (language === 'bn' ? 'আমার দাখিলকৃত আবেদন' : 'My Applications')}
            </span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2 font-mono tabular-nums">
            {scopedApps.length}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isClothingOffice
              ? (language === 'bn' ? 'সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত' : 'Approved by Supply Officer')
              : (language === 'bn' ? 'সকল ক্যাটাগরি সমন্বিত' : 'All categories')}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {isClothingOffice
                ? (language === 'bn' ? 'মালামাল ইস্যু বাকি' : 'Pending Item Issue')
                : (language === 'bn' ? 'পর্যালোচনাধীন আবেদন' : 'Under Review')}
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-2 font-mono tabular-nums">
            {isClothingOffice ? clothingPendingIssueApps.length : pendingCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isClothingOffice
              ? (language === 'bn' ? 'ক্লোথিং স্টোর হতে ইস্যুর অপেক্ষায়' : 'Awaiting store issuance')
              : (language === 'bn' ? 'বিভাগীয় ও ডেস্ক সুপারিশ প্রক্রিয়াধীন' : 'Pending recommendation')}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {isClothingOffice
                ? (language === 'bn' ? 'মালামাল ইস্যু হয়েছে' : 'Items Issued')
                : (language === 'bn' ? 'অনুমোদিত (জেনফর্ম প্রস্তুত)' : 'Approved Applications')}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2 font-mono tabular-nums">
            {isClothingOffice ? clothingIssuedCount : approvedReadyCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {isClothingOffice
              ? (language === 'bn' ? 'ইস্যু সম্পন্ন ও স্থায়ীভাবে লক' : 'Issued & locked')
              : (language === 'bn' ? 'বাঃ নৌঃ ২৩৮ জারির অপেক্ষায়' : 'Ready for publication')}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {language === 'bn' ? 'প্রকাশিত জেনফর্ম (বাঃ নৌঃ ২৩৮)' : 'Promulgated in Genform'}
            </span>
            <Stamp className="w-4 h-4 text-blue-900" />
          </div>
          <div className="text-2xl font-extrabold text-blue-900 mt-2 font-mono tabular-nums">
            {promulgatedCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {language === 'bn' ? 'সার্ভিস অর্ডারে সক্রিয়ভাবে জারি' : 'Form BN-238 Promulgated'}
          </span>
        </div>
      </div>

      {/* Live Monthly Applications by Category Bar Chart */}
      <MonthlyCategorySummaryCard
        applications={monthlySummaryApps}
        isApplicant={isApplicant}
        allowRankFilter={canSeeAllInMonthlySummary}
        scopeLabelBn={monthlyScopeLabelBn}
        scopeLabelEn={monthlyScopeLabelEn}
        onNavigate={onNavigate}
      />

      {/* Live Recharts Personnel Status Distribution Chart (Visible to Command & Staff Roles; Hidden from Individual Applicants) */}
      {!isApplicant && stateEligiblePersonnel.length > 0 && (
        <PersonnelStatusChart personnelList={stateEligiblePersonnel} />
      )}

      {/* Two-Column split: Pending/Recent Applications & Recent Promulgated Genforms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Applications Queue */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-900" />
                {t.recentApplications}
              </h3>
              <p className="text-[11px] text-slate-500">
                {language === 'bn' ? 'কার্যক্রম পরিচালনা বা বিস্তারিত পর্যবেক্ষণের জন্য ক্লিক করুন' : 'Click to inspect details and chain of command'}
              </p>
            </div>

            <button
              onClick={() => onNavigate('applications')}
              className="text-xs font-semibold text-blue-900 hover:text-blue-950 flex items-center gap-1 cursor-pointer"
            >
              {language === 'bn' ? 'সকল দেখুন' : 'View All'} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {scopedApps.slice(0, 4).map((app) => {
              const photoSrc = app.applicantPhotoUrl || app.applicant.photoUrl;

              return (
                <div
                  key={app.id}
                  onClick={() => onSelectApplication(app)}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 px-2 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-10 rounded overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center shadow-xs">
                      {photoSrc ? (
                        <img src={photoSrc} alt={app.applicant.nameBn} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 font-sans">
                          {language === 'bn' ? app.applicant.nameBn : app.applicant.nameEn}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {language === 'bn' ? 'পি/ও:' : 'P/O:'} {app.applicant.pNo}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">
                        {language === 'bn' ? app.titleBn : app.titleEn}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        app.status === 'approved' && isSupplyClothingApplication(app) && app.clothingIssued
                          ? 'bg-teal-100 text-teal-900 border border-teal-300 font-bold'
                          : app.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : app.status === 'promulgated'
                          ? 'bg-blue-900 text-white font-bold'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {app.status === 'submitted' && t.statusSubmitted}
                      {app.status === 'under_review' && t.statusUnderReview}
                      {app.status === 'approved' &&
                        (isSupplyClothingApplication(app)
                          ? app.clothingIssued
                            ? language === 'bn'
                              ? 'মালামাল ইস্যু হয়েছে'
                              : 'Items Issued'
                            : language === 'bn'
                            ? 'অনুমোদিত (ক্লোথিং অফিসে প্রেরিত)'
                            : 'Approved (To Clothing Office)'
                          : t.statusApproved)}
                      {app.status === 'promulgated' && t.statusPromulgated}
                      {app.status === 'rejected' && t.statusRejected}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                      {formatDateDMY(app.submissionDate)}
                    </span>
                  </div>
                </div>
              );
            })}

            {scopedApps.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                {t.noRecentApps}
              </div>
            )}
          </div>
        </div>

        {/* Right: Genforms Published */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Stamp className="w-4 h-4 text-blue-900" />
                {language === 'bn' ? 'প্রকাশিত অফিসিয়াল জেনফর্ম ২৩৮' : 'Promulgated Genform BN-238 Records'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {language === 'bn' ? 'স্বাক্ষরিত ও জারি হওয়া অফিসিয়াল সাধারণ তথ্য নথি' : 'Officially signed and dispatched Naval Genform orders'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsGenformStateOpen(true)}
                className="text-[11px] font-bold px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 flex items-center gap-1 cursor-pointer"
                title="জেনফর্ম স্টেট শীট আকারে প্রিন্ট (A4 Landscape)"
              >
                <FileSpreadsheet className="w-3 h-3 text-blue-800" />
                <span>স্টেট প্রিন্ট</span>
              </button>
              <button
                onClick={() => onNavigate('archive')}
                className="text-xs font-semibold text-blue-900 hover:text-blue-950 flex items-center gap-1 cursor-pointer"
              >
                {language === 'bn' ? 'আর্কাইভ দেখুন' : 'View Archive'} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {userGenforms.slice(0, 4).map((g) => (
              <div
                key={g.id}
                onClick={() => onSelectGenform(g)}
                className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 px-2 rounded-lg cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-950 font-mono">
                      {g.genformSlNo}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-mono">
                      {g.prefixType === 'O/' ? 'কর্মকর্তা (O/)' : 'নাবিক (নৌ/)'}
                    </span>
                    {getGenformMembers(g).length > 1 && (
                      <span className="text-[10px] px-1.5 py-0.2 bg-indigo-50 border border-indigo-200 rounded text-indigo-900 font-bold">
                        যৌথ ({toBengaliDigits(getGenformMembers(g).length)} জন)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-800 font-semibold mt-0.5 line-clamp-1">
                    {(() => {
                      const members = getGenformMembers(g);
                      if (members.length > 5) return `অপর পৃষ্ঠা দ্রষ্টব্য (${toBengaliDigits(members.length)} জন)`;
                      if (members.length > 1) return members.map((m) => m.nameBn || m.nameEn).join(', ');
                      return g.nameEn;
                    })()}
                  </div>
                  <div className="text-[10px] text-slate-500 line-clamp-1">
                    {g.paragraphs[0]}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-slate-900 font-mono block">
                    {formatDateDMY(g.signDate)}
                  </span>
                  <span className="text-[10px] text-amber-600 block mt-0.5">
                    {g.shipOrBaseBn}
                  </span>
                </div>
              </div>
            ))}

            {userGenforms.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                {language === 'bn' ? 'কোনো প্রকাশিত জেনফর্ম পাওয়া যায়নি' : 'No promulgated genform records yet'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personnel State Update Modal */}
      {canMonitorState && isStateModalOpen && onUpdatePersonnelState && (() => {
        const savedForDate = dailyStates.find(
          (d) => d.date === selectedStateDate || d.id === selectedStateDate
        );
        const modalPersonnelList: UserRoleProfile[] =
          selectedStateDate !== todayIso && savedForDate
            ? savedForDate.records.map((rec) => {
                const live = stateEligiblePersonnel.find(
                  (p) => p.pNo.toLowerCase() === rec.pNo.toLowerCase()
                );
                return {
                  ...(live || {
                    id: `snap_${rec.pNo}`,
                    pNo: rec.pNo,
                    nameBn: rec.nameBn,
                    nameEn: rec.nameEn,
                    rank: rec.rank,
                    rankBn: rec.rankBn,
                    rankEn: rec.rankEn || rec.rank,
                    type: rec.type,
                    branchBn: rec.branchBn,
                    branchEn: rec.branchBn,
                    appointmentBn: rec.appointmentBn || '',
                    baseUnitBn: rec.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
                    phone: '',
                    email: '',
                    pin: '',
                    role: rec.type === 'officer' ? 'applicant_officer' : 'applicant_sailor',
                    roleTitleBn: rec.type === 'officer' ? 'কর্মকর্তা' : 'নাবিক',
                    joinedDate: '',
                    badge: rec.rank,
                  }),
                  serviceStatus: rec.serviceStatus || 'present',
                  statusRemarks: rec.statusRemarks || '',
                  statusIncidentDate: rec.statusIncidentDate || '',
                  statusGxoRef: rec.statusGxoRef || '',
                };
              })
            : stateEligiblePersonnel;

        return (
          <PersonnelStateModal
            personnelList={modalPersonnelList}
            initialPersonnel={selectedPersonForState}
            targetDate={selectedStateDate}
            todayIso={todayIso}
            isAdmin={isAdmin}
            isSavedState={Boolean(savedForDate)}
            onSave={onUpdatePersonnelState}
            onClose={() => {
              setIsStateModalOpen(false);
              setSelectedPersonForState(null);
            }}
          />
        );
      })()}

      {/* Applicant Genform State-Style Print Modal (A4 Landscape) */}
      {isGenformStateOpen && (
        <GenformStateSheetModal
          genforms={userGenforms}
          currentUser={currentUser}
          onClose={() => setIsGenformStateOpen(false)}
        />
      )}

      {/* Current User's Personal Service Biodata PDF Export Modal (Applicants Only) */}
      {isApplicant && isMyBiodataOpen && (
        <BiodataSheetModal
          person={currentUser}
          onClose={() => setIsMyBiodataOpen(false)}
        />
      )}

      {/* Monthly MLR, TJRA & LRA List PDF Export Modal */}
      {canOpenMonthlyMlrModal && isMlrModalOpen && (
        <MlrMonthlyListModal
          accounts={personnelList}
          genforms={genforms}
          applications={allApplications || applications}
          currentUser={currentUser}
          mlrSheets={mlrSheets}
          onSaveMlrSheet={onSaveMlrSheet}
          onDeleteMlrSheet={onDeleteMlrSheet}
          onIssueMlrGenforms={onIssueMlrGenforms}
          onClose={() => setIsMlrModalOpen(false)}
        />
      )}

      {/* Bulk & Single Checkbox MLR Grant / Cancel Genform Manager */}
      {canManageMlr && isBulkMlrOpen && onIssueMlrGenforms && (
        <BulkMlrGenformModal
          accounts={personnelList}
          genforms={genforms}
          currentUser={currentUser}
          onIssueGenforms={onIssueMlrGenforms}
          onClose={() => setIsBulkMlrOpen(false)}
        />
      )}

      {/* Standalone Clothing Application PDF Print Modal */}
      {clothingPrintApp && (
        <ClothingApplicationPrintModal
          application={clothingPrintApp}
          onClose={() => setClothingPrintApp(null)}
        />
      )}
    </div>
  );
};
