import React, { useState } from 'react';
import { DailyPersonnelStateRecord, UserRoleProfile } from '../types/navy';
import {
  Users,
  Printer,
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserX,
  FileText,
  Building,
  Edit,
  FileSpreadsheet,
  CheckSquare,
  Calendar,
  ShieldAlert,
  Trash2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { formatDateDMY } from '../utils/dateHelper';
import {
  PersonnelStateSheetModal,
  StateSheetMode,
  PersonnelTypeFilter,
} from './PersonnelStateSheetModal';
import { evaluateMlrEligibility } from '../utils/mlrHelper';

interface PersonnelStateDashboardProps {
  personnelList: UserRoleProfile[];
  currentUser: UserRoleProfile;
  dailyStates?: DailyPersonnelStateRecord[];
  onOpenStateModal: (personnel?: UserRoleProfile, targetDate?: string) => void;
  onDeleteDailyState?: (dateId: string) => void;
  onOpenMlrList?: () => void;
  onOpenBulkMlr?: () => void;
}

const getLocalTodayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const PersonnelStateDashboard: React.FC<PersonnelStateDashboardProps> = ({
  personnelList,
  currentUser,
  dailyStates = [],
  onOpenStateModal,
  onDeleteDailyState,
  onOpenMlrList,
  onOpenBulkMlr,
}) => {
  const todayIso = getLocalTodayIso();
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [rankTypeFilter, setRankTypeFilter] = useState<'all' | 'officer' | 'sailor'>('all');
  const [isSheetModalOpen, setIsSheetModalOpen] = useState(false);
  const [sheetModalMode, setSheetModalMode] = useState<StateSheetMode>('detailed');
  const [sheetPersonnelType, setSheetPersonnelType] = useState<PersonnelTypeFilter>('all');
  const [isListExpanded, setIsListExpanded] = useState<boolean>(false);
  const [deleteDateConfirm, setDeleteDateConfirm] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const canViewPersonnelState =
    currentUser.role === 'commanding_officer' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'regulating_office' ||
    isAdmin;

  if (!canViewPersonnelState) {
    return null;
  }

  const canManageStatus =
    currentUser.role === 'regulating_office' || isAdmin;

  const canManageMlr =
    currentUser.role === 'regulating_office' || isAdmin;

  const isTodaySelected = selectedDate === todayIso;
  const selectedDailyRecord = dailyStates.find(
    (d) => d.date === selectedDate || d.id === selectedDate
  );
  const sortedDailyStates = [...dailyStates].sort((a, b) => b.date.localeCompare(a.date));
  const canEditSelectedDate = canManageStatus && (isTodaySelected || isAdmin);

  // Build displayed personnel list based on selected date (today = live roll, historical = archived daily snapshot)
  const displayedPersonnelList: UserRoleProfile[] = isTodaySelected
    ? personnelList
    : selectedDailyRecord
    ? selectedDailyRecord.records.map((rec) => {
        const liveMatch = personnelList.find(
          (p) => p.pNo.toLowerCase() === rec.pNo.toLowerCase()
        );
        return {
          ...(liveMatch || {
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
          nameBn: rec.nameBn,
          nameEn: rec.nameEn,
          rank: rec.rank,
          rankBn: rec.rankBn,
          type: rec.type,
          branchBn: rec.branchBn,
          appointmentBn: rec.appointmentBn ?? liveMatch?.appointmentBn ?? '',
          baseUnitBn: rec.baseUnitBn ?? liveMatch?.baseUnitBn ?? 'বাঃ নৌঃ জাঃ নির্ভীক',
          residenceType: rec.residenceType ?? liveMatch?.residenceType,
          dutyPostingType: rec.dutyPostingType ?? liveMatch?.dutyPostingType,
          photoUrl: rec.photoUrl ?? liveMatch?.photoUrl,
          serviceStatus: rec.serviceStatus || 'present',
          statusRemarks: rec.statusRemarks || '',
          statusIncidentDate: rec.statusIncidentDate || '',
          statusGxoRef: rec.statusGxoRef || '',
          statusUpdatedAt: rec.statusUpdatedAt,
          statusUpdatedBy: rec.statusUpdatedBy,
        };
      })
    : [];

  // Compute breakdown stats for selected date
  const totalCount = displayedPersonnelList.length;
  const presentCount = displayedPersonnelList.filter(
    (p) => !p.serviceStatus || p.serviceStatus === 'present'
  ).length;
  const absentCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'absent').length;
  const leaveCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'leave').length;
  const tyDutyCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'ty_duty').length;
  const breakOutCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'break_out').length;
  const awolCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'awol').length;
  const hospitalCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'hospital').length;
  const custodyCount = displayedPersonnelList.filter((p) => p.serviceStatus === 'custody').length;
  const totalAbsentCount = totalCount - presentCount;

  const officersList = displayedPersonnelList.filter((p) => p.type === 'officer');
  const sailorsList = displayedPersonnelList.filter((p) => p.type !== 'officer');
  const officersPresent = officersList.filter(
    (p) => !p.serviceStatus || p.serviceStatus === 'present'
  ).length;
  const officersAbsent = officersList.length - officersPresent;
  const sailorsPresent = sailorsList.filter(
    (p) => !p.serviceStatus || p.serviceStatus === 'present'
  ).length;
  const sailorsAbsent = sailorsList.length - sailorsPresent;

  // Filtered list
  const filteredList = displayedPersonnelList.filter((p) => {
    if (rankTypeFilter === 'officer' && p.type !== 'officer') return false;
    if (rankTypeFilter === 'sailor' && p.type === 'officer') return false;

    const status = p.serviceStatus || 'present';
    if (statusFilter === 'all_absent') {
      if (status === 'present') return false;
    } else if (statusFilter !== 'all' && status !== statusFilter) {
      return false;
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchPNo = p.pNo.toLowerCase().includes(q);
      const matchNameBn = p.nameBn?.toLowerCase().includes(q);
      const matchNameEn = p.nameEn?.toLowerCase().includes(q);
      const matchRank = p.rankBn?.toLowerCase().includes(q) || p.rank?.toLowerCase().includes(q);
      const matchBranch = p.branchBn?.toLowerCase().includes(q);
      return matchPNo || matchNameBn || matchNameEn || matchRank || matchBranch;
    }
    return true;
  });

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'absent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-900 border border-rose-400">
            <UserX className="w-3 h-3 text-rose-700" /> অনুপস্থিত (Absent)
          </span>
        );
      case 'leave':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3" /> ছুটিতে (On Leave)
          </span>
        );
      case 'ty_duty':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Building className="w-3 h-3" /> অস্থায়ী কর্তব্যে (Ty Duty)
          </span>
        );
      case 'break_out':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-300 animate-pulse">
            <AlertTriangle className="w-3 h-3 text-rose-600" /> অবৈধভাবে ঘাঁটি ত্যাগ (Breaking Out)
          </span>
        );
      case 'awol':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-red-100 text-red-900 border border-red-400">
            <UserX className="w-3 h-3 text-red-700" /> পলায়ন (AWOL / Deserter)
          </span>
        );
      case 'hospital':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
            🏥 হাসপাতালে ভর্তি (Sick)
          </span>
        );
      case 'custody':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
            ⚖️ নজরদারিতে (Custody)
          </span>
        );
      case 'present':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> উপস্থিত (Present)
          </span>
        );
    }
  };

  const openSheetWithMode = (mode: StateSheetMode, pType: PersonnelTypeFilter = 'all') => {
    setSheetModalMode(mode);
    setSheetPersonnelType(pType);
    setIsSheetModalOpen(true);
  };

  const leavePercentage = totalCount > 0 ? ((leaveCount / totalCount) * 100).toFixed(1) : '0.0';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-900 text-amber-400 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                দৈনিক নৌ পার্সোনেল স্টেট ও উপস্থিতি বোর্ড (Personnel State & Roll)
              </h3>
              <p className="text-xs text-slate-500">
                বাঃ নৌঃ জাঃ নির্ভীক · অধিনায়ক, নির্বাহী কর্মকর্তা ও রেগুলেটিং অফিস কমান্ড মনিটরিং
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsListExpanded((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer ${
              isListExpanded
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                : 'bg-blue-800 hover:bg-blue-900 text-white'
            }`}
          >
            {isListExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>মিনিমাইজ করুন</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
                <span>ম্যাক্সিমাইজ / তালিকা দেখুন ({totalCount})</span>
              </>
            )}
          </button>

          {canEditSelectedDate && displayedPersonnelList.length > 0 && (
            <button
              onClick={() => onOpenStateModal(undefined, selectedDate)}
              className="px-3.5 py-1.5 bg-rose-900 hover:bg-rose-950 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              title="রেগুলেটিং অফিস: অবৈধ ঘাঁটি ত্যাগ, পলায়ন বা স্টেট চিহ্নিত করুন"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
              <span>স্টেট চিহ্নিত / হালনাগাদ</span>
            </button>
          )}

          <button
            onClick={() => openSheetWithMode('detailed', 'officer')}
            className="px-3 py-1.5 bg-indigo-900 hover:bg-indigo-950 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            title="শুধুমাত্র কর্মকর্তাদের স্টেট শীট প্রিন্ট (A4 Landscape)"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span>কর্মকর্তা স্টেট</span>
          </button>

          <button
            onClick={() => openSheetWithMode('detailed', 'sailor')}
            className="px-3 py-1.5 bg-teal-900 hover:bg-teal-950 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            title="শুধুমাত্র নাবিকদের স্টেট শীট প্রিন্ট (A4 Landscape)"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span>নাবিক স্টেট</span>
          </button>

          <button
            onClick={() => openSheetWithMode('detailed', 'all')}
            className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            title="১ম। বিস্তারিত স্টেট সাধারণ টেবিলে (A4 Landscape) শীট আকারে বের ও প্রিন্ট করুন"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
            <span>বিস্তারিত স্টেট শীট</span>
          </button>

          <button
            onClick={() => openSheetWithMode('shortcut', 'all')}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            title="২য়। শুধুমাত্র সংখ্যাসারণী শর্টকাট স্টেট (১ পৃষ্ঠা · A4 Landscape) বের ও প্রিন্ট করুন"
          >
            <Printer className="w-3.5 h-3.5 text-amber-300" />
            <span>শর্টকাট স্টেট (১ পৃষ্ঠা)</span>
          </button>

          {canManageMlr && onOpenBulkMlr && (
            <button
              onClick={onOpenBulkMlr}
              className="px-3 py-1.5 bg-cyan-800 hover:bg-cyan-900 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              title="জাহাজ/ঘাঁটির বাহিরে বসবাসকারী সকলকে একত্রে বা টিক মার্ক দিয়ে MLR মঞ্জুর/বাতিল জেনফর্ম জারি করুন"
            >
              <CheckSquare className="w-3.5 h-3.5 text-amber-300" />
              <span>MLR মঞ্জুর / বাতিল (জেনফর্ম)</span>
            </button>
          )}

          {canManageMlr && onOpenMlrList && (
            <button
              onClick={onOpenMlrList}
              className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
              title="মাসিক MLR, TJRA ও LRA তালিকা (A4 Landscape) প্রস্তুত ও PDF প্রিন্ট করুন"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
              <span>মাসিক MLR তালিকা (PDF)</span>
            </button>
          )}
        </div>
      </div>

      {/* Daily Archive Date Selector & Officer/Sailor Present-Absent Breakdown */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold text-slate-800 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-900" />
              তারিখ অনুযায়ী সংরক্ষিত স্টেট দেখুন:
            </label>
            <input
              type="date"
              value={selectedDate}
              max={todayIso}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="px-2.5 py-1 border border-slate-300 rounded-lg bg-white font-mono font-bold text-xs text-slate-900"
            />
            {!isTodaySelected && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold text-[11px] cursor-pointer"
              >
                আজ ({formatDateDMY(todayIso)})
              </button>
            )}
            <span
              className={`px-2 py-0.5 rounded-md font-bold text-[11px] border ${
                isTodaySelected
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : selectedDailyRecord
                  ? 'bg-indigo-50 text-indigo-900 border-indigo-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {isTodaySelected
                ? 'আজকের স্টেট'
                : selectedDailyRecord
                ? `${formatDateDMY(selectedDate)}-এর সংরক্ষিত স্টেট`
                : `${formatDateDMY(selectedDate)} তারিখে কোনো স্টেট সংরক্ষিত নেই`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-950 font-bold text-[11px]">
              কর্মকর্তা ({officersList.length}): উপস্থিত {officersPresent} · অনুপস্থিত/বাইরে {officersAbsent}
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-950 font-bold text-[11px]">
              নাবিক ({sailorsList.length}): উপস্থিত {sailorsPresent} · অনুপস্থিত/বাইরে {sailorsAbsent}
            </div>
            {isAdmin && selectedDailyRecord && onDeleteDailyState && (
              <button
                type="button"
                onClick={() => setDeleteDateConfirm(selectedDailyRecord.id)}
                className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                title="অ্যাডমিন: এই দিনের সংরক্ষিত দৈনিক স্টেট মুছুন"
              >
                <Trash2 className="w-3 h-3" />
                এই দিনের স্টেট মুছুন
              </button>
            )}
          </div>
        </div>

        {/* Date-Scoped State Extraction Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-700 mr-1">
              নির্বাচিত তারিখের ({formatDateDMY(selectedDate)}) স্টেট বের করুন:
            </span>
            <button
              type="button"
              onClick={() => openSheetWithMode('detailed', 'officer')}
              className="px-2.5 py-1 bg-indigo-800 hover:bg-indigo-900 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3 h-3 text-amber-300" />
              এই তারিখের কর্মকর্তা স্টেট
            </button>
            <button
              type="button"
              onClick={() => openSheetWithMode('detailed', 'sailor')}
              className="px-2.5 py-1 bg-teal-800 hover:bg-teal-900 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3 h-3 text-amber-300" />
              এই তারিখের নাবিক স্টেট
            </button>
            <button
              type="button"
              onClick={() => openSheetWithMode('detailed', 'separate')}
              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3" />
              এই তারিখের আলাদা ২ পৃষ্ঠা (কর্মকর্তা + নাবিক)
            </button>
            <button
              type="button"
              onClick={() => openSheetWithMode('shortcut', 'all')}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3 h-3 text-amber-300" />
              এই তারিখের শর্টকাট স্টেট
            </button>
          </div>
        </div>

        {/* Saved Historical Dates Pills */}
        {sortedDailyStates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-600 mr-1">
              সংরক্ষিত দৈনিক স্টেট ({sortedDailyStates.length} দিন):
            </span>
            {sortedDailyStates.slice(0, 14).map((ds) => {
              const active = ds.date === selectedDate;
              const editedCount = ds.editHistory?.length || 0;
              return (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => setSelectedDate(ds.date)}
                  className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-slate-900 text-amber-300 border-slate-950 font-bold'
                      : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                  }`}
                >
                  <span className="font-mono">{formatDateDMY(ds.date)}</span>
                  <span className="opacity-80">
                    (অফিসার {ds.summary.officersPresent}/{ds.summary.officersTotal} · নাবিক{' '}
                    {ds.summary.sailorsPresent}/{ds.summary.sailorsTotal})
                  </span>
                  {editedCount > 0 && (
                    <span
                      className="px-1 rounded bg-amber-200 text-amber-950 text-[9px] font-bold"
                      title="অ্যাডমিন কর্তৃক কারণসহ সংশোধিত"
                    >
                      সংশোধিত
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Admin Edit History Log Banner */}
        {selectedDailyRecord?.editHistory && selectedDailyRecord.editHistory.length > 0 && (
          <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] flex flex-wrap items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="font-bold">অ্যাডমিন সংশোধনের বিবরণ:</span>
            <span>
              সর্বশেষ কারণ:{' '}
              <strong>
                {selectedDailyRecord.lastEditReason || selectedDailyRecord.editHistory[0]?.reason}
              </strong>{' '}
              · সংশোধনকারী: {selectedDailyRecord.editHistory[0]?.editedByRank}{' '}
              {selectedDailyRecord.editHistory[0]?.editedByName} (
              {formatDateDMY(selectedDailyRecord.editHistory[0]?.editedAt?.slice(0, 10) || '')})
            </span>
          </div>
        )}
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
        {/* Total Strength */}
        <div
          onClick={() => {
            setStatusFilter('all');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-950 shadow'
              : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-75">মোট সদস্য</div>
          <div className="text-xl font-extrabold font-mono mt-0.5">{totalCount}</div>
          <div className="text-[9.5px] opacity-70">অনুমোদিত রোল</div>
        </div>

        {/* Present On Duty */}
        <div
          onClick={() => {
            setStatusFilter('present');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'present'
              ? 'bg-emerald-900 text-white border-emerald-950 shadow'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">কর্মস্থলে উপস্থিত</div>
          <div className={`text-xl font-extrabold font-mono mt-0.5 ${statusFilter === 'present' ? 'text-white' : 'text-emerald-700'}`}>
            {presentCount}
          </div>
          <div className={`text-[9.5px] font-medium ${statusFilter === 'present' ? 'text-emerald-200' : 'text-emerald-600'}`}>
            {totalCount ? Math.round((presentCount / totalCount) * 100) : 0}% উপস্থিত
          </div>
        </div>

        {/* Absent (Unexcused / Marked Absent by Regulating Office) */}
        <div
          onClick={() => {
            setStatusFilter('absent');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'absent'
              ? 'bg-rose-900 text-white border-rose-950 shadow'
              : 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">অনুপস্থিত (Absent)</div>
          <div className={`text-xl font-extrabold font-mono mt-0.5 ${statusFilter === 'absent' ? 'text-white' : 'text-rose-700'}`}>
            {absentCount}
          </div>
          <div className={`text-[9.5px] font-medium ${statusFilter === 'absent' ? 'text-rose-200' : 'text-rose-600'}`}>
            মোট বাইরে: {totalAbsentCount} জন
          </div>
        </div>

        {/* On Leave */}
        <div
          onClick={() => {
            setStatusFilter('leave');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'leave'
              ? 'bg-blue-900 text-white border-blue-950 shadow'
              : 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">ছুটিতে (PL/Leave)</div>
          <div className={`text-xl font-extrabold font-mono mt-0.5 ${statusFilter === 'leave' ? 'text-white' : 'text-blue-700'}`}>
            {leaveCount}
          </div>
          <div className={`text-[9.5px] font-bold ${statusFilter === 'leave' ? 'text-blue-100' : 'text-blue-700'}`}>
            {leavePercentage}% ছুটিতে
          </div>
        </div>

        {/* Ty Duty */}
        <div
          onClick={() => {
            setStatusFilter('ty_duty');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'ty_duty'
              ? 'bg-amber-900 text-white border-amber-950 shadow'
              : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">অস্থায়ী কর্তব্যে</div>
          <div className="text-xl font-extrabold font-mono mt-0.5 text-amber-700">
            {tyDutyCount}
          </div>
          <div className="text-[9.5px] text-amber-600 font-medium">TAD / Ty Duty</div>
        </div>

        {/* Breaking Out */}
        <div
          onClick={() => {
            setStatusFilter('break_out');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'break_out'
              ? 'bg-rose-900 text-white border-rose-950 shadow'
              : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">অবৈধ ঘাঁটি ত্যাগ</div>
          <div className="text-xl font-extrabold font-mono mt-0.5 text-rose-700">
            {breakOutCount}
          </div>
          <div className="text-[9.5px] text-rose-600 font-medium">অননুমোদিত ত্যাগ</div>
        </div>

        {/* AWOL */}
        <div
          onClick={() => {
            setStatusFilter('awol');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'awol'
              ? 'bg-red-950 text-white border-red-900 shadow'
              : 'bg-red-50 text-red-900 border-red-200 hover:bg-red-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">পলায়ন (AWOL)</div>
          <div className="text-xl font-extrabold font-mono mt-0.5 text-red-800">
            {awolCount}
          </div>
          <div className="text-[9.5px] text-red-600 font-medium">Deserter / AWOL</div>
        </div>

        {/* Hospitalized */}
        <div
          onClick={() => {
            setStatusFilter('hospital');
            setIsListExpanded(true);
          }}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'hospital'
              ? 'bg-orange-900 text-white border-orange-950 shadow'
              : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100/70'
          }`}
        >
          <div className="text-[10px] font-semibold opacity-80">হাসপাতালে ভর্তি</div>
          <div className="text-xl font-extrabold font-mono mt-0.5 text-orange-700">
            {hospitalCount}
          </div>
          <div className="text-[9.5px] text-orange-600 font-medium">সিএমএইচ চিকিৎসাধীন</div>
        </div>
      </div>

      {!isListExpanded ? (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-700 font-medium">
            সদস্য তালিকাটি সংক্ষিপ্ত (Minimize) অবস্থায় রয়েছে — মোট <strong>{totalCount} জন</strong> (উপস্থিত:{' '}
            <strong className="text-emerald-700">{presentCount}</strong> · অনুপস্থিত/বাইরে:{' '}
            <strong className="text-rose-700">{totalAbsentCount}</strong>)
          </div>
          <button
            type="button"
            onClick={() => setIsListExpanded(true)}
            className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
            <span>তালিকা দেখুন (Maximize)</span>
          </button>
        </div>
      ) : (
        <>
          {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পি.নং, নাম, পদবি বা শাখা দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => setRankTypeFilter('all')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                rankTypeFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              সকল ({displayedPersonnelList.length})
            </button>
            <button
              type="button"
              onClick={() => setRankTypeFilter('officer')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                rankTypeFilter === 'officer'
                  ? 'bg-indigo-800 text-white'
                  : 'text-indigo-900 hover:bg-indigo-100'
              }`}
            >
              কর্মকর্তা ({officersList.length})
            </button>
            <button
              type="button"
              onClick={() => setRankTypeFilter('sailor')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                rankTypeFilter === 'sailor'
                  ? 'bg-teal-800 text-white'
                  : 'text-teal-900 hover:bg-teal-100'
              }`}
            >
              নাবিক ({sailorsList.length})
            </button>
          </div>
        </div>

        {/* Category Pill Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-[11px] pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-blue-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            সকল ({totalCount})
          </button>
          <button
            onClick={() => setStatusFilter('present')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'present'
                ? 'bg-emerald-800 text-white'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            উপস্থিত ({presentCount})
          </button>
          <button
            onClick={() => setStatusFilter('absent')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'absent'
                ? 'bg-rose-800 text-white'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            অনুপস্থিত ({absentCount})
          </button>
          <button
            onClick={() => setStatusFilter('all_absent')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'all_absent'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            সকল অনুপস্থিত/বাইরে ({totalAbsentCount})
          </button>
          <button
            onClick={() => setStatusFilter('leave')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'leave'
                ? 'bg-blue-800 text-white'
                : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
            }`}
          >
            ছুটিতে ({leaveCount})
          </button>
          <button
            onClick={() => setStatusFilter('ty_duty')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'ty_duty'
                ? 'bg-amber-800 text-white'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            টিএডি ({tyDutyCount})
          </button>
          <button
            onClick={() => setStatusFilter('break_out')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'break_out'
                ? 'bg-rose-800 text-white'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            অবৈধ ঘাঁটি ত্যাগ ({breakOutCount})
          </button>
          <button
            onClick={() => setStatusFilter('awol')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'awol'
                ? 'bg-red-800 text-white'
                : 'bg-red-50 text-red-800 hover:bg-red-100'
            }`}
          >
            পলায়ন ({awolCount})
          </button>
          <button
            onClick={() => setStatusFilter('hospital')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'hospital'
                ? 'bg-orange-800 text-white'
                : 'bg-orange-50 text-orange-800 hover:bg-orange-100'
            }`}
          >
            হাসপাতাল ({hospitalCount})
          </button>
          <button
            onClick={() => setStatusFilter('custody')}
            className={`px-2.5 py-1 rounded-md font-semibold shrink-0 cursor-pointer ${
              statusFilter === 'custody'
                ? 'bg-purple-800 text-white'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
            }`}
          >
            কাস্টডি ({custodyCount})
          </button>

          <button
            onClick={() =>
              openSheetWithMode(
                'detailed',
                rankTypeFilter === 'officer'
                  ? 'officer'
                  : rankTypeFilter === 'sailor'
                  ? 'sailor'
                  : 'all'
              )
            }
            className="px-2.5 py-1 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-md font-bold shrink-0 cursor-pointer flex items-center gap-1 shadow-xs ml-auto"
            title="বর্তমান নির্বাচিত স্টেট সাধারণ টেবিলে (গ্রাফিক্স ছাড়া A4 Landscape) শীট আকারে বের করুন"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-950" />
            <span>এই স্টেট শীট</span>
          </button>
        </div>
      </div>

      {/* Personnel Muster Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px] uppercase tracking-wider">
            <tr>
              <th className="p-3">পি.নং / ও.নং</th>
              <th className="p-3">নৌ সদস্যের নাম</th>
              <th className="p-3">পদবি</th>
              <th className="p-3">শাখা ও নিযুক্তি</th>
              <th className="p-3">বর্তমান স্টেট</th>
              <th className="p-3">বিবরণ / কারণ / জিএক্সও</th>
              <th className="p-3 text-right">কার্যক্রম</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  {!isTodaySelected && !selectedDailyRecord
                    ? `${formatDateDMY(selectedDate)} তারিখের জন্য কোনো সংরক্ষিত দৈনিক স্টেট রেকর্ড পাওয়া যায়নি।`
                    : 'কোন সদস্যের স্টেট তথ্য পাওয়া যায়নি।'}
                </td>
              </tr>
            ) : (
              filteredList.map((person) => {
                const isSailor = person.type === 'sailor';
                return (
                  <tr key={person.pNo} className="hover:bg-slate-50/80 transition-colors">
                    {/* P.No / O.No */}
                    <td className="p-3 font-mono font-bold text-blue-950 whitespace-nowrap">
                      {isSailor ? `নৌ/ ${person.pNo}` : `P.No ${person.pNo}`}
                    </td>

                    {/* Name & Photo */}
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-amber-400">
                          {person.photoUrl ? (
                            <img src={person.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            person.rank.slice(0, 2)
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{person.nameBn}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{person.nameEn}</div>
                        </div>
                      </div>
                    </td>

                    {/* Rank */}
                    <td className="p-3 font-semibold text-slate-800 whitespace-nowrap">
                      {person.rankBn}
                    </td>

                    {/* Branch & Appt */}
                    <td className="p-3 text-slate-600">
                      <div>{person.branchBn}</div>
                      <div className="text-[10.5px] text-slate-500">{person.appointmentBn}</div>
                      {(() => {
                        const mlr = evaluateMlrEligibility(person);
                        return (
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 text-[9.5px] font-medium text-slate-700">
                              {mlr.residenceType === 'outside' ? 'বাহিরে' : 'ভিতরে'} · {mlr.dutyPostingType === 'ship' ? 'জাহাজ' : 'ঘাঁটি'}
                            </span>
                            {mlr.eligible && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 text-[9.5px] font-bold text-emerald-800">
                                MLR
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    {/* Current State Badge */}
                    <td className="p-3 whitespace-nowrap">
                      {getStatusBadge(person.serviceStatus)}
                    </td>

                    {/* Remarks / Incident details */}
                    <td className="p-3 text-slate-700 max-w-xs">
                      {person.statusRemarks ||
                      person.statusIncidentDate ||
                      person.statusGxoRef ||
                      (person.serviceStatus && person.serviceStatus !== 'present') ? (
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-900 line-clamp-2">
                            {person.statusRemarks ||
                              (person.serviceStatus && person.serviceStatus !== 'present'
                                ? 'রেগুলেটিং অফিস কর্তৃক স্টেট চিহ্নিত'
                                : 'উপস্থিত')}
                          </div>
                          {(person.statusIncidentDate || person.statusGxoRef) && (
                            <div className="text-[10px] text-slate-500 font-mono">
                              {person.statusIncidentDate
                                ? `তারিখ: ${formatDateDMY(person.statusIncidentDate)}`
                                : ''}
                              {person.statusIncidentDate && person.statusGxoRef ? ' · ' : ''}
                              {person.statusGxoRef ? `আদেশ/জিএক্সও: ${person.statusGxoRef}` : ''}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-600 font-medium text-[11px]">উপস্থিত</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canEditSelectedDate && (
                          <button
                            onClick={() => onOpenStateModal(person, selectedDate)}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded font-semibold text-xs transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit className="w-3 h-3 text-blue-700" />
                            <span>{isAdmin && !isTodaySelected ? 'অ্যাডমিন সংশোধন' : 'স্টেট পরিবর্তন'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary Note */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div>
          <span>সর্বমোট সদস্য: <strong>{totalCount} জন</strong> · </span>
          <span className="text-emerald-700 font-bold">উপস্থিত: {presentCount} জন ({totalCount ? Math.round((presentCount / totalCount) * 100) : 0}%) · </span>
          <span className="text-blue-700 font-bold">ছুটিতে: {leaveCount} জন ({leavePercentage}%) · </span>
          <span className="text-rose-700 font-bold">অনুপস্থিত/বাইরে: {totalAbsentCount} জন</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500">
            রিপোর্ট তৈরি: রেগুলেটিং অফিস, বাঃ নৌঃ জাঃ নির্ভীক
          </span>
          <button
            type="button"
            onClick={() => setIsListExpanded(false)}
            className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Minimize2 className="w-3 h-3" />
            <span>মিনিমাইজ</span>
          </button>
        </div>
      </div>
        </>
      )}

      {/* Graphic-Free Official State Sheet Modal */}
      {isSheetModalOpen && (
        <PersonnelStateSheetModal
          personnelList={displayedPersonnelList}
          livePersonnelList={personnelList}
          dailyStates={dailyStates}
          initialStateFilter={statusFilter}
          initialMode={sheetModalMode}
          initialPersonnelType={sheetPersonnelType}
          reportDate={selectedDate}
          onClose={() => setIsSheetModalOpen(false)}
        />
      )}

      {/* Admin Delete Saved Daily State Confirmation */}
      {deleteDateConfirm && onDeleteDailyState && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900">
                  দৈনিক স্টেট রেকর্ড মুছে ফেলবেন?
                </h4>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  আপনি কি নিশ্চিত যে <strong>{formatDateDMY(deleteDateConfirm)}</strong> তারিখের সংরক্ষিত দৈনিক উপস্থিতি স্টেট ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteDateConfirm(null)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteDailyState(deleteDateConfirm);
                  setDeleteDateConfirm(null);
                }}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-lg shadow cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
