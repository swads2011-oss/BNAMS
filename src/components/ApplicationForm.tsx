import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Application,
  ApplicationCategory,
  UserRoleProfile,
  AttachedDocument,
  ChildRecord,
  OfficialGenformDocument,
} from '../types/navy';
import { getSavedNavyUnits, saveNewNavyUnit } from '../utils/navyUnits';
import { DocumentAttachmentInput } from './DocumentAttachmentInput';
import { calculatePersonnelPLBalance } from '../utils/leaveBalanceHelper';
import { matchesGenformApplicant } from '../utils/genformGenerator';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDMY } from '../utils/dateHelper';
import { TaDaFormDocumentView } from './TaDaFormDocumentView';
import {
  GRADE_DEFINITIONS,
  JSI_PAY_DIRECTIVE_LABEL_BN,
  JSI_01_2026_RANK_PRESETS,
  inferJsiBasicPayFromUser,
  getGradeInfo,
  getDailyAllowanceRate,
  computeDurationHours,
  calculateRule137DaDays,
  calculateRule137EffectiveDaRate,
  getTravellingAllowanceRatePerKm,
  getCategory2To4SlabRates,
  getPersonalEffectAllowance,
  inferTravelModeFromLabel,
  formatPersonalEffectFormulaBn,
  TRAVEL_MODE_PRESET_LABELS,
  inferDefaultGradeFromUser,
  numberToBengaliWords,
  toBengaliDigits,
  formatTakaBn,
} from '../utils/taDaPolicyHelper';
import { TaDaJourneyLeg, TaDaClaimDetails } from '../types/navy';
import {
  FileText,
  Receipt,
  Trash2,
  Eye,
  Ship,
  Calendar,
  Heart,
  GraduationCap,
  Award,
  Send,
  AlertCircle,
  Paperclip,
  CheckCircle,
  Plus,
  Users,
  FolderPlus,
  AlertTriangle,
  Info,
  Shield,
  RotateCcw,
  Shirt,
} from 'lucide-react';

interface ApplicationFormProps {
  currentUser: UserRoleProfile;
  applications?: Application[];
  genforms?: OfficialGenformDocument[];
  onSubmit: (app: Application) => void;
  onCancel: () => void;
  onUpdateCurrentUser?: (user: UserRoleProfile) => void;
  initialCategory?: ApplicationCategory;
  taDaOnlyMode?: boolean;
}

export const ApplicationForm: React.FC<ApplicationFormProps> = ({
  currentUser,
  applications = [],
  genforms = [],
  onSubmit,
  onCancel,
  onUpdateCurrentUser,
  initialCategory,
  taDaOnlyMode = false,
}) => {
  const { language, t } = useLanguage();
  const [units, setUnits] = useState<string[]>(() => getSavedNavyUnits());
  const [newUnitInput, setNewUnitInput] = useState('');
  const [showAddUnit, setShowAddUnit] = useState(false);

  const effectiveInitialCategory: ApplicationCategory = taDaOnlyMode
    ? 'ta_da'
    : initialCategory || 'transfer';

  const [category, setCategory] = useState<ApplicationCategory>(effectiveInitialCategory);
  const [urgency, setUrgency] = useState<'routine' | 'priority' | 'immediate'>('routine');
  const [targetFinalAuthority, setTargetFinalAuthority] = useState<
    'executive_officer' | 'commanding_officer' | 'supply_officer'
  >(
    effectiveInitialCategory === 'clothing'
      ? 'supply_officer'
      : effectiveInitialCategory === 'leave' || effectiveInitialCategory === 'marriage'
      ? 'executive_officer'
      : 'commanding_officer'
  );

  useEffect(() => {
    const nextCat: ApplicationCategory = taDaOnlyMode
      ? 'ta_da'
      : initialCategory || category;
    setCategory(nextCat);
    if (nextCat === 'clothing') {
      setTargetFinalAuthority('supply_officer');
    } else if (nextCat === 'leave' || nextCat === 'marriage') {
      setTargetFinalAuthority('executive_officer');
    } else if (nextCat === 'transfer' || nextCat === 'retirement' || nextCat === 'ta_da') {
      setTargetFinalAuthority('commanding_officer');
    }
  }, [taDaOnlyMode, initialCategory]);

  const handleCategorySelect = (cat: ApplicationCategory) => {
    setCategory(cat);
    if (cat === 'clothing') {
      setTargetFinalAuthority('supply_officer');
    } else if (cat === 'leave' || cat === 'marriage') {
      setTargetFinalAuthority('executive_officer');
    } else if (cat === 'transfer' || cat === 'retirement' || cat === 'ta_da') {
      setTargetFinalAuthority('commanding_officer');
    }
  };

  // Common fields
  const [justification, setJustification] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<string[]>([
    'Divisional_Clearance_Doc.pdf',
  ]);
  const [attachedFilesData, setAttachedFilesData] = useState<AttachedDocument[]>([]);

  // Transfer fields
  const [targetUnit, setTargetUnit] = useState(units[0] || 'বাঃ নৌঃ জাঃ হাজী মহসীন (BNS HAJI MOHSIN)');
  const [transferType, setTransferType] = useState<'permanent' | 'tad'>('permanent');
  const [tadDuration, setTadDuration] = useState(30);
  const [transferReason, setTransferReason] = useState('চাকুরিকালীন মেয়াদ পূর্ণ ও পদায়ন আদেশ');
  const [familyAccompanying, setFamilyAccompanying] = useState('স্ত্রী-০১, ১২ বছরের ঊর্ধ্ব সন্তান-০২');
  const [advanceTa, setAdvanceTa] = useState(true);
  const [accommodationStatus, setAccommodationStatus] = useState(
    'ঢাকায় অবস্থিত সরকারি পারিবারিক বাসস্থান পরবর্তীতে সমর্পণ করা হইবে'
  );
  const [nhqRef, setNhqRef] = useState('23.02.2626.101.11.003.26.1653');

  // Leave date helpers (inclusive: e.g. 1 day leave starts and ends on same date; 15 days starts day 1 ends day 15)
  const computeLeaveEndDate = (startIso: string, days: number): string => {
    if (!startIso || !/^\d{4}-\d{2}-\d{2}$/.test(startIso)) return startIso;
    const [y, m, d] = startIso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (Number.isNaN(dt.getTime())) return startIso;
    const span = Math.max(0, Math.round(Number(days) || 1) - 1);
    dt.setUTCDate(dt.getUTCDate() + span);
    return dt.toISOString().split('T')[0];
  };

  const computeInclusiveLeaveDays = (startIso: string, endIso: string): number => {
    if (
      !startIso ||
      !endIso ||
      !/^\d{4}-\d{2}-\d{2}$/.test(startIso) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endIso)
    ) {
      return 1;
    }
    const [sy, sm, sd] = startIso.split('-').map(Number);
    const [ey, em, ed] = endIso.split('-').map(Number);
    const sUtc = Date.UTC(sy, sm - 1, sd);
    const eUtc = Date.UTC(ey, em - 1, ed);
    if (eUtc < sUtc) return 1;
    return Math.round((eUtc - sUtc) / 86400000) + 1;
  };

  const initialTodayIso = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  })();

  // Leave fields - "সুবিধাজনক ছুটি (Privilege Leave - PL)"
  const [leaveType, setLeaveType] = useState('সুবিধাজনক ছুটি (Privilege Leave - PL)');
  const [leaveDays, setLeaveDays] = useState(15);
  const [leaveStartDate, setLeaveStartDate] = useState(initialTodayIso);
  const [leaveEndDate, setLeaveEndDate] = useState(() => computeLeaveEndDate(initialTodayIso, 15));
  const [leaveAddress, setLeaveAddress] = useState('বাসা নং ১২, রোড নং ৫, ধানমন্ডি, ঢাকা');
  const [stationLeaving, setStationLeaving] = useState(true);
  const [relievingOfficer, setRelievingOfficer] = useState('লেফটেন্যান্ট এম এ আলিম, (ই), বিএন');

  // Marriage fields
  const [spouseNameBn, setSpouseNameBn] = useState('');
  const [spouseNameEn, setSpouseNameEn] = useState('');
  const [spouseFatherName, setSpouseFatherName] = useState('');
  const [spouseNid, setSpouseNid] = useState('');
  const [marriageDate, setMarriageDate] = useState('2026-05-20');

  // Education & Child Inclusion fields
  const [childName, setChildName] = useState('');
  const [childNameEn, setChildNameEn] = useState('');
  const [childDob, setChildDob] = useState('2017-06-15');
  const [childGender, setChildGender] = useState<'ছেলে (Son)' | 'মেয়ে (Daughter)'>('ছেলে (Son)');
  const [syncChildToProfile, setSyncChildToProfile] = useState(true);
  const [schoolName, setSchoolName] = useState('বিএন স্কুল অ্যান্ড কলেজ');
  const [classGrade, setClassGrade] = useState('Class-IV');
  const [claimAmount, setClaimAmount] = useState(2000);

  // Retirement fields
  const [serviceYears, setServiceYears] = useState(28);
  const [lprStartDate, setLprStartDate] = useState('2026-07-01');
  const [finalRetireDate, setFinalRetireDate] = useState('2027-07-01');

  // Other Applications fields (অন্যান্য আবেদন)
  const [otherSubject, setOtherSubject] = useState('');
  const [otherType, setOtherType] = useState('আবাসন ও কোয়ার্টার');

  // Govt. Clothing Item Exchange fields (নাবিকদের সরকারি ক্লোথিং আইটেম পরিবর্তন -> সরবরাহ কর্মকর্তা)
  const [clothingItems, setClothingItems] = useState<
    Array<{
      id: string;
      itemNameBn: string;
      currentSize: string;
      requestedSize: string;
      quantity: number;
      reasonBn?: string;
    }>
  >([
    {
      id: 'cl_1',
      itemNameBn: 'সাদা ইউনিফর্ম নং-৬ (জাম্পার ও ট্রাউজার)',
      currentSize: 'M / ৩৮',
      requestedSize: 'L / ৪০',
      quantity: 1,
      reasonBn: 'আকার / সাইজ পরিবর্তন',
    },
  ]);
  const [clothingRemarks, setClothingRemarks] = useState('');

  // TA/DA Form Fields (ভ্রমণ ভাতা ও দৈনিক ভাতা - বা সে ফ গ - ১৭১৫)
  const inferredJsiTaDa = inferJsiBasicPayFromUser(
    currentUser.type === 'officer' ? 'officer' : 'sailor',
    currentUser.rankBn || currentUser.rank,
    currentUser.payGradeNum
  );
  const defaultGradeNum =
    currentUser.payGradeNum || inferredJsiTaDa.gradeNum || inferDefaultGradeFromUser(currentUser.type || 'sailor', currentUser.rank);
  const [taDaDutyType, setTaDaDutyType] = useState<'অস্থায়ী' | 'স্থায়ী'>('অস্থায়ী');
  const [taDaFormation, setTaDaFormation] = useState('ঘাটি');
  const [taDaPrpRule, setTaDaPrpRule] = useState('১২৫ (বি)');
  const [taDaBudgetCode, setTaDaBudgetCode] = useState('৩২৪৪১০১');
  const [taDaBudgetCategoryLabel, setTaDaBudgetCategoryLabel] = useState<string>(
    currentUser.type === 'officer' ? 'অফিসার' : 'নাবিক'
  );
  const [taDaGradeNum, setTaDaGradeNum] = useState<number>(defaultGradeNum);
  const [taDaBasicPay, setTaDaBasicPay] = useState<string>(
    currentUser.basicPay ? String(currentUser.basicPay) : String(inferredJsiTaDa.basicPay || getGradeInfo(defaultGradeNum).defaultBasicPay)
  );
  const [taDaBankName, setTaDaBankName] = useState(
    currentUser.bankName || 'ট্রাষ্ট ব্যাংক লিঃ, কাফরুল শাখা, ঢাকা'
  );
  const [taDaBankAccountNo, setTaDaBankAccountNo] = useState(currentUser.bankAccountNo || '');
  const [taDaAuthorityLetters, setTaDaAuthorityLetters] = useState<string[]>([
    'নৌ সদর দপ্তর পত্র নং ২৩.০২.২৬২৬.১০১.১৮.০১৯.২৬.০১ তারিখ ৩০ এপ্রিল ২০২৬।',
    'বানৌজা নির্ভীক সাধারণ তথ্য নং নৌ/৫৪১ তারিখ ০৭ মে ২০২৬।',
  ]);

  type JourneyDraftItem = {
    id: string;
    fromPlace: string;
    fromTime: string;
    fromDate: string;
    toPlace: string;
    toTime: string;
    toDate: string;
    mode: 'air' | 'road' | 'rail' | 'launch';
    modeLabel?: string;
    distanceKm: number;
    distanceSlab: 'first_200' | 'beyond_200' | 'split';
    first200Km: number;
    remainingKm: number;
    haltHours: number;
    stayDays: number;
    isManualStayOverride?: boolean;
    isExpensiveCity: boolean;
    freeMessing: boolean;
    freeAccommodation: boolean;
    freeConveyance: boolean;
    formEDeduction: number;
  };

  // রুল-১৩৭: কর্মস্থল ত্যাগ করে যেস্থানে যাবে সেখানে উপস্থিত হওয়ার সময় হতে দৈনিক ভাতার সময় গণনা শুরু
  // এবং ঐ স্থান ত্যাগ করার সাথে সাথে সময় গণনা বন্ধ হয় (ধাপ i উপস্থিতি -> ধাপ i+1 ত্যাগ)।
  const recalculateJourneyStayDurations = (legs: JourneyDraftItem[]): JourneyDraftItem[] => {
    return legs.map((leg, idx) => {
      if (leg.isManualStayOverride) return leg;
      const nextLeg = legs[idx + 1];
      if (nextLeg) {
        const autoHours = computeDurationHours(
          leg.toDate,
          leg.toTime,
          nextLeg.fromDate,
          nextLeg.fromTime
        );
        const r137 = calculateRule137DaDays(autoHours);
        return {
          ...leg,
          haltHours: autoHours,
          stayDays: r137.totalDaDays,
        };
      }
      // শেষ ধাপ: যদি একাধিক ধাপ থাকে তবে প্রত্যাবর্তন (DA প্রযোজ্য নয় -> ০); একক ধাপে যাত্রা সময় গণনা
      if (legs.length === 1) {
        const autoHours = computeDurationHours(leg.fromDate, leg.fromTime, leg.toDate, leg.toTime);
        const r137 = calculateRule137DaDays(autoHours);
        return {
          ...leg,
          haltHours: autoHours,
          stayDays: r137.totalDaDays,
        };
      }
      return {
        ...leg,
        haltHours: 0,
        stayDays: 0,
      };
    });
  };

  const [taDaJourneys, setTaDaJourneys] = useState<JourneyDraftItem[]>(() => {
    const todayDateObj = new Date();
    const todayIso = todayDateObj.toISOString().split('T')[0];
    const nextDayIso = new Date(todayDateObj.getTime() + 86400000).toISOString().split('T')[0];
    const defaultLegs: JourneyDraftItem[] = [
      {
        id: 'leg_1',
        fromPlace: 'ঢাকা',
        fromTime: '০৯৫০',
        fromDate: todayIso,
        toPlace: 'চট্টগ্রাম',
        toTime: '১৪০০',
        toDate: todayIso,
        mode: defaultGradeNum <= 5 ? 'air' : 'road',
        distanceKm: 265,
        distanceSlab: defaultGradeNum <= 5 ? 'first_200' : 'split',
        first200Km: 200,
        remainingKm: 65,
        haltHours: 28,
        stayDays: 1,
        isManualStayOverride: false,
        isExpensiveCity: true,
        freeMessing: false,
        freeAccommodation: false,
        freeConveyance: false,
        formEDeduction: 0,
      },
      {
        id: 'leg_2',
        fromPlace: 'চট্টগ্রাম',
        fromTime: '১৮০০',
        fromDate: nextDayIso,
        toPlace: 'ঢাকা',
        toTime: '২২৩০',
        toDate: nextDayIso,
        mode: defaultGradeNum <= 5 ? 'air' : 'road',
        distanceKm: 265,
        distanceSlab: defaultGradeNum <= 5 ? 'first_200' : 'split',
        first200Km: 200,
        remainingKm: 65,
        haltHours: 0,
        stayDays: 0,
        isManualStayOverride: false,
        isExpensiveCity: false,
        freeMessing: false,
        freeAccommodation: false,
        freeConveyance: false,
        formEDeduction: 0,
      },
    ];
    return recalculateJourneyStayDurations(defaultLegs);
  });
  const [taDaIsWithFamily, setTaDaIsWithFamily] = useState(true);
  const [taDaPersonalEffectDistOverride, setTaDaPersonalEffectDistOverride] = useState<string>('');
  const [taDaFamilyCount, setTaDaFamilyCount] = useState(1);
  const [taDaTravelersCount, setTaDaTravelersCount] = useState(1);
  const [taDaSpouseText, setTaDaSpouseText] = useState(currentUser.spouseName || '');
  const [taDaSpouseEnText, setTaDaSpouseEnText] = useState(currentUser.spouseNameEn || '');
  const [taDaAdvanceAmount, setTaDaAdvanceAmount] = useState(0);
  const [taDaAdvanceTakenFrom, setTaDaAdvanceTakenFrom] = useState('');
  const [taDaAdvanceVoucherNo, setTaDaAdvanceVoucherNo] = useState('');
  const [taDaAdvanceVoucherDate, setTaDaAdvanceVoucherDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // শুধুমাত্র আবেদনকারীর নিজ নামে ইস্যুকৃত জেনফর্ম (বাঃ নৌঃ ২৩৮) ফিল্টার (যৌথ জেনফর্ম সহ)
  const applicantGenforms = useMemo(() => {
    return genforms.filter((gf) =>
      matchesGenformApplicant(gf, currentUser.pNo, currentUser.nameBn, currentUser.nameEn)
    );
  }, [genforms, currentUser.pNo, currentUser.nameBn, currentUser.nameEn]);
  const [taDaDeclarationMode, setTaDaDeclarationMode] = useState<'air' | 'road'>(
    defaultGradeNum <= 5 ? 'air' : 'road'
  );
  const [taDaFreeFacility, setTaDaFreeFacility] = useState(false);
  const [taDaFiscalYear, setTaDaFiscalYear] = useState('২০২৫-২০২৬');
  const [showTaDaPreview, setShowTaDaPreview] = useState(false);
  const [activeJourneyConfigIdx, setActiveJourneyConfigIdx] = useState<number>(0);

  // =========================================================================
  // 30-Second LocalStorage Auto-Save & Draft Recovery
  // =========================================================================
  const draftStorageKey = `bn_app_form_draft_${currentUser.pNo}_${taDaOnlyMode ? 'tada' : 'general'}`;
  const [pendingDraft, setPendingDraft] = useState<{ savedAt: string; data: Record<string, any> } | null>(null);

  const formDraftSnapshot = useMemo(
    () => ({
      category,
      urgency,
      targetFinalAuthority,
      justification,
      attachedFiles,
      targetUnit,
      transferType,
      tadDuration,
      transferReason,
      familyAccompanying,
      advanceTa,
      accommodationStatus,
      nhqRef,
      leaveType,
      leaveDays,
      leaveStartDate,
      leaveEndDate,
      leaveAddress,
      stationLeaving,
      relievingOfficer,
      spouseNameBn,
      spouseNameEn,
      spouseFatherName,
      spouseNid,
      marriageDate,
      childName,
      childNameEn,
      childDob,
      childGender,
      syncChildToProfile,
      schoolName,
      classGrade,
      claimAmount,
      serviceYears,
      lprStartDate,
      finalRetireDate,
      otherSubject,
      otherType,
      taDaDutyType,
      taDaFormation,
      taDaPrpRule,
      taDaBudgetCode,
      taDaBudgetCategoryLabel,
      taDaGradeNum,
      taDaBasicPay,
      taDaBankName,
      taDaBankAccountNo,
      taDaAuthorityLetters,
      taDaJourneys,
      taDaIsWithFamily,
      taDaPersonalEffectDistOverride,
      taDaFamilyCount,
      taDaTravelersCount,
      taDaSpouseText,
      taDaSpouseEnText,
      taDaAdvanceAmount,
      taDaAdvanceTakenFrom,
      taDaAdvanceVoucherNo,
      taDaAdvanceVoucherDate,
      taDaDeclarationMode,
      taDaFreeFacility,
      taDaFiscalYear,
    }),
    [
      category,
      urgency,
      targetFinalAuthority,
      justification,
      attachedFiles,
      targetUnit,
      transferType,
      tadDuration,
      transferReason,
      familyAccompanying,
      advanceTa,
      accommodationStatus,
      nhqRef,
      leaveType,
      leaveDays,
      leaveStartDate,
      leaveEndDate,
      leaveAddress,
      stationLeaving,
      relievingOfficer,
      spouseNameBn,
      spouseNameEn,
      spouseFatherName,
      spouseNid,
      marriageDate,
      childName,
      childNameEn,
      childDob,
      childGender,
      syncChildToProfile,
      schoolName,
      classGrade,
      claimAmount,
      serviceYears,
      lprStartDate,
      finalRetireDate,
      otherSubject,
      otherType,
      taDaDutyType,
      taDaFormation,
      taDaPrpRule,
      taDaBudgetCode,
      taDaBudgetCategoryLabel,
      taDaGradeNum,
      taDaBasicPay,
      taDaBankName,
      taDaBankAccountNo,
      taDaAuthorityLetters,
      taDaJourneys,
      taDaIsWithFamily,
      taDaPersonalEffectDistOverride,
      taDaFamilyCount,
      taDaTravelersCount,
      taDaSpouseText,
      taDaSpouseEnText,
      taDaAdvanceAmount,
      taDaAdvanceTakenFrom,
      taDaAdvanceVoucherNo,
      taDaAdvanceVoucherDate,
      taDaDeclarationMode,
      taDaFreeFacility,
      taDaFiscalYear,
    ]
  );

  const latestSnapshotRef = useRef(formDraftSnapshot);
  latestSnapshotRef.current = formDraftSnapshot;

  const initialSerializedRef = useRef<string>('');
  useEffect(() => {
    initialSerializedRef.current = JSON.stringify(latestSnapshotRef.current);
  }, [draftStorageKey]);

  // Load any previously auto-saved draft on mount / user switch
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (!raw) {
        setPendingDraft(null);
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed && parsed.data && typeof parsed.data === 'object') {
        setPendingDraft({
          savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
          data: parsed.data,
        });
      }
    } catch {
      // Ignore corrupt localStorage data
    }
  }, [draftStorageKey]);

  // Automatically save form draft to localStorage (debounced 2s + flush on unload/unmount)
  useEffect(() => {
    const saveDraftIfDirty = () => {
      try {
        const serialized = JSON.stringify(latestSnapshotRef.current);
        if (serialized === initialSerializedRef.current) return;
        localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            savedAt: new Date().toISOString(),
            data: latestSnapshotRef.current,
          })
        );
      } catch {
        // Ignore storage quota or security errors
      }
    };

    const intervalId = window.setInterval(saveDraftIfDirty, 2000);
    window.addEventListener('beforeunload', saveDraftIfDirty);
    return () => {
      saveDraftIfDirty();
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', saveDraftIfDirty);
    };
  }, [draftStorageKey]);

  const handleRestoreDraft = () => {
    if (!pendingDraft?.data) return;
    const d = pendingDraft.data;
    if (!taDaOnlyMode && d.category) setCategory(d.category);
    if (d.urgency) setUrgency(d.urgency);
    if (d.targetFinalAuthority) setTargetFinalAuthority(d.targetFinalAuthority);
    if (typeof d.justification === 'string') setJustification(d.justification);
    if (Array.isArray(d.attachedFiles)) setAttachedFiles(d.attachedFiles);
    if (typeof d.targetUnit === 'string') setTargetUnit(d.targetUnit);
    if (d.transferType) setTransferType(d.transferType);
    if (typeof d.tadDuration === 'number') setTadDuration(d.tadDuration);
    if (typeof d.transferReason === 'string') setTransferReason(d.transferReason);
    if (typeof d.familyAccompanying === 'string') setFamilyAccompanying(d.familyAccompanying);
    if (typeof d.advanceTa === 'boolean') setAdvanceTa(d.advanceTa);
    if (typeof d.accommodationStatus === 'string') setAccommodationStatus(d.accommodationStatus);
    if (typeof d.nhqRef === 'string') setNhqRef(d.nhqRef);
    if (typeof d.leaveType === 'string') setLeaveType(d.leaveType);
    if (typeof d.leaveDays === 'number') setLeaveDays(d.leaveDays);
    if (typeof d.leaveStartDate === 'string') setLeaveStartDate(d.leaveStartDate);
    if (typeof d.leaveEndDate === 'string') setLeaveEndDate(d.leaveEndDate);
    if (typeof d.leaveAddress === 'string') setLeaveAddress(d.leaveAddress);
    if (typeof d.stationLeaving === 'boolean') setStationLeaving(d.stationLeaving);
    if (typeof d.relievingOfficer === 'string') setRelievingOfficer(d.relievingOfficer);
    if (typeof d.spouseNameBn === 'string') setSpouseNameBn(d.spouseNameBn);
    if (typeof d.spouseNameEn === 'string') setSpouseNameEn(d.spouseNameEn);
    if (typeof d.spouseFatherName === 'string') setSpouseFatherName(d.spouseFatherName);
    if (typeof d.spouseNid === 'string') setSpouseNid(d.spouseNid);
    if (typeof d.marriageDate === 'string') setMarriageDate(d.marriageDate);
    if (typeof d.childName === 'string') setChildName(d.childName);
    if (typeof d.childNameEn === 'string') setChildNameEn(d.childNameEn);
    if (typeof d.childDob === 'string') setChildDob(d.childDob);
    if (d.childGender) setChildGender(d.childGender);
    if (typeof d.syncChildToProfile === 'boolean') setSyncChildToProfile(d.syncChildToProfile);
    if (typeof d.schoolName === 'string') setSchoolName(d.schoolName);
    if (typeof d.classGrade === 'string') setClassGrade(d.classGrade);
    if (typeof d.claimAmount === 'number') setClaimAmount(d.claimAmount);
    if (typeof d.serviceYears === 'number') setServiceYears(d.serviceYears);
    if (typeof d.lprStartDate === 'string') setLprStartDate(d.lprStartDate);
    if (typeof d.finalRetireDate === 'string') setFinalRetireDate(d.finalRetireDate);
    if (typeof d.otherSubject === 'string') setOtherSubject(d.otherSubject);
    if (typeof d.otherType === 'string') setOtherType(d.otherType);
    if (d.taDaDutyType) setTaDaDutyType(d.taDaDutyType);
    if (typeof d.taDaFormation === 'string') setTaDaFormation(d.taDaFormation);
    if (typeof d.taDaPrpRule === 'string') setTaDaPrpRule(d.taDaPrpRule);
    if (typeof d.taDaBudgetCode === 'string') setTaDaBudgetCode(d.taDaBudgetCode);
    if (typeof d.taDaBudgetCategoryLabel === 'string') setTaDaBudgetCategoryLabel(d.taDaBudgetCategoryLabel);
    if (typeof d.taDaGradeNum === 'number') setTaDaGradeNum(d.taDaGradeNum);
    if (typeof d.taDaBasicPay === 'string') setTaDaBasicPay(d.taDaBasicPay);
    if (typeof d.taDaBankName === 'string') setTaDaBankName(d.taDaBankName);
    if (typeof d.taDaBankAccountNo === 'string') setTaDaBankAccountNo(d.taDaBankAccountNo);
    if (Array.isArray(d.taDaAuthorityLetters)) setTaDaAuthorityLetters(d.taDaAuthorityLetters);
    if (Array.isArray(d.taDaJourneys)) setTaDaJourneys(d.taDaJourneys);
    if (typeof d.taDaIsWithFamily === 'boolean') setTaDaIsWithFamily(d.taDaIsWithFamily);
    if (typeof d.taDaPersonalEffectDistOverride === 'string') setTaDaPersonalEffectDistOverride(d.taDaPersonalEffectDistOverride);
    if (typeof d.taDaFamilyCount === 'number') setTaDaFamilyCount(d.taDaFamilyCount);
    if (typeof d.taDaTravelersCount === 'number') setTaDaTravelersCount(d.taDaTravelersCount);
    if (typeof d.taDaSpouseText === 'string') setTaDaSpouseText(d.taDaSpouseText);
    if (typeof d.taDaSpouseEnText === 'string') setTaDaSpouseEnText(d.taDaSpouseEnText);
    if (typeof d.taDaAdvanceAmount === 'number') setTaDaAdvanceAmount(d.taDaAdvanceAmount);
    if (typeof d.taDaAdvanceTakenFrom === 'string') setTaDaAdvanceTakenFrom(d.taDaAdvanceTakenFrom);
    if (typeof d.taDaAdvanceVoucherNo === 'string') setTaDaAdvanceVoucherNo(d.taDaAdvanceVoucherNo);
    if (typeof d.taDaAdvanceVoucherDate === 'string') setTaDaAdvanceVoucherDate(d.taDaAdvanceVoucherDate);
    if (d.taDaDeclarationMode) setTaDaDeclarationMode(d.taDaDeclarationMode);
    if (typeof d.taDaFreeFacility === 'boolean') setTaDaFreeFacility(d.taDaFreeFacility);
    if (typeof d.taDaFiscalYear === 'string') setTaDaFiscalYear(d.taDaFiscalYear);
    setPendingDraft(null);
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage error
    }
    setPendingDraft(null);
  };

  const computedTaDa = useMemo((): TaDaClaimDetails => {
    const familyMult =
      taDaDutyType === 'স্থায়ী'
        ? Math.min(4, Math.max(1, Number(taDaFamilyCount) || 1))
        : Math.max(1, Number(taDaTravelersCount) || 1);
    const gradeInfo = getGradeInfo(taDaGradeNum);
    const sourceLegs = taDaJourneys;
    const computedLegs: TaDaJourneyLeg[] = sourceLegs.map((leg) => {
      const rule137Rate = calculateRule137EffectiveDaRate(taDaGradeNum, leg.isExpensiveCity, {
        freeMessing: leg.freeMessing,
        freeAccommodation: leg.freeAccommodation,
        freeConveyance: leg.freeConveyance,
      });
      const daRatePerDay = rule137Rate.effectiveRate;
      const effectiveStayDays = taDaDutyType === 'স্থায়ী' ? 0 : Number(leg.stayDays) || 0;
      const daAmount = Number((effectiveStayDays * daRatePerDay).toFixed(2));
      const deduction = Number(leg.formEDeduction) || 0;

      let effectiveDistanceKm = Number(leg.distanceKm) || 0;
      let ratePerKm = getTravellingAllowanceRatePerKm(
        taDaGradeNum,
        leg.mode,
        effectiveDistanceKm,
        leg.distanceSlab
      );
      let taAmount = Math.round(effectiveDistanceKm * ratePerKm * familyMult);

      if (gradeInfo.category >= 2 && leg.distanceSlab === 'split') {
        const { first200Rate, beyond200Rate } = getCategory2To4SlabRates(taDaGradeNum);
        const f200 = Math.min(200, Math.max(0, Number(leg.first200Km) || 0));
        const rem = Math.max(0, Number(leg.remainingKm) || 0);
        effectiveDistanceKm = f200 + rem;
        taAmount = Math.round((f200 * first200Rate + rem * beyond200Rate) * familyMult);
        ratePerKm =
          effectiveDistanceKm > 0
            ? Number((taAmount / (effectiveDistanceKm * familyMult)).toFixed(2))
            : first200Rate;
      }

      const totalAmount = Math.max(0, Number((taAmount + daAmount - deduction).toFixed(2)));
      return {
        ...leg,
        modeLabel:
          leg.modeLabel?.trim() ||
          (leg.mode === 'air'
            ? 'বিমানযোগে'
            : leg.mode === 'rail'
            ? 'রেলযোগে'
            : leg.mode === 'launch'
            ? 'লঞ্চ/স্টিমারযোগে'
            : 'সড়কপথে'),
        stayDays: effectiveStayDays,
        haltHours: taDaDutyType === 'স্থায়ী' ? 0 : leg.haltHours,
        distanceKm: effectiveDistanceKm,
        ratePerKm,
        baseDaRate: rule137Rate.baseRate,
        daDeductionPct: rule137Rate.deductionPct,
        daRatePerDay,
        taAmount,
        daAmount,
        totalAmount,
      };
    });

    const totalClaimedTa = computedLegs.reduce((sum, l) => sum + l.taAmount, 0);
    const totalClaimedDa = Number(
      computedLegs.reduce((sum, l) => sum + l.daAmount, 0).toFixed(2)
    );

    const routeTotalDistance = computedLegs.reduce((sum, l) => sum + (Number(l.distanceKm) || 0), 0);
    const peDistance =
      taDaPersonalEffectDistOverride.trim() !== ''
        ? Math.max(0, Number(taDaPersonalEffectDistOverride) || 0)
        : routeTotalDistance;
    const personalEffect =
      taDaDutyType === 'স্থায়ী'
        ? getPersonalEffectAllowance(taDaGradeNum, taDaIsWithFamily, peDistance)
        : { fixedAmount: 0, perKmRate: 0, total: 0 };

    const grossTotalAmount = Number(
      (computedLegs.reduce((sum, l) => sum + l.totalAmount, 0) + personalEffect.total).toFixed(2)
    );
    const netPayableAmount = Math.max(
      0,
      Number((grossTotalAmount - (Number(taDaAdvanceAmount) || 0)).toFixed(2))
    );

    return {
      dutyType: taDaDutyType,
      formation: taDaFormation,
      prpRule: taDaPrpRule,
      budgetCode: taDaBudgetCode.trim() || '৩২৪৪১০১',
      budgetCategoryLabel:
        taDaBudgetCategoryLabel.trim() ||
        (currentUser.type === 'officer' ? 'অফিসার' : 'নাবিক'),
      authorityLetters: taDaAuthorityLetters.map((s) => s.trim()).filter((s) => s.length > 0),
      journeys: computedLegs,
      payGradeNum: taDaGradeNum,
      basicPay: Number(String(taDaBasicPay).replace(/[^\d]/g, '')) || getGradeInfo(taDaGradeNum).defaultBasicPay,
      bankAccountInfo: taDaBankAccountNo,
      isWithFamily: taDaIsWithFamily,
      familyMembersCount: familyMult,
      travelersCount: familyMult,
      spouseNameText: taDaSpouseText.trim(),
      spouseNameEnText: taDaSpouseEnText.trim(),
      personalEffectFixedAmount: personalEffect.fixedAmount,
      personalEffectDistanceAmount: Math.round(peDistance * personalEffect.perKmRate),
      personalEffectDistanceKm: peDistance,
      personalEffectRatePerKm: personalEffect.perKmRate,
      personalEffectFromPlace: computedLegs[0]?.fromPlace || 'ময়মনসিংহ',
      personalEffectToPlace: computedLegs[computedLegs.length - 1]?.toPlace || 'ঢাকা',
      accommodationExpense: 0,
      foodOrDaExpense: 0,
      transportExpense: 0,
      advanceTakenAmount: Number(taDaAdvanceAmount) || 0,
      advanceTakenFrom: taDaAdvanceTakenFrom.trim(),
      advanceVoucherNo: taDaAdvanceVoucherNo,
      advanceVoucherDate: taDaAdvanceVoucherDate,
      declarationMode: taDaDeclarationMode,
      freeFacilityProvided:
        taDaFreeFacility ||
        computedLegs.some((l) => l.freeMessing || l.freeAccommodation || l.freeConveyance),
      daRuleNote: 'পি.আর.পি রুল-১৩৭(১) ও ১৩৭(২) মোতাবেক দৈনিক ভাতা ও সরকারি সুবিধা কর্তন নির্ণীত',
      totalClaimedTa,
      totalClaimedDa,
      grossTotalAmount,
      netPayableAmount,
      netPayableWordsBn: numberToBengaliWords(Math.round(netPayableAmount)),
      fiscalYear: taDaFiscalYear,
    };
  }, [
    taDaDutyType,
    taDaFormation,
    taDaPrpRule,
    taDaBudgetCode,
    taDaBudgetCategoryLabel,
    taDaGradeNum,
    taDaBasicPay,
    taDaBankAccountNo,
    taDaAuthorityLetters,
    taDaJourneys,
    taDaIsWithFamily,
    taDaPersonalEffectDistOverride,
    taDaFamilyCount,
    taDaTravelersCount,
    taDaSpouseText,
    taDaSpouseEnText,
    taDaAdvanceAmount,
    taDaAdvanceTakenFrom,
    taDaAdvanceVoucherNo,
    taDaAdvanceVoucherDate,
    taDaDeclarationMode,
    taDaFreeFacility,
    taDaFiscalYear,
  ]);

  // Privilege Leave (PL) Quota & Balance Calculation:
  // "কর্মকর্তার সুবিধাজনক ছুটি (Privilege Leave - PL) ৩০ দিন এবং নাবিকদের ৬০ দিন। ছুটি কাটালে ব্যালেন্স কত দিন আছে যেন সবাই দেখতে পারে।"
  const personnelType = currentUser.type || (currentUser.role === 'applicant_officer' ? 'officer' : 'sailor');
  const plBalanceInfo = useMemo(() => {
    return calculatePersonnelPLBalance(currentUser.pNo, personnelType, applications);
  }, [currentUser.pNo, personnelType, applications]);

  const categoryOptions = [
    {
      id: 'transfer' as ApplicationCategory,
      title: t.categoryTransfer,
      desc: language === 'bn' ? 'জাহাজ ও ঘাঁটিতে পদায়ন বা টিএডি' : 'Posting or TAD deployment',
      icon: Ship,
    },
    {
      id: 'leave' as ApplicationCategory,
      title: t.categoryLeave,
      desc: language === 'bn' ? 'সুবিধাজনক ছুটি (PL), নৈমিত্তিক, বহির্বিশ্ব' : 'Privilege Leave (PL), Casual, Ex-BD leave',
      icon: Calendar,
    },
    {
      id: 'ta_da' as ApplicationCategory,
      title: language === 'bn' ? 'ভ্রমণ ভাতা ও দৈনিক ভাতা (TA/DA)' : 'TA / DA Claim (Form BN-1715)',
      desc: language === 'bn' ? 'বা সে ফ গ - ১৭১৫ · গ্রেড ও বেতন ভিত্তিক দাবি' : 'TA & DA claim per Govt. Pay Grade Rules',
      icon: Receipt,
    },
    {
      id: 'marriage' as ApplicationCategory,
      title: t.categoryMarriage,
      desc: language === 'bn' ? 'বিবাহ ভাতার আবেদন ও সার্ভিস রেকর্ডে সংযোজন' : 'Marriage allowance & service record entry',
      icon: Heart,
    },
    {
      id: 'education' as ApplicationCategory,
      title: t.categoryEducation,
      desc: language === 'bn' ? 'সন্তানের শিক্ষা ভাতা (CEA) দাবি' : 'Children education allowance',
      icon: GraduationCap,
    },
    {
      id: 'retirement' as ApplicationCategory,
      title: t.categoryRetirement,
      desc: language === 'bn' ? 'অবসর প্রস্তুতিমূলক ছুটি ও পেনশন' : 'LPR & Naval pension grant',
      icon: Award,
    },
    ...(personnelType === 'sailor'
      ? [
          {
            id: 'clothing' as ApplicationCategory,
            title: t.categoryClothing || 'সরকারি ক্লোথিং আইটেম পরিবর্তন',
            desc:
              language === 'bn'
                ? 'সরবরাহ কর্মকর্তা বরাবর ক্লোথিং পরিবর্তন (জেনফর্ম প্রযোজ্য নয়)'
                : 'Sailor uniform/clothing exchange via Supply Officer',
            icon: Shirt,
          },
        ]
      : []),
    {
      id: 'other' as ApplicationCategory,
      title: t.categoryOther || 'অন্যান্য আবেদন',
      desc: language === 'bn' ? 'আবাসন, লোন, কল্যাণ বা অন্যান্য প্রশাসনিক আবেদন' : 'Housing, Loan, Welfare or Admin requests',
      icon: FolderPlus,
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trackingNumber = `BN-APP-2026-${currentUser.pNo.slice(-3)}${Math.floor(100 + Math.random() * 900)}`;

    const titles: Record<ApplicationCategory, { bn: string; en: string }> = {
      transfer: {
        bn: `${targetUnit}-এ ${transferType === 'tad' ? 'অস্থায়ী বদলি (TAD)' : 'স্থায়ী বদলি ও পদায়ন'} আবেদন`,
        en: `Posting / Transfer Application to ${targetUnit}`,
      },
      temporary_transfer: {
        bn: `${targetUnit}-এ ${tadDuration} দিনের অস্থায়ী বদলি / টিএডি (TAD) আবেদন`,
        en: `Temporary Duty / Transfer (TAD) to ${targetUnit}`,
      },
      leave: {
        bn: `${leaveDays} দিনের ${leaveType} ও স্টেশন ত্যাগের আবেদন`,
        en: `${leaveDays} Days Leave Application (${leaveType})`,
      },
      ta_da: {
        bn: `ভ্রমণ ভাতা ও দৈনিক ভাতা দাবি (${taDaDutyType} - টাকা ${formatTakaBn(computedTaDa.grossTotalAmount)})`,
        en: `TA/DA Claim Form BN-1715 (${taDaDutyType})`,
      },
      marriage: {
        bn: 'বিবাহ ভাতার আবেদন ও সার্ভিস রেকর্ডে জীবনসঙ্গিনীর নাম অন্তর্ভুক্তি',
        en: 'Application for Marriage Allowance & Service Record Entry',
      },
      education: {
        bn: `${childName || 'সন্তানের'} শিক্ষা সহায়ক ভাতা (CEA) মঞ্জুরি আবেদন`,
        en: 'Children Education Allowance (CEA) Claim',
      },
      retirement: {
        bn: 'অবসর প্রস্তুতিমূলক ছুটি (LPR) ও পেনশন মঞ্জুরির আবেদন',
        en: 'Application for LPR & Naval Pension Release',
      },
      clothing: {
        bn: `সরকারি ক্লোথিং আইটেম পরিবর্তন (${clothingItems[0]?.itemNameBn || 'ইউনিফর্ম ও আনুষঙ্গিক'})`,
        en: 'Sailor Govt. Clothing Item Exchange Request (Supply Officer)',
      },
      other: {
        bn: otherSubject.trim() || 'অন্যান্য প্রশাসনিক ও কল্যাণ সংক্রান্ত আবেদন',
        en: otherSubject.trim() || 'Administrative & Welfare Application',
      },
    };

    const gradeInfo = getGradeInfo(taDaGradeNum);

    // Sync Grade, Basic Pay, Bank & Spouse Info or Child Inclusion to user's profile
    if (category === 'ta_da' && onUpdateCurrentUser) {
      onUpdateCurrentUser({
        ...currentUser,
        payGrade: gradeInfo.labelBn,
        payGradeNum: taDaGradeNum,
        basicPay: taDaBasicPay,
        payScale: gradeInfo.payScale,
        bankName: taDaBankName,
        bankAccountNo: taDaBankAccountNo,
        spouseName: taDaSpouseText.trim() || currentUser.spouseName,
        spouseNameEn: taDaSpouseEnText.trim() || currentUser.spouseNameEn,
      });
    } else if (
      onUpdateCurrentUser &&
      syncChildToProfile &&
      (childName.trim() || childNameEn.trim()) &&
      ((category === 'other' && otherType === 'সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)') ||
        category === 'education')
    ) {
      const existingList = Array.isArray(currentUser.childrenList) ? currentUser.childrenList : [];
      const alreadyExists = existingList.some(
        (c) => c.name.trim().toLowerCase() === childName.trim().toLowerCase() && c.dob === childDob
      );
      if (!alreadyExists) {
        const newChild: ChildRecord = {
          id: `child_${Date.now()}`,
          name: childName.trim() || childNameEn.trim(),
          nameEn: childNameEn.trim(),
          dob: childDob,
          gender: childGender,
        };
        const updatedList = [...existingList, newChild];
        const summary = updatedList
          .map(
            (c, i) =>
              `${i + 1}. ${c.name}${c.nameEn ? ` (${c.nameEn})` : ''} (${c.gender}${
                c.dob ? `, জন্ম: ${formatDateDMY(c.dob)}` : ''
              })`
          )
          .join(', ');
        onUpdateCurrentUser({
          ...currentUser,
          childrenList: updatedList,
          childrenNames: summary,
        });
      }
    }

    const isSelfPreparedTaDa = category === 'ta_da';

    const newApp: Application = {
      id: `app_${Date.now()}`,
      trackingNumber,
      applicant: {
        id: `personnel_${currentUser.pNo}`,
        pNo: currentUser.pNo,
        nameBn: currentUser.nameBn,
        nameEn: currentUser.nameEn,
        rankBn: currentUser.rankBn || currentUser.rank,
        rankEn: currentUser.rankEn || `${currentUser.rank}, BN`,
        type: personnelType,
        branchBn: currentUser.branchBn || 'সাধারণ সার্ভিস',
        branchEn: currentUser.branchEn || 'General Service',
        currentUnitBn: currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
        currentUnitEn: currentUser.baseUnitBn || 'BNS NIRVIK',
        appointmentBn: currentUser.appointmentBn || '',
        phone: currentUser.phone || '01712-345678',
        email: currentUser.email || `${currentUser.pNo.toLowerCase()}@navy.mil.bd`,
        photoUrl: currentUser.photoUrl || '',
        signatureUrl: currentUser.signatureUrl || '',
        spouseName: taDaSpouseText.trim() || currentUser.spouseName,
        spouseNameEn: taDaSpouseEnText.trim() || currentUser.spouseNameEn,
        payGrade: gradeInfo.labelBn,
        payGradeNum: taDaGradeNum,
        basicPay: taDaBasicPay,
        payScale: gradeInfo.payScale,
        bankName: taDaBankName,
        bankAccountNo: taDaBankAccountNo,
        residenceType: currentUser.residenceType,
        dutyPostingType: currentUser.dutyPostingType,
      },
      applicantPhotoUrl: currentUser.photoUrl || '',
      category,
      titleBn:
        category === 'other' && otherType === 'সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)' && !otherSubject.trim()
          ? `সন্তানের নাম (${childName || childNameEn || 'নতুন সন্তান'}) সার্ভিস রেকর্ডে অন্তর্ভুক্তিকরণ আবেদন`
          : titles[category].bn,
      titleEn: titles[category].en,
      submissionDate: new Date().toISOString().split('T')[0],
      status: isSelfPreparedTaDa ? 'approved' : 'submitted',
      urgency,
      targetFinalAuthority,
      details: {
        justificationBn:
          justification ||
          (category === 'ta_da'
            ? `বা সে ফ গ - ১৭১৫ অনুযায়ী ${taDaDutyType} সামরিক কার্যের ভ্রমণ ও দৈনিক ভাতা দাবি স্বয়ং-প্রস্তুত করা হলো।`
            : language === 'bn'
            ? 'যথাযথ কর্তৃপক্ষ কর্তৃক সাধারণ তথ্য (Genform Form 238) জারির জন্য আবেদন দাখিল করা হলো।'
            : 'Application submitted for official Genform 238 promulgation.'),
        attachedDocs: attachedFiles,
        attachedFilesData,
        // Transfer
        targetUnitBn: targetUnit,
        targetUnitEn: targetUnit,
        transferType,
        tadDurationDays: tadDuration,
        transferReason,
        familyAccompanying,
        advanceTaRequired: advanceTa,
        accommodationStatus,
        nhqLetterRef: nhqRef,
        // Leave
        leaveTypeBn: leaveType,
        leaveDays,
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        leaveAddress,
        stationLeavingPermitted: stationLeaving,
        relievingOfficer,
        plQuotaDays: plBalanceInfo.totalQuota,
        plTakenDays: plBalanceInfo.takenDays,
        plRemainingDays: Math.max(0, plBalanceInfo.remainingBalance - (leaveType.includes('সুবিধাজনক') ? leaveDays : 0)),
        // Marriage
        spouseNameBn,
        spouseNameEn,
        spouseFatherName,
        spouseNid,
        marriageDate,
        specialVerificationDone: true,
        // Education & Child Inclusion
        childName,
        childNameEn,
        childDob,
        childGender,
        institutionName: schoolName,
        classOrGrade: classGrade,
        monthlyClaimAmount: claimAmount,
        // Retirement
        serviceLengthYears: serviceYears,
        lprStartDate,
        finalRetirementDate: finalRetireDate,
        // Other Application
        otherSubjectBn:
          otherSubject.trim() ||
          (otherType === 'সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)' && childName.trim()
            ? `সন্তানের নাম অন্তর্ভুক্তিকরণ: ${childName.trim()}${childNameEn.trim() ? ` (${childNameEn.trim()})` : ''} (${childGender})`
            : ''),
        otherSubjectEn: otherSubject.trim(),
        otherCategoryType: otherType,
        // Sailor Govt. Clothing Item Exchange
        ...(category === 'clothing'
          ? {
              clothingItems: clothingItems.filter((item) => item.itemNameBn.trim().length > 0),
              clothingRemarks: clothingRemarks.trim(),
            }
          : {}),
        // TA/DA Claim
        ...(category === 'ta_da' ? { taDa: computedTaDa } : {}),
      },
      approvalChain: isSelfPreparedTaDa
        ? [
            {
              stage: 'Self Prepared (TA/DA)',
              stageBn: 'স্বয়ং-প্রস্তুত ভ্রমণ ও দৈনিক ভাতা (বা সে ফ গ - ১৭১৫)',
              officerNameBn: currentUser.nameBn,
              officerRankBn: currentUser.rankBn || currentUser.rank,
              status: 'approved',
              comments: 'ব্যক্তিগতভাবে সরাসরি প্রস্তুতকৃত (আবেদনের বা অনুমোদনের প্রয়োজন নেই)।',
              timestamp: new Date().toISOString().split('T')[0],
            },
          ]
        : [
            {
              stage: 'Divisional Review',
              stageBn: 'বিভাগীয় কর্মকর্তা (ডিও) পর্যালোচনা',
              officerNameBn: 'স্টাফ অফিসার (পার্সোনেল)',
              officerRankBn: 'Lt BN',
              status: 'pending',
              comments:
                language === 'bn'
                  ? 'আবেদন দাখিল হয়েছে, প্রাথমিক যাচাই প্রক্রিয়াধীন।'
                  : 'Application submitted, pending divisional scrutiny.',
            },
          ],
    };

    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage error
    }
    onSubmit(newApp);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-base">{t.formTitle}</h2>
            <p className="text-xs text-slate-300">
              বাংলাদেশ নৌবাহিনী সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) অনুমোদন ও জারির নিমিত্তে
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          {t.cancelBtn}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {/* Saved Draft Recovery Banner */}
        {pendingDraft && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-950">
                  {language === 'bn'
                    ? 'পূর্বের স্বয়ংক্রিয়ভাবে সংরক্ষিত খসড়া (Auto-saved Draft) পাওয়া গেছে'
                    : 'An auto-saved draft from an earlier session was found'}
                </div>
                <div className="text-[11px] text-amber-800">
                  {language === 'bn'
                    ? `সংরক্ষণের সময়: ${formatDateDMY(pendingDraft.savedAt)} ${new Date(pendingDraft.savedAt).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}`
                    : `Saved at: ${formatDateDMY(pendingDraft.savedAt)} ${new Date(pendingDraft.savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow-2xs transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'খসড়া পুনরুদ্ধার করুন' : 'Restore Draft'}
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'মুছে ফেলুন' : 'Discard'}
              </button>
            </div>
          </div>
        )}

        {/* Category Selector Grid (Hidden when dedicated TA/DA Bar Mode is active) */}
        {taDaOnlyMode ? (
          <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-900 text-amber-300 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-blue-950 text-sm">
                  ভ্রমণ ভাতা ও দৈনিক ভাতা প্রস্তুত প্যানেল (ফরম: বা সে ফ গ - ১৭১৫)
                </div>
                <div className="text-[11px] text-slate-700">
                  শুধুমাত্র ভ্রমণ ও দৈনিক ভাতা বিল প্রস্তুত, প্রিভিউ ও প্রিন্টের জন্য নির্ধারিত প্যানেল
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTaDaPreview(true)}
              className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-amber-300" />
              <span>তাৎক্ষণিক বা সে ফ গ - ১৭১৫ দেখুন</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              আবেদনের ক্যাটাগরি নির্বাচন করুন *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categoryOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = category === opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleCategorySelect(opt.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-900 bg-blue-50/70 shadow-sm ring-1 ring-blue-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Icon
                        className={`w-4 h-4 ${
                          isSelected ? 'text-blue-900' : 'text-slate-500'
                        }`}
                      />
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-blue-900"></span>
                      )}
                    </div>
                    <div
                      className={`font-bold text-xs ${
                        isSelected ? 'text-blue-950' : 'text-slate-900'
                      }`}
                    >
                      {opt.title}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Approving Authority Selection (Hidden for Direct Self-Prepared TA/DA) */}
        {category === 'ta_da' ? (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3.5 flex items-center gap-3 text-xs text-emerald-950">
            <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <div className="font-bold">
                সরাসরি স্বয়ং-প্রস্তুত ভ্রমণ ও দৈনিক ভাতা (টিএ/ডিএ) বিল — অনুমোদনের জন্য আবেদনের প্রয়োজন নেই
              </div>
              <div className="text-[11px] text-emerald-800 mt-0.5">
                আপনি নিজেই আপনার টিএ/ডিএ ফরম (বা সে ফ গ - ১৭১৫) প্রস্তুত করে সরাসরি ল্যান্ডস্কেপ লিগ্যাল পেপারে প্রিন্ট ও এক্সপোর্ট করতে পারবেন।
              </div>
            </div>
          </div>
        ) : category === 'clothing' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-teal-50/80 p-3.5 rounded-lg border border-teal-300 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-teal-950 flex items-center gap-1.5 text-xs">
                  <Shirt className="w-4 h-4 text-teal-800" />
                  সরবরাহ কর্মকর্তা (Supply Officer) অনুমোদন প্রবাহ
                </span>
                <span className="text-[10px] font-bold text-teal-900 bg-teal-100 px-2 py-0.5 rounded border border-teal-300">
                  কোনো জেনফর্ম নয়
                </span>
              </div>
              <p className="text-[11px] text-teal-900 leading-relaxed">
                ধাপ: <strong>সহকারী বিভাগীয় কর্মকর্তা (ADO)</strong> → <strong>বিভাগীয় কর্মকর্তা (DO Sailors)</strong> → <strong>সরবরাহ কর্মকর্তা (চূড়ান্ত অনুমোদন)</strong>। এই আবেদনের প্রেক্ষিতে কোনো জেনফর্ম (বাঃ নৌঃ ২৩৮) জারি হবে না।
              </p>
            </div>

            {/* Urgency Radio */}
            <div className="flex flex-col justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-700 text-xs">জরুরি মাত্রা (Urgency Level):</span>
              <div className="flex flex-wrap items-center gap-4 py-1">
                {(['routine', 'priority', 'immediate'] as const).map((urg) => (
                  <label
                    key={urg}
                    className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700"
                  >
                    <input
                      type="radio"
                      name="urgency"
                      value={urg}
                      checked={urgency === urg}
                      onChange={() => setUrgency(urg)}
                      className="text-blue-900 focus:ring-blue-800"
                    />
                    <span className="capitalize text-xs">
                      {urg === 'routine' ? 'রুটিন' : urg === 'priority' ? 'অগ্রাধিকার' : 'জরুরি'}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                * জরুরি ক্ষেত্রে তাৎক্ষণিক প্রশাসনিক প্রক্রিয়াকরণ শুরু হবে
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Final Approving Authority Selector */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-700 text-xs block">
                চূড়ান্ত অনুমোদনকারী কর্মকর্তা (Final Approving Authority):
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTargetFinalAuthority('executive_officer')}
                  className={`px-2.5 py-2 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                    targetFinalAuthority === 'executive_officer'
                      ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  নির্বাহী কর্মকর্তা (XO)
                </button>
                <button
                  type="button"
                  onClick={() => setTargetFinalAuthority('commanding_officer')}
                  className={`px-2.5 py-2 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                    targetFinalAuthority === 'commanding_officer'
                      ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  অধিনায়ক (CO)
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                * বিভাগীয় ও রেগুলেটিং স্তরের সুপারিশ শেষে নির্বাচিত কর্মকর্তার নিকট চূড়ান্ত অনুমোদনের জন্য প্রেরিত হবে
              </p>
            </div>

            {/* Urgency Radio */}
            <div className="flex flex-col justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-700 text-xs">জরুরি মাত্রা (Urgency Level):</span>
              <div className="flex flex-wrap items-center gap-4 py-1">
                {(['routine', 'priority', 'immediate'] as const).map((urg) => (
                  <label
                    key={urg}
                    className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700"
                  >
                    <input
                      type="radio"
                      name="urgency"
                      value={urg}
                      checked={urgency === urg}
                      onChange={() => setUrgency(urg)}
                      className="text-blue-900 focus:ring-blue-800"
                    />
                    <span className="capitalize text-xs">
                      {urg === 'routine' ? 'রুটিন' : urg === 'priority' ? 'অগ্রাধিকার' : 'জরুরি'}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                * জরুরি ক্ষেত্রে তাৎক্ষণিক প্রশাসনিক প্রক্রিয়াকরণ শুরু হবে
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Category Specific Fields */}
        <div className="bg-slate-50/70 p-4 sm:p-5 rounded-xl border border-slate-200 space-y-4">
          {/* 1. TRANSFER FIELDS */}
          {category === 'transfer' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  গন্তব্য জাহাজ / ঘাঁটি (Target Unit)
                </label>
                <select
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-medium"
                >
                  {units.map((u, i) => (
                    <option key={i} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  বদলি ধরন (Transfer Type)
                </label>
                <div className="flex gap-4 pt-1.5">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="transferType"
                      checked={transferType === 'permanent'}
                      onChange={() => setTransferType('permanent')}
                      className="text-blue-900"
                    />
                    <span>স্থায়ী বদলি (Permanent)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="transferType"
                      checked={transferType === 'tad'}
                      onChange={() => setTransferType('tad')}
                      className="text-blue-900"
                    />
                    <span>অস্থায়ী বদলি (TAD)</span>
                  </label>
                </div>
              </div>

              {transferType === 'tad' && (
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    টিএডি মেয়াদ (দিন)
                  </label>
                  <input
                    type="number"
                    value={tadDuration}
                    onChange={(e) => setTadDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  নৌসদ পত্র স্মারক (NHQ Letter Ref)
                </label>
                <input
                  type="text"
                  value={nhqRef}
                  onChange={(e) => setNhqRef(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* 2. LEAVE FIELDS WITH PRIVILEGE LEAVE (PL) BALANCE TRACKER */}
          {category === 'leave' && (
            <div className="space-y-4 text-xs">
              {/* PL Leave Entitlement & Balance Banner */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-blue-950 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-blue-900" />
                    সুবিধাজনক ছুটি (Privilege Leave - PL) কোটা ও অবশিষ্ট ব্যালেন্স
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold border border-blue-200">
                    {personnelType === 'officer' ? 'কর্মকর্তা কোটা: ৩০ দিন' : 'নাবিক কোটা: ৬০ দিন'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 shadow-2xs">
                    <div className="text-[10px] text-slate-500 font-sans">মোট বাৎসরিক প্রাপ্যতা</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      {plBalanceInfo.totalQuota} দিন
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 shadow-2xs">
                    <div className="text-[10px] text-slate-500 font-sans">ইতিমধ্যে ভোগকৃত</div>
                    <div className="text-base font-extrabold text-amber-600 mt-0.5">
                      {plBalanceInfo.takenDays} দিন
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 shadow-2xs">
                    <div className="text-[10px] text-slate-500 font-sans">অবশিষ্ট ব্যালেন্স</div>
                    <div className="text-base font-extrabold text-emerald-600 mt-0.5">
                      {plBalanceInfo.remainingBalance} দিন
                    </div>
                  </div>
                </div>

                {leaveType.includes('সুবিধাজনক') && leaveDays > plBalanceInfo.remainingBalance && (
                  <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 p-2.5 rounded-lg flex items-center gap-2 font-sans">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      সতর্কতা: আপনার অবশিষ্ট সুবিধাজনক ছুটির ব্যালেন্স {plBalanceInfo.remainingBalance} দিন। আপনি আবেদনের জন্য {leaveDays} দিন উল্লেখ করেছেন।
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    ছুটির প্রকারভেদ (Leave Type) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-semibold text-blue-950"
                  >
                    <option value="সুবিধাজনক ছুটি (Privilege Leave - PL)">
                      সুবিধাজনক ছুটি (Privilege Leave - PL) [{personnelType === 'officer' ? '৩০ দিন কোটা' : '৬০ দিন কোটা'}]
                    </option>
                    <option value="নৈমিত্তিক ছুটি (Casual Leave)">নৈমিত্তিক ছুটি (Casual Leave)</option>
                    <option value="চিকিৎসা ছুটি (Sick Leave)">চিকিৎসা ছুটি (Sick Leave)</option>
                    <option value="বহির্বিশ্ব ছুটি (Ex-Bangladesh Leave)">বহির্বিশ্ব ছুটি (Ex-Bangladesh Leave)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    ছুটির মেয়াদ (দিন) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={leaveType.includes('সুবিধাজনক') ? plBalanceInfo.totalQuota : 90}
                    value={leaveDays}
                    onChange={(e) => {
                      const nextDays = Math.max(1, Number(e.target.value) || 1);
                      setLeaveDays(nextDays);
                      if (leaveStartDate) {
                        setLeaveEndDate(computeLeaveEndDate(leaveStartDate, nextDays));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    ছুটি শুরুর তারিখ
                  </label>
                  <input
                    type="date"
                    value={leaveStartDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setLeaveStartDate(nextStart);
                      if (nextStart) {
                        setLeaveEndDate(computeLeaveEndDate(nextStart, leaveDays));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    ছুটি শেষের তারিখ (স্বয়ংক্রিয় হিসাবকৃত)
                  </label>
                  <input
                    type="date"
                    value={leaveEndDate}
                    onChange={(e) => {
                      const nextEnd = e.target.value;
                      setLeaveEndDate(nextEnd);
                      if (leaveStartDate && nextEnd && nextEnd >= leaveStartDate) {
                        setLeaveDays(computeInclusiveLeaveDays(leaveStartDate, nextEnd));
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">
                    ছুটিকালীন ঠিকানা ও যোগাযোগ
                  </label>
                  <input
                    type="text"
                    value={leaveAddress}
                    onChange={(e) => setLeaveAddress(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3. MARRIAGE FIELDS */}
          {category === 'marriage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  জীবনসঙ্গিনীর নাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={spouseNameBn}
                  onChange={(e) => setSpouseNameBn(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                  placeholder="যেমন: মোসাঃ ফাতেমা আক্তার"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Spouse Name (English in BLOCK Letters)
                </label>
                <input
                  type="text"
                  value={spouseNameEn}
                  onChange={(e) => setSpouseNameEn(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                  placeholder="E.G. FATEMA AKTER"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  পিতার নাম
                </label>
                <input
                  type="text"
                  value={spouseFatherName}
                  onChange={(e) => setSpouseFatherName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  জাতীয় পরিচয়পত্র (NID) নম্বর
                </label>
                <input
                  type="text"
                  value={spouseNid}
                  onChange={(e) => setSpouseNid(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  বিবাহের তারিখ
                </label>
                <input
                  type="date"
                  value={marriageDate}
                  onChange={(e) => setMarriageDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* 4. EDUCATION FIELDS WITH CHILD DROPDOWN */}
          {category === 'education' && (
            <div className="space-y-4 text-xs">
              {Array.isArray(currentUser.childrenList) && currentUser.childrenList.length > 0 && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <label className="block font-bold text-blue-950 mb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-900" />
                    বায়োডাটা হতে সন্তান নির্বাচন করুন (ড্রপডাউন):
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const picked = currentUser.childrenList?.find((c) => c.id === e.target.value);
                      if (picked) {
                        setChildName(picked.name);
                        setChildNameEn(picked.nameEn || '');
                        if (picked.dob) setChildDob(picked.dob);
                        setChildGender(picked.gender);
                      }
                    }}
                    className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-xs font-semibold text-blue-950"
                  >
                    <option value="">-- তালিকাভুক্ত সন্তান নির্বাচন করুন (অথবা নিচে নতুন লিখুন) --</option>
                    {currentUser.childrenList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}{c.nameEn ? ` (${c.nameEn})` : ''} · {c.gender} {c.dob ? `(${formatDateDMY(c.dob)})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    সন্তানের নাম (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                    placeholder="যেমন: ফারহান আহমেদ"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Child Name (English)
                  </label>
                  <input
                    type="text"
                    value={childNameEn}
                    onChange={(e) => setChildNameEn(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                    placeholder="e.g. Farhan Ahmed"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    সন্তানের জন্ম তারিখ
                  </label>
                  <input
                    type="date"
                    value={childDob}
                    onChange={(e) => setChildDob(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    সন্তানের লিঙ্গ (Gender ড্রপডাউন)
                  </label>
                  <select
                    value={childGender}
                    onChange={(e) => setChildGender(e.target.value as 'ছেলে (Son)' | 'মেয়ে (Daughter)')}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-semibold"
                  >
                    <option value="ছেলে (Son)">ছেলে (Son)</option>
                    <option value="মেয়ে (Daughter)">মেয়ে (Daughter)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    শিক্ষা প্রতিষ্ঠানের নাম
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-700 font-medium mb-1">
                    শ্রেণি / গ্রেড
                  </label>
                  <input
                    type="text"
                    value={classGrade}
                    onChange={(e) => setClassGrade(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. RETIREMENT FIELDS */}
          {category === 'retirement' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  মোট চাকুরিকাল (বছর)
                </label>
                <input
                  type="number"
                  value={serviceYears}
                  onChange={(e) => setServiceYears(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  প্রস্তাবিত এলপিআর শুরুর তারিখ
                </label>
                <input
                  type="date"
                  value={lprStartDate}
                  onChange={(e) => setLprStartDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-white text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* 6. OTHER APPLICATION FIELDS (অন্যান্য আবেদন ও সন্তানের নাম অন্তর্ভুক্তি) */}
          {category === 'other' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    আবেদনের ক্ষেত্র / ধরন (ড্রপডাউন)
                  </label>
                  <select
                    value={otherType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOtherType(val);
                      if (val === 'সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)' && !otherSubject.trim()) {
                        setOtherSubject('সার্ভিস রেকর্ডে সন্তানের নাম অন্তর্ভুক্তিকরণ');
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="আবাসন ও কোয়ার্টার">আবাসন ও কোয়ার্টার (Accommodation / Married Quarter)</option>
                    <option value="সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)">সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)</option>
                    <option value="ঋণ ও আর্থিক অনুদান">ঋণ ও আর্থিক অনুদান (Loan / Welfare Advance)</option>
                    <option value="কল্যাণ ও পরিবার সহায়তা">কল্যাণ ও পরিবার সহায়তা (Welfare Assistance)</option>
                    <option value="বিশেষ অনুমতি ও এনওসি">বিশেষ অনুমতি ও এনওসি (Special Permission / NOC)</option>
                    <option value="অন্যান্য প্রশাসনিক আবেদন">অন্যান্য প্রশাসনিক আবেদন (General Administrative)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    আবেদনের মূল বিষয় / শিরোনাম <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={otherSubject}
                    onChange={(e) => setOtherSubject(e.target.value)}
                    placeholder="যেমন: সার্ভিস রেকর্ডে সন্তানের নাম অন্তর্ভুক্তি / সরকারি বাসস্থান বরাদ্দ"
                    className="w-full px-3 py-2 border rounded-md bg-white text-xs font-medium text-slate-900"
                    required
                  />
                </div>
              </div>

              {otherType === 'সন্তানের নাম অন্তর্ভুক্তিকরণ (Child Inclusion)' && (
                <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-xl space-y-3">
                  <div className="font-bold text-blue-950 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-900" />
                    সন্তানের নাম অন্তর্ভুক্তি তথ্য (Child Inclusion Details)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-800 mb-1">
                        সন্তানের নাম (বাংলা) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={childName}
                        onChange={(e) => setChildName(e.target.value)}
                        placeholder="সন্তানের নাম (বাংলা)..."
                        className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-800 mb-1">
                        Child Name (English)
                      </label>
                      <input
                        type="text"
                        value={childNameEn}
                        onChange={(e) => setChildNameEn(e.target.value)}
                        placeholder="Child Name (English)..."
                        className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-800 mb-1">
                        জন্ম তারিখ <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={childDob}
                        onChange={(e) => setChildDob(e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-xs font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-800 mb-1">
                        লিঙ্গ (ড্রপডাউন) <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={childGender}
                        onChange={(e) => setChildGender(e.target.value as 'ছেলে (Son)' | 'মেয়ে (Daughter)')}
                        className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-xs font-bold text-blue-950"
                      >
                        <option value="ছেলে (Son)">ছেলে (Son)</option>
                        <option value="মেয়ে (Daughter)">মেয়ে (Daughter)</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] font-medium text-blue-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncChildToProfile}
                      onChange={(e) => setSyncChildToProfile(e.target.checked)}
                    />
                    <span>আবেদন দাখিলের সাথে সাথে আমার প্রোফাইল বায়োডাটাতেও সন্তানের তথ্য সংযুক্ত করুন</span>
                  </label>
                </div>
              )}

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  অন্যান্য আবেদনের ক্ষেত্রে নিচে বিস্তারিত যৌক্তিকতা উল্লেখ করুন এবং স্বপক্ষে সংশ্লিষ্ট অফিসিয়াল আদেশ বা প্রমাণপত্র সংযুক্ত করুন।
                </span>
              </div>
            </div>
          )}

          {/* 6B. GOVT CLOTHING ITEM EXCHANGE FIELDS (নাবিক সরকারি ক্লোথিং আইটেম পরিবর্তন) */}
          {category === 'clothing' && (
            <div className="space-y-4 text-xs">
              <div className="bg-teal-900 text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-amber-300 text-xs flex items-center gap-1.5">
                    <Shirt className="w-4 h-4" />
                    সরকারি ক্লোথিং আইটেম পরিবর্তনের আবেদন (সরবরাহ কর্মকর্তা বরাবর)
                  </div>
                  <div className="text-[11px] text-teal-100">
                    সহকারী বিভাগীয় কর্মকর্তা → বিভাগীয় কর্মকর্তা → সরবরাহ কর্মকর্তা (চূড়ান্ত অনুমোদন · কোনো জেনফর্ম জারি হবে না)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setClothingItems((prev) => [
                      ...prev,
                      {
                        id: `cl_${Date.now()}_${prev.length}`,
                        itemNameBn: 'ওয়ার্কিং ড্রেস (নীল শার্ট/প্যান্ট)',
                        currentSize: 'M',
                        requestedSize: 'L',
                        quantity: 1,
                        reasonBn: 'আকার / সাইজ পরিবর্তন',
                      },
                    ])
                  }
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold rounded-lg flex items-center gap-1 cursor-pointer shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>আরও আইটেম যোগ করুন</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {clothingItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 bg-white rounded-xl border border-teal-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-teal-950">
                        ক্লোথিং আইটেম #{toBengaliDigits(idx + 1)}
                      </span>
                      {clothingItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setClothingItems((prev) => prev.filter((c) => c.id !== item.id))
                          }
                          className="text-rose-600 hover:underline flex items-center gap-1 cursor-pointer text-[11px]"
                        >
                          <Trash2 className="w-3 h-3" /> মুছুন
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          আইটেমের নাম (সিলেক্ট বা লিখুন) *
                        </label>
                        <input
                          type="text"
                          list="navy-sailor-clothing-presets"
                          value={item.itemNameBn}
                          onChange={(e) => {
                            const val = e.target.value;
                            setClothingItems((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, itemNameBn: val } : c))
                            );
                          }}
                          placeholder="যেমন: সাদা ইউনিফর্ম নং-৬ (জাম্পার ও ট্রাউজার)"
                          className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs font-medium"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          বর্তমান সাইজ
                        </label>
                        <input
                          type="text"
                          value={item.currentSize}
                          onChange={(e) => {
                            const val = e.target.value;
                            setClothingItems((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, currentSize: val } : c))
                            );
                          }}
                          placeholder="যেমন: M / ৩৮"
                          className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          প্রার্থিত সাইজ *
                        </label>
                        <input
                          type="text"
                          value={item.requestedSize}
                          onChange={(e) => {
                            const val = e.target.value;
                            setClothingItems((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, requestedSize: val } : c))
                            );
                          }}
                          placeholder="যেমন: L / ৪০"
                          className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs font-bold text-blue-950"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          পরিমাণ (টি / জোড়া)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setClothingItems((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, quantity: val } : c))
                            );
                          }}
                          className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        পরিবর্তনের কারণ (মাপ অসামঞ্জস্য / ক্ষতিগ্রস্ত / ত্রুটিপূর্ণ)
                      </label>
                      <input
                        type="text"
                        value={item.reasonBn || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setClothingItems((prev) =>
                            prev.map((c) => (c.id === item.id ? { ...c, reasonBn: val } : c))
                          );
                        }}
                        placeholder="যেমন: ইস্যুকৃত ইউনিফর্মের মাপ ছোট হওয়ায় পরিবর্তন প্রয়োজন"
                        className="w-full p-2 border border-slate-300 rounded-md bg-slate-50 text-xs"
                      />
                    </div>
                  </div>
                ))}
                <datalist id="navy-sailor-clothing-presets">
                  <option value="সাদা ইউনিফর্ম নং-৬ (জাম্পার ও ট্রাউজার)" />
                  <option value="ওয়ার্কিং ড্রেস (নীল শার্ট/প্যান্ট)" />
                  <option value="পিটি জুতা / ডেক শু" />
                  <option value="ড্রেস বুট / ক্যাপ্রি" />
                  <option value="সাদা ক্যাপ / বেরেট" />
                  <option value="বেল্ট / মোজা / গেঞ্জি" />
                  <option value="শীতকালীন জার্সি / জ্যাকেট" />
                </datalist>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  অতিরিক্ত সরবরাহ মন্তব্য (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={clothingRemarks}
                  onChange={(e) => setClothingRemarks(e.target.value)}
                  placeholder="যেমন: পূর্ববর্তী ইস্যুকৃত আইটেম অব্যবহৃত ও অক্ষত অবস্থায় জমা দেওয়া হইবে"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-xs"
                />
              </div>
            </div>
          )}

          {/* 7. TA / DA CLAIM FIELDS (ভ্রমণ ভাতা ও দৈনিক ভাতা - বা সে ফ গ - ১৭১৫) */}
          {category === 'ta_da' && (
            <div className="space-y-4 text-xs">
              {/* Policy Banner */}
              <div className="bg-blue-900 text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-amber-300 text-xs">
                    ভ্রমণ ভাতা / দৈনিক ভাতা দাবি (ফরম: বা সে ফ গ - ১৭১৫)
                  </div>
                  <div className="text-[11px] text-blue-100">
                    {JSI_PAY_DIRECTIVE_LABEL_BN} ও অর্থ বিভাগ প্রজ্ঞাপন (১৪/০৭/২০২২) মোতাবেক গ্রেড ও মূল বেতন অনুযায়ী স্বয়ংক্রিয় হিসাব
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTaDaPreview(true)}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>বা সে ফ গ - ১৭১৫ প্রিভিউ দেখুন</span>
                </button>
              </div>

              {/* Biodata Grade, Basic Pay & Bank Section */}
              <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-900">
                    ১। বায়োডাটা: গ্রেড, মূল বেতন ({JSI_PAY_DIRECTIVE_LABEL_BN}) ও ব্যাংক হিসাব
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold text-[11px]">
                    {getGradeInfo(taDaGradeNum).categoryBn} · দৈনিক ভাতা:{' '}
                    {toBengaliDigits(getDailyAllowanceRate(taDaGradeNum, false))}/- (ব্যয়বহুল শহর:{' '}
                    {toBengaliDigits(getDailyAllowanceRate(taDaGradeNum, true))}/-)
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/70 px-3 py-2 rounded-lg border border-blue-200">
                  <span className="text-[11px] font-semibold text-blue-950">
                    পদবি অনুযায়ী জেএসআই ০১/২০২৬ মূল বেতন দ্রুত নির্বাচন:
                  </span>
                  <select
                    value=""
                    onChange={(e) => {
                      const preset = JSI_01_2026_RANK_PRESETS.find((p) => p.id === e.target.value);
                      if (preset) {
                        setTaDaGradeNum(preset.gradeNum);
                        setTaDaBasicPay(String(preset.basicPay));
                      }
                    }}
                    className="px-2.5 py-1 border border-blue-300 rounded bg-white text-[11px] font-semibold text-blue-950"
                  >
                    <option value="">পদবি নির্বাচন করুন (জেএসআই ০১/২০২৬)...</option>
                    {JSI_01_2026_RANK_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.labelBn} — ৳ {toBengaliDigits(p.basicPay.toLocaleString('en-IN'))}/-
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">সাবস্টেন্টিভ গ্রেড *</label>
                    <select
                      value={taDaGradeNum}
                      onChange={(e) => {
                        const g = Number(e.target.value);
                        setTaDaGradeNum(g);
                        setTaDaBasicPay(String(getGradeInfo(g).defaultBasicPay));
                      }}
                      className="w-full p-2 border rounded-md bg-slate-50 font-semibold"
                    >
                      {GRADE_DEFINITIONS.map((g) => (
                        <option key={g.gradeNum} value={g.gradeNum}>
                          {g.labelBn} ({g.payScale})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">মূল বেতন (টাকা) *</label>
                    <input
                      type="text"
                      value={taDaBasicPay}
                      onChange={(e) => setTaDaBasicPay(e.target.value)}
                      className="w-full p-2 border rounded-md bg-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">সুনিদিষ্ট কর্তব্য *</label>
                    <select
                      value={taDaDutyType}
                      onChange={(e) => {
                        const val = e.target.value as 'অস্থায়ী' | 'স্থায়ী';
                        setTaDaDutyType(val);
                        setActiveJourneyConfigIdx(0);
                        if (val === 'স্থায়ী' && taDaJourneys.length > 1) {
                          setTaDaJourneys((prev) => [prev[0]]);
                        } else if (val === 'অস্থায়ী' && taDaJourneys.length < 2) {
                          const first = taDaJourneys[0];
                          setTaDaJourneys((prev) =>
                            recalculateJourneyStayDurations([
                              ...prev,
                              {
                                id: `leg_${Date.now()}`,
                                fromPlace: first?.toPlace || 'ঢাকা',
                                fromTime: '১৮০০',
                                fromDate: first?.toDate || new Date().toISOString().split('T')[0],
                                toPlace: first?.fromPlace || 'চট্টগ্রাম',
                                toTime: '২২৩০',
                                toDate: first?.toDate || new Date().toISOString().split('T')[0],
                                mode: taDaGradeNum <= 5 ? 'air' : 'road',
                                modeLabel: first?.modeLabel || (taDaGradeNum <= 5 ? 'বিমানযোগে' : 'সড়কপথে'),
                                distanceKm: first?.distanceKm || 266,
                                distanceSlab: first?.distanceSlab || (taDaGradeNum <= 5 ? 'first_200' : 'split'),
                                first200Km: first?.first200Km ?? 200,
                                remainingKm: first?.remainingKm ?? Math.max(0, (first?.distanceKm || 266) - 200),
                                haltHours: 0,
                                stayDays: 0,
                                isManualStayOverride: false,
                                isExpensiveCity: false,
                                freeMessing: false,
                                freeAccommodation: false,
                                freeConveyance: false,
                                formEDeduction: 0,
                              },
                            ])
                          );
                        }
                      }}
                      className="w-full p-2 border rounded-md bg-white font-bold"
                    >
                      <option value="অস্থায়ী">অস্থায়ী সামরিক কার্য (Temporary / TAD)</option>
                      <option value="স্থায়ী">স্থায়ী বদলিজনিত (Permanent Transfer)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">ব্যাংকের নাম ও শাখা</label>
                    <input
                      type="text"
                      value={taDaBankName}
                      onChange={(e) => setTaDaBankName(e.target.value)}
                      className="w-full p-2 border rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">একাউন্ট নং</label>
                    <input
                      type="text"
                      value={taDaBankAccountNo}
                      onChange={(e) => setTaDaBankAccountNo(e.target.value)}
                      placeholder="০০৪১-০২১০০০৫৬৬৩"
                      className="w-full p-2 border rounded-md bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      পি.আর.পি রুল (ম্যানুয়াল এন্ট্রি) *
                    </label>
                    <input
                      type="text"
                      value={taDaPrpRule}
                      onChange={(e) => setTaDaPrpRule(e.target.value)}
                      placeholder="যেমন: ১২৫ (বি) বা ১৫৩ (আই)"
                      className="w-full p-2 border border-blue-300 rounded-md bg-blue-50/40 focus:bg-white font-bold text-blue-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      বাজেট কোড ও শ্রেণি (অফিসার/নাবিক) *
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={taDaBudgetCode}
                        onChange={(e) => setTaDaBudgetCode(e.target.value)}
                        placeholder="৩২৪৪১০১"
                        className="w-1/2 p-2 border border-amber-300 rounded-md bg-amber-50/40 focus:bg-white font-mono font-bold text-slate-900"
                      />
                      <input
                        type="text"
                        list="app-tada-budget-category-list"
                        value={taDaBudgetCategoryLabel}
                        onChange={(e) => setTaDaBudgetCategoryLabel(e.target.value)}
                        placeholder="অফিসার / নাবিক"
                        className="w-1/2 p-2 border border-amber-300 rounded-md bg-amber-50/40 focus:bg-white font-bold text-slate-900"
                        title="অফিসার অথবা নাবিক নির্বাচন বা ম্যানুয়ালি লিখুন"
                      />
                      <datalist id="app-tada-budget-category-list">
                        <option value="অফিসার" />
                        <option value="নাবিক" />
                      </datalist>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">ফর্মেশন ও অর্থবছর</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={taDaFormation}
                        onChange={(e) => setTaDaFormation(e.target.value)}
                        placeholder="ঘাটি"
                        className="w-1/2 p-2 border rounded-md bg-white"
                      />
                      <input
                        type="text"
                        value={taDaFiscalYear}
                        onChange={(e) => setTaDaFiscalYear(e.target.value)}
                        placeholder="২০২৫-২০২৬"
                        className="w-1/2 p-2 border rounded-md bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Authority Letters: Unlimited Entries + Import from Genforms */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-slate-900">
                    ২। ভ্রমণের প্রাধিকার (একাধিক এন্ট্রি ও জেনফর্ম প্রাধিকার সংযুক্তি)
                  </div>
                  <button
                    type="button"
                    onClick={() => setTaDaAuthorityLetters((prev) => [...prev, ''])}
                    className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-300" />
                    <span>+ নতুন প্রাধিকার যোগ করুন</span>
                  </button>
                </div>

                {/* Dropdown to Import from Promulgated Genforms (Strictly Applicant's Own Genforms Only) */}
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg space-y-1.5">
                  <label className="block text-[11px] font-bold text-blue-950">
                    জেনফর্ম ইস্যু (বাঃ নৌঃ ২৩৮) থেকে প্রাধিকার যুক্ত করুন (শুধুমাত্র আবেদনকারীর নিজ নামে ইস্যুকৃত):
                  </label>
                  <select
                    value=""
                    disabled={applicantGenforms.length === 0}
                    onChange={(e) => {
                      const picked = applicantGenforms.find((g) => g.id === e.target.value);
                      if (!picked) return;
                      const shipClean = picked.shipOrBaseBn?.split('(')[0]?.trim() || 'বাঃ নৌঃ জাঃ নির্ভীক';
                      const refLine = `${shipClean} সাধারণ তথ্য (${picked.formNoBn || 'বাঃ নৌঃ ২৩৮'}) নং ${picked.genformSlNo} তারিখ ${picked.signDate}।`;
                      setTaDaAuthorityLetters((prev) => {
                        const nonEmpty = prev.filter((item) => item.trim().length > 0);
                        if (nonEmpty.includes(refLine)) return prev;
                        return [...nonEmpty, refLine];
                      });
                    }}
                    className="w-full p-2 border border-blue-300 rounded bg-white text-xs font-semibold text-blue-950 cursor-pointer disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {applicantGenforms.length > 0
                        ? `-- আপনার নামে জারিকৃত জেনফর্ম (বাঃ নৌঃ ২৩৮) নির্বাচন করে প্রাধিকার হিসেবে যোগ করুন (${toBengaliDigits(applicantGenforms.length)}টি জেনফর্ম) --`
                        : `-- আপনার নামে (${currentUser.nameBn}, ${toBengaliDigits(currentUser.pNo)}) কোনো জারিকৃত জেনফর্ম পাওয়া যায়নি --`}
                    </option>
                    {applicantGenforms.map((gf) => (
                      <option key={gf.id} value={gf.id}>
                        {gf.genformSlNo} · {gf.nameBn || gf.nameEn} ({gf.pNo}) · {gf.categoryTitleBn} · তারিখ: {gf.signDate}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dynamic Multiple Authority Inputs */}
                <div className="space-y-2">
                  {taDaAuthorityLetters.map((auth, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 w-7 text-right shrink-0">
                        {toBengaliDigits(idx + 1)}।
                      </span>
                      <input
                        type="text"
                        value={auth}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTaDaAuthorityLetters((prev) =>
                            prev.map((item, i) => (i === idx ? val : item))
                          );
                        }}
                        placeholder="নৌ সদর পত্র / সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) নং ও তারিখ লিখুন..."
                        className="flex-1 p-2 border rounded-md bg-white text-xs"
                      />
                      {taDaAuthorityLetters.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setTaDaAuthorityLetters((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
                          title="প্রাধিকার মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Journey Details matching Page 1 PDF Sample (Grouped Movement Rows + Select/Custom 'কি যোগে যাত্রা' + Unlimited Rows) */}
              {taDaDutyType === 'স্থায়ী' ? (
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">
                        ৩। স্থায়ী বদলিজনিত ভ্রমণ বিবরণী (স্থান, তারিখ, মাধ্যম ও দূরত্ব)
                      </span>
                      <p className="text-[10.5px] text-slate-600">
                        স্থায়ী বদলিতে অস্থায়ী গমনাগমন ও দৈনিক ভাতা প্রযোজ্য নয় — তবে প্রয়োজন ভেদে একাধিক ভ্রমণ বিবরণ যোগ করা যাবে।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setTaDaJourneys((prev) => {
                          const last = prev[prev.length - 1];
                          return [
                            ...prev,
                            {
                              id: `leg_${Date.now()}`,
                              fromPlace: last?.toPlace || 'ঢাকা',
                              fromTime: '০৯০০',
                              fromDate: last?.toDate || new Date().toISOString().split('T')[0],
                              toPlace: 'চট্টগ্রাম',
                              toTime: '১৪০০',
                              toDate: last?.toDate || new Date().toISOString().split('T')[0],
                              mode: 'road',
                              modeLabel: 'সড়কপথে',
                              distanceKm: 130,
                              distanceSlab: taDaGradeNum <= 5 ? 'first_200' : 'first_200',
                              first200Km: 130,
                              remainingKm: 0,
                              haltHours: 0,
                              stayDays: 0,
                              isManualStayOverride: false,
                              isExpensiveCity: false,
                              freeMessing: false,
                              freeAccommodation: false,
                              freeConveyance: false,
                              formEDeduction: 0,
                            },
                          ];
                        })
                      }
                      className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ভ্রমণের বিবরণ আরও যোগ করুন</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {taDaJourneys.map((leg, idx) => {
                      const modeDefault =
                        leg.mode === 'air'
                          ? 'বিমানযোগে'
                          : leg.mode === 'rail'
                          ? 'রেলযোগে'
                          : leg.mode === 'launch'
                          ? 'লঞ্চ/স্টিমারযোগে'
                          : 'সড়কপথে';
                      const currentModeText = leg.modeLabel ?? modeDefault;
                      return (
                        <div
                          key={leg.id}
                          className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-200"
                        >
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              হইতে স্থান *
                            </label>
                            <input
                              type="text"
                              value={leg.fromPlace}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTaDaJourneys((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, fromPlace: val } : item))
                                );
                              }}
                              className="w-full p-1.5 border rounded bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              পর্যন্ত স্থান *
                            </label>
                            <input
                              type="text"
                              value={leg.toPlace}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTaDaJourneys((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, toPlace: val } : item))
                                );
                              }}
                              className="w-full p-1.5 border rounded bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              তারিখ
                            </label>
                            <input
                              type="date"
                              value={leg.fromDate}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTaDaJourneys((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, fromDate: val, toDate: val } : item
                                  )
                                );
                              }}
                              className="w-full p-1.5 border rounded bg-white font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                              কি যোগে যাত্রা (সিলেক্ট বা লিখুন)
                            </label>
                            <div className="flex gap-1">
                              <select
                                value={TRAVEL_MODE_PRESET_LABELS.includes(currentModeText) ? currentModeText : '__custom__'}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  if (v === '__custom__') return;
                                  const inferred = inferTravelModeFromLabel(v, leg.mode);
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, mode: inferred, modeLabel: v } : item
                                    )
                                  );
                                }}
                                className="w-28 p-1.5 border rounded bg-white font-semibold text-[11px] shrink-0"
                              >
                                <option value="বিমানযোগে">বিমানযোগে</option>
                                <option value="সড়কপথে">সড়কপথে</option>
                                <option value="রেলযোগে">রেলযোগে</option>
                                <option value="লঞ্চ/স্টিমারযোগে">লঞ্চ/স্টিমার</option>
                                <option value="__custom__">অন্যান্য...</option>
                              </select>
                              <input
                                type="text"
                                value={currentModeText}
                                onChange={(e) => {
                                  const text = e.target.value;
                                  const inferred = inferTravelModeFromLabel(text, leg.mode);
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, mode: inferred, modeLabel: text } : item
                                    )
                                  );
                                }}
                                placeholder="বিমান যোগে / সড়ক পথে..."
                                className="w-full p-1.5 border rounded bg-white text-[11px] font-semibold"
                              />
                            </div>
                          </div>
                          <div className="flex items-end gap-1.5">
                            <div className="flex-1">
                              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                                দূরত্ব (কি.মি.)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={leg.distanceKm}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, distanceKm: val } : item))
                                  );
                                }}
                                className="w-full p-1.5 border rounded bg-white font-mono font-bold"
                              />
                            </div>
                            {taDaJourneys.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setTaDaJourneys((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="p-2 text-rose-600 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
                                title="এই বিবরণ মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
              /* Temporary Duty Journey Legs matching PDF Page 1 Layout: Stacked Movement Rows at Top + Select/Editable 'কি যোগে যাত্রা' + Unlimited Rows */
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">
                      ৩। অস্থায়ী কর্তব্যে গমনাগমন ও ভ্রমণের ধাপসমূহ (১ম ধাপ যাওয়া ও পরবর্তী ধাপসমূহ আসা/ভ্রমণ)
                    </span>
                    <p className="text-[10.5px] text-slate-600">
                      দৈনিক ভাতা (DA) গন্তব্যে উপস্থিত হওয়ার সময় হতে গণনা শুরু হয় এবং পরবর্তী ধাপে ঐ স্থান ত্যাগ করার সাথে সাথে বন্ধ হয়।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTaDaJourneys((prev) => {
                        const last = prev[prev.length - 1];
                        const nextFromPlace = last?.toPlace || 'ঢাকা';
                        const nextToPlace = prev[0]?.fromPlace || 'চট্টগ্রাম';
                        const nextDate = last?.toDate || new Date().toISOString().split('T')[0];
                        return recalculateJourneyStayDurations([
                          ...prev,
                          {
                            id: `leg_${Date.now()}`,
                            fromPlace: nextFromPlace,
                            fromTime: '২০৩০',
                            fromDate: nextDate,
                            toPlace: nextToPlace,
                            toTime: '২১১৫',
                            toDate: nextDate,
                            mode: taDaGradeNum <= 5 ? 'air' : 'road',
                            modeLabel: taDaGradeNum <= 5 ? 'বিমানযোগে' : 'সড়কপথে',
                            distanceKm: 266,
                            distanceSlab: taDaGradeNum <= 5 ? 'first_200' : 'split',
                            first200Km: 200,
                            remainingKm: 66,
                            haltHours: 0,
                            stayDays: 0,
                            isManualStayOverride: false,
                            isExpensiveCity: true,
                            freeMessing: false,
                            freeAccommodation: false,
                            freeConveyance: false,
                            formEDeduction: 0,
                          },
                        ]);
                      })
                    }
                    className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ভ্রমণের বিবরণ আরও যোগ করুন</span>
                  </button>
                </div>

                {/* Quick Travel Mode Preset & Member Count Bar */}
                <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-blue-950 mr-1">
                      ভ্রমণ মাধ্যম প্রিসেট:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTaDaJourneys((prev) =>
                          prev.map((j) => ({ ...j, mode: 'air', modeLabel: 'বিমানযোগে' }))
                        );
                        setTaDaDeclarationMode('air');
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-blue-900 hover:text-white text-blue-900 border border-blue-300 rounded text-[10.5px] font-bold cursor-pointer transition-colors"
                    >
                      শুধু বিমানযোগে (উভয় পথ)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTaDaJourneys((prev) =>
                          prev.map((j) => ({ ...j, mode: 'road', modeLabel: 'সড়কপথে' }))
                        );
                        setTaDaDeclarationMode('road');
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-blue-900 hover:text-white text-blue-900 border border-blue-300 rounded text-[10.5px] font-bold cursor-pointer transition-colors"
                    >
                      শুধু সড়কপথে (উভয় পথ)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTaDaJourneys((prev) =>
                          prev.map((j, idx) => ({
                            ...j,
                            mode: idx === 0 ? 'road' : 'air',
                            modeLabel: idx === 0 ? 'সড়কপথে' : 'বিমানযোগে',
                          }))
                        );
                        setTaDaDeclarationMode('air');
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-blue-900 hover:text-white text-blue-900 border border-blue-300 rounded text-[10.5px] font-bold cursor-pointer transition-colors"
                    >
                      উভয় পথে (যাওয়া সড়ক + আসা বিমান)
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-blue-950">সদস্য সংখ্যা (×জন):</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={taDaTravelersCount}
                      onChange={(e) => setTaDaTravelersCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 p-1 border border-blue-300 rounded bg-white text-center font-mono font-bold text-xs"
                    />
                  </div>
                </div>

                {/* Single Unified Journey Card matching Page 1 PDF Sample (Stacked Movement Strips + Single Distance/DA Section; NO Step #2 Config Box) */}
                {(() => {
                  // Only allow configuring non-return legs (Step #1 for 2-leg trips, or indices < length - 1 for multi-stop trips)
                  const maxConfigIdx = taDaJourneys.length > 1 ? taDaJourneys.length - 2 : 0;
                  const safeActiveIdx = Math.min(activeJourneyConfigIdx, maxConfigIdx);
                  const activeLeg = taDaJourneys[safeActiveIdx];
                  const activeCalcLeg = computedTaDa.journeys[safeActiveIdx];
                  const nextLegForActive = taDaJourneys[safeActiveIdx + 1];
                  const legGradeInfo = getGradeInfo(taDaGradeNum);
                  const { first200Rate, beyond200Rate } = getCategory2To4SlabRates(taDaGradeNum);
                  const isCat2To4 = legGradeInfo.category >= 2;

                  // Helper: when editing distance/slab on outbound leg, mirror onto any paired return leg(s)
                  const syncReturnLegIfPaired = (
                    list: JourneyDraftItem[],
                    sourceIdx: number,
                    patch: Partial<JourneyDraftItem>
                  ) => {
                    const src = list[sourceIdx];
                    return list.map((item, i) => {
                      if (i === sourceIdx) return { ...item, ...patch };
                      if (
                        i > sourceIdx &&
                        src &&
                        src.fromPlace.trim() === item.toPlace.trim() &&
                        src.toPlace.trim() === item.fromPlace.trim()
                      ) {
                        const syncedPatch: Partial<JourneyDraftItem> = {};
                        if (patch.distanceKm !== undefined) syncedPatch.distanceKm = patch.distanceKm;
                        if (patch.distanceSlab !== undefined) syncedPatch.distanceSlab = patch.distanceSlab;
                        if (patch.first200Km !== undefined) syncedPatch.first200Km = patch.first200Km;
                        if (patch.remainingKm !== undefined) syncedPatch.remainingKm = patch.remainingKm;
                        return { ...item, ...syncedPatch };
                      }
                      return item;
                    });
                  };

                  return (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-300 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <span className="font-bold text-blue-950 text-xs">
                          ধাপসমূহ · মোট প্রাপ্য: ৳{formatTakaBn(computedTaDa.grossTotalAmount)} (TA: ৳{formatTakaBn(computedTaDa.totalClaimedTa)} + DA: ৳{formatTakaBn(computedTaDa.totalClaimedDa)})
                        </span>
                        <span className="text-[10.5px] text-slate-600 font-semibold">
                          যাত্রার ধাপ: {toBengaliDigits(taDaJourneys.length)}টি (যাওয়া-আসা একই মাধ্যম ও দূরত্বে হলে ×২ এক লাইনে যুক্ত হবে)
                        </span>
                      </div>

                      {/* Stacked Compact Movement Strips (Page 1 & Page 2 PDF Strip Layout) */}
                      <div className="space-y-1.5">
                        {taDaJourneys.map((leg, idx) => {
                          const modeDefault =
                            leg.mode === 'air'
                              ? 'বিমানযোগে'
                              : leg.mode === 'rail'
                              ? 'রেলযোগে'
                              : leg.mode === 'launch'
                              ? 'লঞ্চ/স্টিমারযোগে'
                              : 'সড়কপথে';
                          const currentModeText = leg.modeLabel ?? modeDefault;
                          return (
                            <div
                              key={`strip_${leg.id}`}
                              className="p-2 bg-white rounded-lg border border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[1.05fr_0.68fr_1.08fr_1.05fr_0.68fr_1.08fr_1.65fr_auto] gap-1.5 items-end"
                            >
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">হইতে স্থান</label>
                                <input
                                  type="text"
                                  value={leg.fromPlace}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, fromPlace: val } : item))
                                    );
                                  }}
                                  className="w-full p-1.5 border rounded bg-white text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">ত্যাগের সময়</label>
                                <input
                                  type="text"
                                  value={leg.fromTime}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      recalculateJourneyStayDurations(
                                        prev.map((item, i) => (i === idx ? { ...item, fromTime: val } : item))
                                      )
                                    );
                                  }}
                                  placeholder="০৯৫০"
                                  className="w-full p-1.5 border rounded bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">হইতে তারিখ</label>
                                <input
                                  type="date"
                                  value={leg.fromDate}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      recalculateJourneyStayDurations(
                                        prev.map((item, i) => (i === idx ? { ...item, fromDate: val } : item))
                                      )
                                    );
                                  }}
                                  className="w-full p-1.5 border rounded bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">পর্যন্ত স্থান</label>
                                <input
                                  type="text"
                                  value={leg.toPlace}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, toPlace: val } : item))
                                    );
                                  }}
                                  className="w-full p-1.5 border rounded bg-white text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">উপস্থিত সময়</label>
                                <input
                                  type="text"
                                  value={leg.toTime}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      recalculateJourneyStayDurations(
                                        prev.map((item, i) => (i === idx ? { ...item, toTime: val } : item))
                                      )
                                    );
                                  }}
                                  placeholder="১৪০০"
                                  className="w-full p-1.5 border rounded bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] text-slate-600 mb-0.5">পর্যন্ত তারিখ</label>
                                <input
                                  type="date"
                                  value={leg.toDate}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setTaDaJourneys((prev) =>
                                      recalculateJourneyStayDurations(
                                        prev.map((item, i) => (i === idx ? { ...item, toDate: val } : item))
                                      )
                                    );
                                  }}
                                  className="w-full p-1.5 border rounded bg-white font-mono text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9.5px] font-bold text-blue-950 mb-0.5">
                                  কি যোগে যাত্রা (সিলেক্ট / লিখুন)
                                </label>
                                <div className="flex gap-1">
                                  <select
                                    value={TRAVEL_MODE_PRESET_LABELS.includes(currentModeText) ? currentModeText : '__custom__'}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      if (v === '__custom__') return;
                                      const inferred = inferTravelModeFromLabel(v, leg.mode);
                                      setTaDaJourneys((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, mode: inferred, modeLabel: v } : item
                                        )
                                      );
                                    }}
                                    className="w-22 p-1.5 border border-blue-300 rounded bg-blue-50/40 font-semibold text-[10.5px] shrink-0"
                                    title="যাত্রার মাধ্যম নির্বাচন করুন"
                                  >
                                    <option value="বিমানযোগে">বিমানযোগে</option>
                                    <option value="সড়কপথে">সড়কপথে</option>
                                    <option value="রেলযোগে">রেলযোগে</option>
                                    <option value="লঞ্চ/স্টিমারযোগে">লঞ্চ/স্টিমার</option>
                                    <option value="__custom__">নিজ লিখুন</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={currentModeText}
                                    onChange={(e) => {
                                      const text = e.target.value;
                                      const inferred = inferTravelModeFromLabel(text, leg.mode);
                                      setTaDaJourneys((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, mode: inferred, modeLabel: text } : item
                                        )
                                      );
                                    }}
                                    placeholder="বিমান যোগে / সড়ক পথে..."
                                    className="w-full min-w-[75px] p-1.5 border border-blue-300 rounded bg-white text-[11px] font-semibold"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-end pb-0.5">
                                {taDaJourneys.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTaDaJourneys((prev) =>
                                        recalculateJourneyStayDurations(prev.filter((_, i) => i !== idx))
                                      );
                                      setActiveJourneyConfigIdx((cur) => Math.max(0, Math.min(cur, Math.max(0, taDaJourneys.length - 3))));
                                    }}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
                                    title="এই ভ্রমণ বিবরণ মুছুন"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex justify-end pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setTaDaJourneys((prev) => {
                                const last = prev[prev.length - 1];
                                const nextFromPlace = last?.toPlace || 'ঢাকা';
                                const nextToPlace = prev[0]?.fromPlace || 'চট্টগ্রাম';
                                const nextDate = last?.toDate || new Date().toISOString().split('T')[0];
                                return recalculateJourneyStayDurations([
                                  ...prev,
                                  {
                                    id: `leg_${Date.now()}`,
                                    fromPlace: nextFromPlace,
                                    fromTime: '২০৩০',
                                    fromDate: nextDate,
                                    toPlace: nextToPlace,
                                    toTime: '২১১৫',
                                    toDate: nextDate,
                                    mode: taDaGradeNum <= 5 ? 'air' : 'road',
                                    modeLabel: taDaGradeNum <= 5 ? 'বিমানযোগে' : 'সড়কপথে',
                                    distanceKm: prev[0]?.distanceKm || 266,
                                    distanceSlab: prev[0]?.distanceSlab || (taDaGradeNum <= 5 ? 'first_200' : 'split'),
                                    first200Km: prev[0]?.first200Km ?? 200,
                                    remainingKm: prev[0]?.remainingKm ?? Math.max(0, (prev[0]?.distanceKm || 266) - 200),
                                    haltHours: 0,
                                    stayDays: 0,
                                    isManualStayOverride: false,
                                    isExpensiveCity: true,
                                    freeMessing: false,
                                    freeAccommodation: false,
                                    freeConveyance: false,
                                    formEDeduction: 0,
                                  },
                                ]);
                              })
                            }
                            className="px-3 py-1 bg-blue-50 hover:bg-blue-900 text-blue-900 hover:text-white border border-blue-300 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>ভ্রমণের বিবরণ আরও যোগ করুন</span>
                          </button>
                        </div>
                      </div>

                      {/* Config Area (Strictly only for outbound / stay legs; never duplicate for return Step #2) */}
                      {activeLeg && (
                        <>
                          {taDaJourneys.length > 2 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200">
                              <span className="text-[10.5px] font-bold text-slate-700 mr-1">
                                দূরত্ব ও দৈনিক ভাতা (DA) কনফিগার ধাপ:
                              </span>
                              {taDaJourneys.slice(0, -1).map((l, idx) => (
                                <button
                                  key={`tab_${l.id}`}
                                  type="button"
                                  onClick={() => setActiveJourneyConfigIdx(idx)}
                                  className={`px-2.5 py-1 rounded text-[10.5px] font-bold border transition-colors cursor-pointer ${
                                    safeActiveIdx === idx
                                      ? 'bg-blue-900 text-white border-blue-950'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  ধাপ #{toBengaliDigits(idx + 1)} ({l.fromPlace || '?'}→{l.toPlace || '?'})
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Category 2-4 Distance Slab Dropdown Selector */}
                          {isCat2To4 && (
                            <div className="p-2.5 bg-blue-50/80 border border-blue-200 rounded-lg space-y-2">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                                <div className={activeLeg.distanceSlab === 'split' ? '' : 'sm:col-span-2'}>
                                  <label className="block text-[10.5px] font-bold text-blue-950 mb-1">
                                    দূরত্ব ক্যাটাগরি নির্বাচন ({legGradeInfo.categoryBn} - ড্রপডাউন):
                                  </label>
                                  <select
                                    value={activeLeg.distanceSlab || 'first_200'}
                                    onChange={(e) => {
                                      const slab = e.target.value as 'first_200' | 'beyond_200' | 'split';
                                      const f200 =
                                        slab === 'split'
                                          ? Math.min(200, activeLeg.first200Km || activeLeg.distanceKm || 200)
                                          : activeLeg.first200Km;
                                      const rem =
                                        slab === 'split'
                                          ? activeLeg.remainingKm || Math.max(0, (activeLeg.distanceKm || 0) - 200)
                                          : activeLeg.remainingKm;
                                      setTaDaJourneys((prev) =>
                                        syncReturnLegIfPaired(prev, safeActiveIdx, {
                                          distanceSlab: slab,
                                          first200Km: f200,
                                          remainingKm: rem,
                                          distanceKm: slab === 'split' ? (f200 || 0) + (rem || 0) : activeLeg.distanceKm,
                                        })
                                      );
                                    }}
                                    className="w-full p-1.5 border border-blue-300 rounded bg-white font-bold text-blue-950 text-[11px]"
                                  >
                                    <option value="first_200">
                                      ১ম ২০০ কি.মি. (প্রতি কি.মি. {toBengaliDigits(first200Rate)}/- টাকা হারে)
                                    </option>
                                    <option value="beyond_200">
                                      তার পরবর্তী অবশিষ্ট কি.মি. (প্রতি কি.মি. {toBengaliDigits(beyond200Rate)}/- টাকা হারে)
                                    </option>
                                    <option value="split">
                                      উভয় ধাপ: ১ম ২০০ কি.মি. ({toBengaliDigits(first200Rate)}৳) + তার পরবর্তী অবশিষ্ট কি.মি. ({toBengaliDigits(beyond200Rate)}৳)
                                    </option>
                                  </select>
                                </div>

                                {activeLeg.distanceSlab === 'split' && (
                                  <>
                                    <div>
                                      <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                                        ১ম ২০০ কি.মি. (সর্বোচ্চ ২০০ × {toBengaliDigits(first200Rate)}৳)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={200}
                                        value={activeLeg.first200Km}
                                        onChange={(e) => {
                                          const f200 = Math.min(200, Math.max(0, Number(e.target.value) || 0));
                                          setTaDaJourneys((prev) =>
                                            syncReturnLegIfPaired(prev, safeActiveIdx, {
                                              first200Km: f200,
                                              distanceKm: f200 + (activeLeg.remainingKm || 0),
                                            })
                                          );
                                        }}
                                        className="w-full p-1.5 border border-blue-300 rounded bg-white font-mono font-bold"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                                        তার পরবর্তী অবশিষ্ট কি.মি. (× {toBengaliDigits(beyond200Rate)}৳)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        value={activeLeg.remainingKm}
                                        onChange={(e) => {
                                          const rem = Math.max(0, Number(e.target.value) || 0);
                                          setTaDaJourneys((prev) =>
                                            syncReturnLegIfPaired(prev, safeActiveIdx, {
                                              remainingKm: rem,
                                              distanceKm: (activeLeg.first200Km || 0) + rem,
                                            })
                                          );
                                        }}
                                        className="w-full p-1.5 border border-blue-300 rounded bg-white font-mono font-bold"
                                      />
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Distance, DA Days, Form-E Deduction & Expensive City Row */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                            <div>
                              <label className="block text-[10px] text-slate-600">
                                {isCat2To4 && activeLeg.distanceSlab === 'split'
                                  ? 'মোট দূরত্ব (স্বয়ংক্রিয় কি.মি.)'
                                  : 'মোট দূরত্ব (কি.মি.)'}
                              </label>
                              <input
                                type="number"
                                min={0}
                                disabled={isCat2To4 && activeLeg.distanceSlab === 'split'}
                                value={
                                  isCat2To4 && activeLeg.distanceSlab === 'split'
                                    ? (activeLeg.first200Km || 0) + (activeLeg.remainingKm || 0)
                                    : activeLeg.distanceKm
                                }
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTaDaJourneys((prev) =>
                                    syncReturnLegIfPaired(prev, safeActiveIdx, { distanceKm: val })
                                  );
                                }}
                                className="w-full p-1.5 border rounded bg-white font-mono font-bold disabled:bg-slate-100"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-600">অবস্থানের দিন (DA)</label>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={activeLeg.stayDays}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) =>
                                      i === safeActiveIdx ? { ...item, stayDays: val, isManualStayOverride: true } : item
                                    )
                                  );
                                }}
                                className="w-full p-1.5 border rounded bg-white font-mono font-bold"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] text-slate-600">ফর্ম-ই বিয়োগ (টাকা)</label>
                              <input
                                type="number"
                                min={0}
                                value={activeLeg.formEDeduction}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) =>
                                      i === safeActiveIdx ? { ...item, formEDeduction: val } : item
                                    )
                                  );
                                }}
                                className="w-full p-1.5 border rounded bg-white font-mono"
                              />
                            </div>

                            <label className="flex items-center gap-1.5 p-1.5 bg-white border rounded cursor-pointer">
                              <input
                                type="checkbox"
                                checked={activeLeg.isExpensiveCity}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setTaDaJourneys((prev) =>
                                    prev.map((item, i) =>
                                      i === safeActiveIdx ? { ...item, isExpensiveCity: val } : item
                                    )
                                  );
                                }}
                              />
                              <span className="text-[10.5px] font-semibold text-blue-900">
                                ব্যয়বহুল শহর (+৩০% DA)
                              </span>
                            </label>
                          </div>

                          {/* PRP Rule 137 DA Calculator & Deductions */}
                          <div className="p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-lg space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[11px] font-bold text-emerald-950">
                                পি.আর.পি রুল-১৩৭ অনুযায়ী দৈনিক ভাতা (DA) ক্যালকুলেশন:
                              </div>
                              <div className="text-[10.5px] font-mono font-semibold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                                {calculateRule137DaDays(activeLeg.haltHours || 0).breakdownBn} · কার্যকর হার: ৳
                                {toBengaliDigits(activeCalcLeg?.daRatePerDay || 0)}/দিন
                              </div>
                            </div>

                            {nextLegForActive ? (
                              <div className="text-[10.5px] text-blue-950 bg-blue-50 border border-blue-200 rounded px-2.5 py-1.5 font-semibold">
                                স্বয়ংক্রিয় DA অবস্থান সময় (ধাপ #{toBengaliDigits(safeActiveIdx + 1)} → ধাপ #{toBengaliDigits(safeActiveIdx + 2)}): {activeLeg.toPlace || 'গন্তব্য'} এ উপস্থিত ({toBengaliDigits(activeLeg.toDate)} · {toBengaliDigits(activeLeg.toTime)}) হতে {nextLegForActive.fromPlace || 'গন্তব্য'} ত্যাগ ({toBengaliDigits(nextLegForActive.fromDate)} · {toBengaliDigits(nextLegForActive.fromTime)}) পর্যন্ত = <span className="font-mono font-bold text-emerald-800">{toBengaliDigits(activeLeg.haltHours)} ঘণ্টা</span> (<span className="font-mono font-bold text-emerald-800">{toBengaliDigits(activeLeg.stayDays)} দিন</span>)
                              </div>
                            ) : taDaJourneys.length > 1 ? (
                              <div className="text-[10.5px] text-slate-700 bg-slate-100 border border-slate-300 rounded px-2.5 py-1">
                                প্রত্যাবর্তন ধাপ: {activeLeg.fromPlace} ত্যাগের সাথে সাথে গন্তব্যে অবস্থানের DA সময় গণনা বন্ধ হয় (প্রত্যাবর্তনের DA ০ দিন; প্রয়োজনে ম্যানুয়ালি দিন/ঘণ্টা যোগ করা যাবে)।
                              </div>
                            ) : null}

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <div className="sm:col-span-3">
                                <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">
                                  অবস্থান/অনুপস্থিতির মোট ঘণ্টা (Hours):
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  step="0.5"
                                  value={activeLeg.haltHours}
                                  onChange={(e) => {
                                    const h = Math.max(0, Number(e.target.value) || 0);
                                    const r137 = calculateRule137DaDays(h);
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) =>
                                        i === safeActiveIdx
                                          ? {
                                              ...item,
                                              haltHours: h,
                                              stayDays: r137.totalDaDays,
                                              isManualStayOverride: true,
                                            }
                                          : item
                                      )
                                    );
                                  }}
                                  className="w-full p-1.5 border border-emerald-300 rounded bg-white font-mono font-bold text-xs"
                                />
                              </div>

                              <div className="sm:col-span-4 pt-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTaDaJourneys((prev) =>
                                      recalculateJourneyStayDurations(
                                        prev.map((item, i) =>
                                          i === safeActiveIdx ? { ...item, isManualStayOverride: false } : item
                                        )
                                      )
                                    );
                                  }}
                                  className="w-full px-2.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-[10.5px] font-bold cursor-pointer"
                                  title="গন্তব্যে উপস্থিত সময় হতে পরবর্তী ধাপে ঐ স্থান ত্যাগের সময় পর্যন্ত স্বয়ংক্রিয় ঘণ্টা ও দিন হিসাব করুন"
                                >
                                  {nextLegForActive
                                    ? `গন্তব্য অবস্থান হতে স্বয়ংক্রিয় হিসাব (ধাপ #${toBengaliDigits(safeActiveIdx + 1)}→#${toBengaliDigits(safeActiveIdx + 2)})`
                                    : 'স্বয়ংক্রিয় ঘণ্টা ও দিন পুনরায় হিসাব'}
                                </button>
                              </div>

                              <div className="sm:col-span-5 text-[10px] text-slate-600 leading-tight">
                                রুল ১৩৭(১): ≤৬ ঘঃ = ০, &gt;৬ থেকে ≤১২ ঘঃ = ০.৫, &gt;১২ থেকে ২৪ ঘঃ = ১ দিন (অবশিষ্ট অংশ একই হারে)।
                              </div>
                            </div>

                            {/* Rule 137(2): Free Supply Reductions */}
                            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-emerald-200/80 text-[10.5px]">
                              <span className="font-bold text-slate-800">
                                রুল ১৩৭(২) সরকারি ফ্রী সুবিধা (হার কর্তন):
                              </span>
                              <label className="flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded border border-emerald-200">
                                <input
                                  type="checkbox"
                                  checked={activeLeg.freeMessing}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) =>
                                        i === safeActiveIdx ? { ...item, freeMessing: checked } : item
                                      )
                                    );
                                  }}
                                />
                                <span>ফ্রী মেসিং (-৪৫%)</span>
                              </label>
                              <label className="flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded border border-emerald-200">
                                <input
                                  type="checkbox"
                                  checked={activeLeg.freeAccommodation}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) =>
                                        i === safeActiveIdx ? { ...item, freeAccommodation: checked } : item
                                      )
                                    );
                                  }}
                                />
                                <span>ফ্রী বাসস্থান (-৩০%)</span>
                              </label>
                              <label className="flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded border border-emerald-200">
                                <input
                                  type="checkbox"
                                  checked={activeLeg.freeConveyance}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setTaDaJourneys((prev) =>
                                      prev.map((item, i) =>
                                        i === safeActiveIdx ? { ...item, freeConveyance: checked } : item
                                      )
                                    );
                                  }}
                                />
                                <span>ফ্রী যানবাহন (-২৫%)</span>
                              </label>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
              )}

              {/* Bilingual Spouse & Family Info (Always editable or for Permanent Transfer) */}
              <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-3">
                <div className="font-bold text-amber-950">
                  {taDaDutyType === 'স্থায়ী'
                    ? 'স্থায়ী বদলি: স্ত্রী ও পরিবারের বিস্তারিত (বাংলা ও ইংরেজি) ও মালামাল ভাতা'
                    : 'পরিবারের তথ্য (স্ত্রী/স্বামীর নাম বাংলা ও ইংরেজিতে - ফরম কলাম ক)'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      স্ত্রীর/স্বামীর নাম (বাংলা):
                    </label>
                    <input
                      type="text"
                      value={taDaSpouseText}
                      onChange={(e) => setTaDaSpouseText(e.target.value)}
                      placeholder="যেমন: মোসাঃ ফাতেমা আক্তার"
                      className="w-full p-2 border rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Spouse Name (English):
                    </label>
                    <input
                      type="text"
                      value={taDaSpouseEnText}
                      onChange={(e) => setTaDaSpouseEnText(e.target.value)}
                      placeholder="e.g. Mst. Fatema Akter"
                      className="w-full p-2 border rounded bg-white"
                    />
                  </div>
                </div>

                {taDaDutyType === 'স্থায়ী' && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="flex items-center gap-2 bg-white p-2 rounded border cursor-pointer">
                        <input
                          type="checkbox"
                          checked={taDaIsWithFamily}
                          onChange={(e) => setTaDaIsWithFamily(e.target.checked)}
                        />
                        <span className="font-semibold">
                          সপরিবার ভ্রমণ ও পারিবারিক মালামাল পরিবহন
                        </span>
                      </label>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          মোট ভ্রমণকারী (নিজ + পরিবার, সর্বোচ্চ ৪):
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={taDaFamilyCount}
                          onChange={(e) => setTaDaFamilyCount(Math.min(4, Math.max(1, Number(e.target.value))))}
                          className="w-full p-2 border rounded bg-white font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          মালামাল দূরত্ব কি.মি. (ফাঁকা রাখলে যাত্রার মোট দূরত্ব):
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={taDaPersonalEffectDistOverride}
                          onChange={(e) => setTaDaPersonalEffectDistOverride(e.target.value)}
                          placeholder={String(computedTaDa.personalEffectDistanceKm || 0)}
                          className="w-full p-2 border rounded bg-white font-mono font-bold"
                        />
                      </div>
                    </div>

                    <div className="p-2.5 bg-white border border-amber-300 rounded-lg text-[11.5px] space-y-1">
                      <div className="font-bold text-amber-950">
                        পারিবারিক মালামাল পরিবহন ভাতা হিসাব (বা সে ফ গ - ১৭১৫ লাইনে যেভাবে প্রদর্শিত হবে):
                      </div>
                      <div className="text-slate-800 leading-relaxed">
                        {formatPersonalEffectFormulaBn({
                          fromPlace: computedTaDa.personalEffectFromPlace || taDaJourneys[0]?.fromPlace || 'ময়মনসিংহ',
                          toPlace: computedTaDa.personalEffectToPlace || taDaJourneys[taDaJourneys.length - 1]?.toPlace || 'ঢাকা',
                          distanceKm: computedTaDa.personalEffectDistanceKm || 0,
                          perKmRate: computedTaDa.personalEffectRatePerKm || 0,
                          fixedAmount: computedTaDa.personalEffectFixedAmount || 0,
                          isWithFamily: taDaIsWithFamily,
                        })}------------------------------------------------={' '}
                        <strong>৳ {formatTakaBn((computedTaDa.personalEffectFixedAmount || 0) + (computedTaDa.personalEffectDistanceAmount || 0))}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Advance Deduction, Declarations & Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="font-bold text-slate-900">৪। অগ্রিম গ্রহণ ও প্রমাণপত্র ঘোষণা</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10.5px] text-slate-600 mb-1">অগ্রিম (টাকা)</label>
                      <input
                        type="number"
                        min={0}
                        value={taDaAdvanceAmount}
                        onChange={(e) => setTaDaAdvanceAmount(Number(e.target.value) || 0)}
                        className="w-full p-1.5 border rounded font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-600 mb-1">
                        কোন জাহাজ/ঘাঁটি হতে অগ্রিম গ্রহণ
                      </label>
                      <input
                        type="text"
                        list="ta-da-advance-units-list"
                        value={taDaAdvanceTakenFrom}
                        onChange={(e) => setTaDaAdvanceTakenFrom(e.target.value)}
                        placeholder="যেমন: বানৌজা নির্ভীক / বানৌজা ঈসা খান"
                        className="w-full p-1.5 border rounded text-xs"
                      />
                      <datalist id="ta-da-advance-units-list">
                        {Array.from(
                          new Set(units.map((u) => u.split('(')[0].trim()).filter(Boolean))
                        ).map((u) => (
                          <option key={u} value={u} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-600 mb-1">ভাউচার নং</label>
                      <input
                        type="text"
                        value={taDaAdvanceVoucherNo}
                        onChange={(e) => setTaDaAdvanceVoucherNo(e.target.value)}
                        placeholder="২৫"
                        className="w-full p-1.5 border rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-600 mb-1">ভাউচার তারিখ</label>
                      <input
                        type="date"
                        value={taDaAdvanceVoucherDate}
                        onChange={(e) => setTaDaAdvanceVoucherDate(e.target.value)}
                        className="w-full p-1.5 border rounded font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="block text-[10.5px] text-slate-600 mb-1">প্রমাণপত্র ১: ভ্রমণের মাধ্যম</label>
                      <select
                        value={taDaDeclarationMode}
                        onChange={(e) => setTaDaDeclarationMode(e.target.value as 'air' | 'road')}
                        className="w-full p-1.5 border rounded bg-white"
                      >
                        <option value="air">বিমানযোগে ভ্রমণ করেছি</option>
                        <option value="road">সড়ক/রেল/নৌপথে ভ্রমণ করেছি</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-1.5 p-2 bg-slate-50 border rounded cursor-pointer mt-4">
                      <input
                        type="checkbox"
                        checked={taDaFreeFacility}
                        onChange={(e) => setTaDaFreeFacility(e.target.checked)}
                      />
                      <span className="text-[10.5px]">সরকারি ফ্রী বাসস্থান/খাবার পেয়েছি</span>
                    </label>
                  </div>
                </div>

                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 space-y-1.5">
                  <div className="font-bold text-emerald-950 border-b border-emerald-200 pb-1.5">
                    সর্বমোট দাবি সারসংক্ষেপ (বা সে ফ গ - ১৭১৫)
                  </div>
                  <div className="flex justify-between">
                    <span>মোট ভ্রমণ ভাতা (TA):</span>
                    <span className="font-mono font-bold">৳ {formatTakaBn(computedTaDa.totalClaimedTa)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>মোট দৈনিক ভাতা (DA):</span>
                    <span className="font-mono font-bold">৳ {formatTakaBn(computedTaDa.totalClaimedDa)}</span>
                  </div>
                  {taDaDutyType === 'স্থায়ী' && (
                    <div className="flex justify-between">
                      <span>মালামাল পরিবহন ভাতা:</span>
                      <span className="font-mono font-bold">
                        ৳ {formatTakaBn((computedTaDa.personalEffectFixedAmount || 0) + (computedTaDa.personalEffectDistanceAmount || 0))}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-emerald-200 font-bold text-slate-900">
                    <span>মোট সামনে আনা হলো (Gross Total):</span>
                    <span className="font-mono">৳ {formatTakaBn(computedTaDa.grossTotalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700 gap-2">
                    <span>
                      বাদ অগ্রিম (Advance)
                      {computedTaDa.advanceTakenFrom ? ` · ${computedTaDa.advanceTakenFrom}` : ''}:
                    </span>
                    <span className="font-mono shrink-0">- ৳ {formatTakaBn(computedTaDa.advanceTakenAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t-2 border-emerald-400 text-sm font-extrabold text-emerald-950">
                    <span>মোট পাওনা (Net Payable):</span>
                    <span className="font-mono">৳ {formatTakaBn(computedTaDa.netPayableAmount)}</span>
                  </div>
                  <div className="text-[11px] text-emerald-900 font-semibold pt-1">
                    কথায়: ({computedTaDa.netPayableWordsBn})
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* General Justification */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            {t.justificationLabel}
          </label>
          <textarea
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-md text-xs bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            placeholder={
              language === 'bn'
                ? 'আবেদনের সুনির্দিষ্ট কারণ বা নৌ সদর দপ্তরের নির্দেশনা উল্লেখ করুন...'
                : 'Specify reasons or reference orders...'
            }
          />
        </div>

        {/* Real Document Attachments Section */}
        <DocumentAttachmentInput
          attachedDocs={attachedFiles}
          attachedFilesData={attachedFilesData}
          onChange={(docs, files) => {
            setAttachedFiles(docs);
            setAttachedFilesData(files);
          }}
          helperText={
            language === 'bn'
              ? 'আবেদনের স্বপক্ষে প্রয়োজনীয় প্রমাণক, আবেদনপত্র, সনদপত্র বা আদেশের কপি (PDF বা ছবি) সংযুক্ত করুন।'
              : 'Upload supporting proof, documents, certificates or orders.'
          }
        />

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-slate-300 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {t.cancelBtn}
          </button>

          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-semibold text-xs rounded-md shadow-sm transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-amber-300" />
            {category === 'ta_da'
              ? 'টিএ/ডিএ ফরম (বা সে ফ গ - ১৭১৫) সংরক্ষণ ও প্রিন্ট করুন'
              : t.submitApplicationBtn}
          </button>
        </div>
      </form>

      {/* Live Preview Modal for TA/DA Form BN-1715 */}
      {showTaDaPreview && (
        <TaDaFormDocumentView
          onClose={() => setShowTaDaPreview(false)}
          application={{
            id: 'preview_ta_da',
            trackingNumber: 'BN-TADA-PREVIEW',
            applicant: {
              id: currentUser.id,
              pNo: currentUser.pNo,
              nameBn: currentUser.nameBn,
              nameEn: currentUser.nameEn,
              rankBn: currentUser.rankBn || currentUser.rank,
              rankEn: currentUser.rankEn || currentUser.rank,
              type: personnelType,
              branchBn: currentUser.branchBn || 'সাধারণ সার্ভিস',
              branchEn: currentUser.branchEn || 'General Service',
              currentUnitBn: currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
              currentUnitEn: currentUser.baseUnitBn || 'BNS NIRBHIK',
              appointmentBn: currentUser.appointmentBn || '',
              phone: currentUser.phone || '',
              email: currentUser.email || '',
              photoUrl: currentUser.photoUrl || '',
              signatureUrl: currentUser.signatureUrl || '',
              payGrade: getGradeInfo(taDaGradeNum).labelBn,
              payGradeNum: taDaGradeNum,
              basicPay: taDaBasicPay,
              payScale: getGradeInfo(taDaGradeNum).payScale,
              bankName: taDaBankName,
              bankAccountNo: taDaBankAccountNo,
              spouseName: taDaSpouseText.trim() || currentUser.spouseName,
              spouseNameEn: taDaSpouseEnText.trim() || currentUser.spouseNameEn,
            },
            applicantPhotoUrl: currentUser.photoUrl || '',
            category: 'ta_da',
            titleBn: `ভ্রমণ ভাতা ও দৈনিক ভাতা দাবি (${taDaDutyType})`,
            titleEn: `TA/DA Claim Form BN-1715 (${taDaDutyType})`,
            submissionDate: new Date().toISOString().split('T')[0],
            status: 'submitted',
            urgency,
            targetFinalAuthority,
            details: {
              justificationBn:
                justification ||
                `বা সে ফ গ - ১৭১৫ অনুযায়ী ${taDaDutyType} সামরিক কার্যের ভ্রমণ ও দৈনিক ভাতা দাবি।`,
              taDa: computedTaDa,
            },
            approvalChain: [],
          }}
        />
      )}
    </div>
  );
};
