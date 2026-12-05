import React, { useMemo, useState } from 'react';
import {
  Application,
  OfficialGenformDocument,
  TaDaClaimDetails,
  TaDaJourneyLeg,
  UserRoleProfile,
} from '../types/navy';
import {
  GRADE_DEFINITIONS,
  JSI_PAY_DIRECTIVE_LABEL_BN,
  JSI_01_2026_RANK_PRESETS,
  inferJsiBasicPayFromUser,
  getGradeInfo,
  formatTakaBn,
  toBengaliDigits,
  numberToBengaliWords,
} from '../utils/taDaPolicyHelper';
import { formatDateDMY } from '../utils/dateHelper';
import { matchesGenformApplicant } from '../utils/genformGenerator';
import { getSavedNavyUnits } from '../utils/navyUnits';
import { TaDaFormDocumentView } from './TaDaFormDocumentView';
import {
  Calculator,
  Eye,
  Plus,
  Trash2,
  Save,
  UserCog,
  Receipt,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

interface ManualTaDaCalculatorProps {
  currentUser: UserRoleProfile;
  genforms: OfficialGenformDocument[];
  onSubmit: (app: Application) => void;
  onCancel: () => void;
}

interface ManualJourneyStrip {
  id: string;
  fromPlace: string;
  fromTime: string;
  fromDate: string;
  toPlace: string;
  toTime: string;
  toDate: string;
  mode: 'air' | 'road' | 'rail' | 'launch';
  modeLabel: string;
}

interface ManualLineDraft {
  id: string;
  formulaText: string;
  amount: number;
  helperQty: number;
  helperRate: number;
  helperMultiplier: number;
  helperFixed: number;
}

const MODE_LABELS: Record<'air' | 'road' | 'rail' | 'launch', string> = {
  air: 'বিমানযোগে',
  road: 'সড়কপথে',
  rail: 'রেলযোগে',
  launch: 'লঞ্চ/স্টিমারযোগে',
};

const PRESET_MODE_OPTIONS = [
  'সড়কপথে',
  'বিমানযোগে',
  'রেলযোগে',
  'লঞ্চ/স্টিমারযোগে',
  'নিজস্ব গাড়ি',
  'সরকারি পরিবহন',
];

export const ManualTaDaCalculator: React.FC<ManualTaDaCalculatorProps> = ({
  currentUser,
  genforms,
  onSubmit,
  onCancel,
}) => {
  const inferredJsiPay = inferJsiBasicPayFromUser(
    currentUser.type === 'officer' ? 'officer' : 'sailor',
    currentUser.rankBn || currentUser.rank,
    currentUser.payGradeNum
  );
  const defaultGradeNum =
    currentUser.payGradeNum || inferredJsiPay.gradeNum || (currentUser.type === 'officer' ? 8 : 14);
  const initialGradeInfo = getGradeInfo(defaultGradeNum);

  const todayIso = new Date().toISOString().split('T')[0];

  // Optional custom member info override (allows preparing manual bill for self or another member)
  const [useCustomMember, setUseCustomMember] = useState(false);
  const [customPNo, setCustomPNo] = useState(currentUser.pNo);
  const [customRankBn, setCustomRankBn] = useState(
    currentUser.rankBn || currentUser.rank
  );
  const [customNameBn, setCustomNameBn] = useState(currentUser.nameBn);
  const [customAppointmentBn, setCustomAppointmentBn] = useState(
    currentUser.appointmentBn || 'অতিরিক্ত'
  );
  const [customUnitBn, setCustomUnitBn] = useState(
    currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক'
  );

  // Core Form Header Metadata
  const [dutyType, setDutyType] = useState<'অস্থায়ী' | 'স্থায়ী'>('অস্থায়ী');
  const [formation, setFormation] = useState('বানৌজা নির্ভীক');
  const [fiscalYear, setFiscalYear] = useState('২০২৫-২০২৬');
  const [budgetCode, setBudgetCode] = useState('৩২৪৪১০১');
  const [budgetCategoryLabel, setBudgetCategoryLabel] = useState<string>(
    currentUser.type === 'officer' ? 'অফিসার' : 'নাবিক'
  );
  const [prpRule, setPrpRule] = useState('১২৫ (বি)');
  const [gradeNum, setGradeNum] = useState<number>(defaultGradeNum);
  const [basicPay, setBasicPay] = useState<number>(
    Number(String(currentUser.basicPay || '').replace(/[^0-9]/g, '')) ||
      inferredJsiPay.basicPay ||
      initialGradeInfo.defaultBasicPay
  );
  const [bankName, setBankName] = useState(
    currentUser.bankName || 'সোনালী ব্যাংক পিএলসি'
  );
  const [bankAccountNo, setBankAccountNo] = useState(
    currentUser.bankAccountNo || ''
  );
  const [travelersCount, setTravelersCount] = useState<number>(1);
  const [familyMembersCount, setFamilyMembersCount] = useState<number>(1);
  const [spouseNameText, setSpouseNameText] = useState(
    currentUser.spouseName || ''
  );
  const [spouseNameEnText, setSpouseNameEnText] = useState(
    currentUser.spouseNameEn || ''
  );

  // Authority Letters
  const [authorityLetters, setAuthorityLetters] = useState<string[]>([
    'সাঃ তথ্য নং - ০/৫৬৩ তাং ০১-০১-২০২৬',
  ]);
  const [selectedGenformImportId, setSelectedGenformImportId] = useState('');

  // Compact Horizontal Journey Strips (matches attached Form PDF Page 1 & 2)
  const [journeyStrips, setJourneyStrips] = useState<ManualJourneyStrip[]>([
    {
      id: 'mleg_1',
      fromPlace: 'চট্টগ্রাম',
      fromTime: '১৫০০',
      fromDate: todayIso,
      toPlace: 'ঢাকা',
      toTime: '২১০০',
      toDate: todayIso,
      mode: defaultGradeNum <= 5 ? 'air' : 'road',
      modeLabel: defaultGradeNum <= 5 ? 'বিমানযোগে' : 'সড়কপথে',
    },
    {
      id: 'mleg_2',
      fromPlace: 'ঢাকা',
      fromTime: '১৮০০',
      fromDate: todayIso,
      toPlace: 'চট্টগ্রাম',
      toTime: '২২৩০',
      toDate: todayIso,
      mode: defaultGradeNum <= 5 ? 'air' : 'road',
      modeLabel: defaultGradeNum <= 5 ? 'বিমানযোগে' : 'সড়কপথে',
    },
  ]);

  // Manual Calculation Lines (Column 10 Formula + Column 11 Taka)
  const [lineItems, setLineItems] = useState<ManualLineDraft[]>([
    {
      id: 'mline_1',
      formulaText:
        'অস্থায়ী কর্তব্যে চট্টগ্রাম হতে ঢাকা পর্যন্ত ২৬৫ কিঃ মিঃ সড়কপথে যাওয়া ও আসায় প্রতি কিঃ মিঃ টাকা ৪.৫০ হারে প্রাপ্য (২৬৫×৪.৫০ ×২)',
      amount: 2385,
      helperQty: 265,
      helperRate: 4.5,
      helperMultiplier: 2,
      helperFixed: 0,
    },
    {
      id: 'mline_2',
      formulaText:
        '১৫২১০০ অক্টোবর ২০২৬ হতে ১৮২০০০ অক্টোবর ২০২৬ পর্যন্ত ৩ দিন ঢাকা অবস্থানের জন্য দৈনিক ভাতা প্রাপ্য (৬০০.০০×৩)',
      amount: 1800,
      helperQty: 3,
      helperRate: 600,
      helperMultiplier: 1,
      helperFixed: 0,
    },
  ]);

  // Advance & Declaration
  const [advanceTakenAmount, setAdvanceTakenAmount] = useState<number>(0);
  const [advanceTakenFrom, setAdvanceTakenFrom] = useState('');
  const [advanceVoucherNo, setAdvanceVoucherNo] = useState('');
  const [advanceVoucherDate, setAdvanceVoucherDate] = useState(todayIso);
  const [declarationMode, setDeclarationMode] = useState<'air' | 'road'>(
    defaultGradeNum <= 5 ? 'air' : 'road'
  );
  const [freeFacilityProvided, setFreeFacilityProvided] = useState(false);

  const navyUnits = useMemo(
    () =>
      Array.from(
        new Set(getSavedNavyUnits().map((u) => u.split('(')[0].trim()).filter(Boolean))
      ),
    []
  );

  // শুধুমাত্র আবেদনকারীর নিজ নামে ইস্যুকৃত জেনফর্ম (বাঃ নৌঃ ২৩৮) ফিল্টার (যৌথ জেনফর্ম সহ)
  const targetApplicantPNo = (useCustomMember ? customPNo : currentUser.pNo).trim();
  const targetApplicantNameBn = (useCustomMember ? customNameBn : currentUser.nameBn).trim();
  const targetApplicantNameEn = useCustomMember ? '' : (currentUser.nameEn || '').trim();

  const applicantGenforms = useMemo(() => {
    return genforms.filter((gf) =>
      matchesGenformApplicant(gf, targetApplicantPNo, targetApplicantNameBn, targetApplicantNameEn)
    );
  }, [genforms, targetApplicantPNo, targetApplicantNameBn, targetApplicantNameEn]);

  // Preview Modal
  const [showPreview, setShowPreview] = useState(false);

  const selectedGradeInfo = useMemo(() => getGradeInfo(gradeNum), [gradeNum]);

  const grossTotal = useMemo(
    () =>
      Number(
        lineItems
          .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
          .toFixed(2)
      ),
    [lineItems]
  );

  const netPayable = useMemo(
    () =>
      Math.max(
        0,
        Number((grossTotal - (Number(advanceTakenAmount) || 0)).toFixed(2))
      ),
    [grossTotal, advanceTakenAmount]
  );

  const netWordsBn = useMemo(
    () => numberToBengaliWords(Math.round(netPayable)),
    [netPayable]
  );

  // Authority helpers
  const handleAddAuthority = () => {
    setAuthorityLetters((prev) => [...prev, '']);
  };

  const handleUpdateAuthority = (idx: number, val: string) => {
    setAuthorityLetters((prev) => prev.map((a, i) => (i === idx ? val : a)));
  };

  const handleRemoveAuthority = (idx: number) => {
    if (authorityLetters.length <= 1) return;
    setAuthorityLetters((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleImportGenform = (gId: string) => {
    setSelectedGenformImportId(gId);
    const found = applicantGenforms.find((g) => g.id === gId);
    if (!found) return;
    const formatted = `সাঃ তথ্য নং - ${found.genformSlNo} তাং ${toBengaliDigits(
      formatDateDMY(found.signDate)
    )}`;
    setAuthorityLetters((prev) => {
      if (prev.length === 1 && !prev[0].trim()) return [formatted];
      if (prev.includes(formatted)) return prev;
      return [...prev, formatted];
    });
  };

  // Journey Strip helpers (adds only compact single-line horizontal strip)
  const handleAddJourneyStrip = () => {
    const last = journeyStrips[journeyStrips.length - 1];
    setJourneyStrips((prev) => [
      ...prev,
      {
        id: `mleg_${Date.now()}_${prev.length}`,
        fromPlace: last ? last.toPlace : 'ঢাকা',
        fromTime: '০৯০০',
        fromDate: last ? last.toDate : todayIso,
        toPlace: last ? last.fromPlace : 'চট্টগ্রাম',
        toTime: '১৬০০',
        toDate: last ? last.toDate : todayIso,
        mode: last ? last.mode : 'road',
        modeLabel: last ? last.modeLabel : 'সড়কপথে',
      },
    ]);
  };

  const handleUpdateJourneyStrip = (
    idx: number,
    patch: Partial<ManualJourneyStrip>
  ) => {
    setJourneyStrips((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  };

  const handleRemoveJourneyStrip = (idx: number) => {
    if (journeyStrips.length <= 1) return;
    setJourneyStrips((prev) => prev.filter((_, i) => i !== idx));
  };

  // Manual Line Item helpers
  const addPresetLine = (
    preset: 'roundtrip_ta' | 'single_ta' | 'da' | 'personal_effect' | 'blank'
  ) => {
    const leg1 = journeyStrips[0];
    const fromP = leg1?.fromPlace || 'চট্টগ্রাম';
    const toP = leg1?.toPlace || 'ঢাকা';
    const modeBn = leg1?.modeLabel || 'সড়কপথে';

    let formulaText = '';
    let amount = 0;
    let helperQty = 0;
    let helperRate = 0;
    let helperMultiplier = 1;
    let helperFixed = 0;

    if (preset === 'roundtrip_ta') {
      helperQty = 200;
      helperRate = 4.5;
      helperMultiplier = 2;
      amount = Number((helperQty * helperRate * helperMultiplier).toFixed(2));
      formulaText = `অস্থায়ী কর্তব্যে ${fromP} হতে ${toP} পর্যন্ত ${toBengaliDigits(
        helperQty
      )} কিঃ মিঃ ${modeBn} যাওয়া ও আসায় প্রতি কিঃ মিঃ টাকা ${formatTakaBn(
        helperRate
      )} হারে প্রাপ্য (${toBengaliDigits(helperQty)}×${formatTakaBn(
        helperRate
      )} ×২)`;
    } else if (preset === 'single_ta') {
      helperQty = 150;
      helperRate = 4.5;
      helperMultiplier = 1;
      amount = Number((helperQty * helperRate).toFixed(2));
      formulaText = `${
        dutyType === 'স্থায়ী' ? 'স্থায়ী বদলিজনিত' : 'অস্থায়ী কর্তব্যে'
      } ${fromP} হতে ${toP} পর্যন্ত ${toBengaliDigits(
        helperQty
      )} কিঃ মিঃ ${modeBn} গমন প্রতি কিঃ মিঃ টাকা ${formatTakaBn(
        helperRate
      )} হারে প্রাপ্য (${toBengaliDigits(helperQty)}×${formatTakaBn(
        helperRate
      )} ×১)`;
    } else if (preset === 'da') {
      helperQty = 2;
      helperRate = selectedGradeInfo.baseDaRate || 600;
      helperMultiplier = 1;
      amount = Number((helperQty * helperRate).toFixed(2));
      formulaText = `... হতে ... পর্যন্ত ${toBengaliDigits(
        helperQty
      )} দিন ${toP} অবস্থানের জন্য দৈনিক ভাতা প্রাপ্য (${formatTakaBn(
        helperRate
      )}×${toBengaliDigits(helperQty)})`;
    } else if (preset === 'personal_effect') {
      helperQty = 130;
      helperRate = 20;
      helperMultiplier = 1;
      helperFixed = 2000;
      amount = helperFixed + helperQty * helperRate;
      formulaText = `স্থায়ী বদলীর জন্য ময়মনসিংহ হইতে ঢাকা পর্যন্ত ১৩০ কিঃ মিঃ পারিবারিক মালামাল পরিবহনের জন্য পরিবহন খরচ প্রতি কিঃ মিঃ টাকা ২০.০০ হারে ২,০০০.০০ + (১৩০×২০.০০)`;
    } else {
      formulaText = '';
      amount = 0;
    }

    setLineItems((prev) => [
      ...prev,
      {
        id: `mline_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        formulaText,
        amount,
        helperQty,
        helperRate,
        helperMultiplier,
        helperFixed,
      },
    ]);
  };

  const updateLineItem = (idx: number, patch: Partial<ManualLineDraft>) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const applyLineHelperCalc = (idx: number) => {
    setLineItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const calculated = Number(
          (
            (Number(item.helperFixed) || 0) +
            (Number(item.helperQty) || 0) *
              (Number(item.helperRate) || 0) *
              (Number(item.helperMultiplier) || 1)
          ).toFixed(2)
        );
        return { ...item, amount: calculated };
      })
    );
  };

  const removeLineItem = (idx: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const buildApplicationObject = (): Application => {
    const trackingNumber = `BN-MTA-2026-${currentUser.pNo.slice(-3)}${Math.floor(
      100 + Math.random() * 900
    )}`;

    const mappedLegs: TaDaJourneyLeg[] = journeyStrips.map((s) => ({
      id: s.id,
      fromPlace: s.fromPlace,
      fromTime: s.fromTime,
      fromDate: s.fromDate,
      toPlace: s.toPlace,
      toTime: s.toTime,
      toDate: s.toDate,
      mode: s.mode,
      modeLabel: s.modeLabel,
      distanceKm: 0,
      stayDays: 0,
      isExpensiveCity: false,
      ratePerKm: 0,
      daRatePerDay: 0,
      taAmount: 0,
      daAmount: 0,
      formEDeduction: 0,
      totalAmount: 0,
    }));

    const claimDetails: TaDaClaimDetails = {
      dutyType,
      formation: formation.trim() || 'বানৌজা নির্ভীক',
      fiscalYear: fiscalYear.trim() || '২০২৫-২০২৬',
      budgetCode: budgetCode.trim() || '৩২৪৪১০১',
      budgetCategoryLabel:
        budgetCategoryLabel.trim() ||
        (currentUser.type === 'officer' ? 'অফিসার' : 'নাবিক'),
      prpRule: prpRule.trim() || '১২৫ (বি)',
      authorityLetters: authorityLetters.filter((a) => a.trim().length > 0),
      journeys: mappedLegs,
      payGradeNum: gradeNum,
      basicPay,
      bankAccountInfo: bankAccountNo
        ? `${bankName} - ${bankAccountNo}`
        : bankName,
      isWithFamily: dutyType === 'স্থায়ী' && familyMembersCount > 1,
      familyMembersCount,
      travelersCount,
      spouseNameText,
      spouseNameEnText,
      advanceTakenAmount,
      advanceTakenFrom: advanceTakenFrom.trim(),
      advanceVoucherNo,
      advanceVoucherDate,
      declarationMode,
      freeFacilityProvided,
      isManualMode: true,
      manualLineItems: lineItems.map((l) => ({
        id: l.id,
        formulaText: l.formulaText.trim() || 'ম্যানুয়াল ভ্রমণ/দৈনিক ভাতা দাবি',
        amount: Number(l.amount) || 0,
      })),
      customApplicantOverride: useCustomMember
        ? {
            pNo: customPNo.trim(),
            rankBn: customRankBn.trim(),
            nameBn: customNameBn.trim(),
            appointmentBn: customAppointmentBn.trim(),
            unitBn: customUnitBn.trim(),
          }
        : undefined,
      totalClaimedTa: grossTotal,
      totalClaimedDa: 0,
      grossTotalAmount: grossTotal,
      netPayableAmount: netPayable,
      netPayableWordsBn: netWordsBn,
    };

    const effectiveName = useCustomMember
      ? customNameBn.trim() || currentUser.nameBn
      : currentUser.nameBn;
    const effectivePNo = useCustomMember
      ? customPNo.trim() || currentUser.pNo
      : currentUser.pNo;
    const effectiveRank = useCustomMember
      ? customRankBn.trim() || currentUser.rankBn || currentUser.rank
      : currentUser.rankBn || currentUser.rank;
    const effectiveUnit = useCustomMember
      ? customUnitBn.trim() || currentUser.baseUnitBn
      : currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক';

    return {
      id: `app_mta_${Date.now()}`,
      trackingNumber,
      applicant: {
        id: `personnel_${currentUser.pNo}`,
        pNo: currentUser.pNo,
        nameBn: currentUser.nameBn,
        nameEn: currentUser.nameEn,
        rankBn: currentUser.rankBn || currentUser.rank,
        rankEn: currentUser.rankEn || currentUser.rank,
        type: currentUser.type || 'sailor',
        branchBn: currentUser.branchBn || 'সাধারণ সার্ভিস',
        branchEn: currentUser.branchEn || 'General Service',
        currentUnitBn: effectiveUnit,
        currentUnitEn: effectiveUnit,
        appointmentBn: useCustomMember
          ? customAppointmentBn
          : currentUser.appointmentBn || '',
        phone: currentUser.phone || '',
        email: currentUser.email || '',
        photoUrl: currentUser.photoUrl,
        signatureUrl: currentUser.signatureUrl,
        spouseName: spouseNameText || currentUser.spouseName,
        spouseNameEn: spouseNameEnText || currentUser.spouseNameEn,
        payGrade: selectedGradeInfo.labelBn,
        payGradeNum: gradeNum,
        basicPay,
        payScale: selectedGradeInfo.payScale,
        bankName,
        bankAccountNo,
      },
      applicantPhotoUrl: currentUser.photoUrl,
      category: 'ta_da',
      titleBn: `ম্যানুয়াল TA/DA বিল (${effectiveRank} ${effectiveName} · ${effectivePNo} · ৳ ${formatTakaBn(
        grossTotal
      )})`,
      titleEn: `Manual TA/DA Claim BN-1715 (${dutyType})`,
      submissionDate: todayIso,
      status: 'approved',
      urgency: 'routine',
      details: {
        justificationBn: `বা সে ফ গ - ১৭১৫ ম্যানুয়াল ক্যালকুলেশন (${dutyType}) অনুযায়ী প্রস্তুতকৃত।`,
        taDa: claimDetails,
      },
      approvalChain: [],
    };
  };

  const handleSaveAndPrint = (e: React.FormEvent) => {
    e.preventDefault();
    const built = buildApplicationObject();
    onSubmit(built);
  };

  const previewApp = useMemo(
    () => buildApplicationObject(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      useCustomMember,
      customPNo,
      customRankBn,
      customNameBn,
      customAppointmentBn,
      customUnitBn,
      dutyType,
      formation,
      fiscalYear,
      budgetCode,
      budgetCategoryLabel,
      prpRule,
      gradeNum,
      basicPay,
      bankName,
      bankAccountNo,
      travelersCount,
      familyMembersCount,
      spouseNameText,
      spouseNameEnText,
      authorityLetters,
      journeyStrips,
      lineItems,
      advanceTakenAmount,
      advanceTakenFrom,
      advanceVoucherNo,
      advanceVoucherDate,
      declarationMode,
      freeFacilityProvided,
      grossTotal,
      netPayable,
      netWordsBn,
    ]
  );

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300 shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-base text-amber-300">
              সম্পূর্ণ ম্যানুয়াল TA/DA ক্যালকুলেশন ও ফরম জেনারেটর (বা সে ফ গ - ১৭১৫)
            </h2>
            <p className="text-[11px] text-slate-300">
              নিজস্ব সূত্র, দূরত্ব, দৈনিক ভাতা বা মালামালের হিসাব সম্পূর্ণ ম্যানুয়ালি লিখে লিগ্যাল ল্যান্ডস্কেপ (২ পৃষ্ঠায়) প্রিন্ট ও ডাউনলোড করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            প্রিভিউ ও প্রিন্ট (১৭১৫)
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
          >
            ফিরে যান
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveAndPrint} className="p-5 sm:p-6 space-y-6 text-xs">
        {/* Optional Custom Member Identity Override */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <UserCog className="w-4 h-4 text-blue-900" />
              <span>দাবিদারের পরিচয় ও ইউনিট (বা সে ফ গ - ১৭১৫ শীর্ষ অংশ)</span>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-blue-900 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
              <input
                type="checkbox"
                checked={useCustomMember}
                onChange={(e) => setUseCustomMember(e.target.checked)}
                className="accent-blue-900"
              />
              <span>অন্য সদস্যের বা কাস্টম নাম/পি.নং/পদবি বসান</span>
            </label>
          </div>

          {useCustomMember ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">পি.নং / ও.নং</label>
                <input
                  type="text"
                  value={customPNo}
                  onChange={(e) => setCustomPNo(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">পদবি (বাংলা)</label>
                <input
                  type="text"
                  value={customRankBn}
                  onChange={(e) => setCustomRankBn(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">নাম (বাংলা)</label>
                <input
                  type="text"
                  value={customNameBn}
                  onChange={(e) => setCustomNameBn(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">নিয়োগ / দায়িত্ব</label>
                <input
                  type="text"
                  value={customAppointmentBn}
                  onChange={(e) => setCustomAppointmentBn(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">জাহাজ / ঘাঁটি</label>
                <input
                  type="text"
                  value={customUnitBn}
                  onChange={(e) => setCustomUnitBn(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-slate-600 flex flex-wrap gap-4 bg-white px-3 py-2 rounded-lg border border-slate-200">
              <span><strong>নাম:</strong> {currentUser.nameBn}</span>
              <span><strong>পদবি:</strong> {currentUser.rankBn || currentUser.rank}</span>
              <span><strong>পি/ও নং:</strong> {currentUser.pNo}</span>
              <span><strong>ইউনিট:</strong> {currentUser.baseUnitBn}</span>
            </div>
          )}
        </div>

        {/* Section 1: Form Header & Pay Metadata */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="font-bold text-slate-900 border-b border-slate-200 pb-2 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-blue-900" />
            <span>১। মৌলিক তথ্য, বাজেট কোড ও পে-গ্রেড বিবরণ</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">কর্তব্যের ধরন:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['অস্থায়ী', 'স্থায়ী'] as const).map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setDutyType(dt)}
                    className={`py-2 px-3 rounded-lg border font-bold cursor-pointer ${
                      dutyType === dt
                        ? 'bg-blue-900 text-white border-blue-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    {dt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">ফর্মেশন / কমান্ড:</label>
              <input
                type="text"
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">অর্থ বছর:</label>
              <input
                type="text"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">বাজেট কোড ও শ্রেণি (অফিসার/নাবিক):</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={budgetCode}
                  onChange={(e) => setBudgetCode(e.target.value)}
                  placeholder="৩২৪৪১০১"
                  className="w-1/2 p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
                />
                <input
                  type="text"
                  list="manual-tada-budget-category-list"
                  value={budgetCategoryLabel}
                  onChange={(e) => setBudgetCategoryLabel(e.target.value)}
                  placeholder="অফিসার / নাবিক"
                  className="w-1/2 p-2 border border-slate-300 rounded-lg bg-white font-bold"
                  title="অফিসার অথবা নাবিক নির্বাচন বা ম্যানুয়ালি লিখুন"
                />
                <datalist id="manual-tada-budget-category-list">
                  <option value="অফিসার" />
                  <option value="নাবিক" />
                </datalist>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 bg-blue-50/70 border border-blue-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-blue-950">
                বেতন কাঠামো: {JSI_PAY_DIRECTIVE_LABEL_BN}
              </span>
              <select
                value=""
                onChange={(e) => {
                  const preset = JSI_01_2026_RANK_PRESETS.find((p) => p.id === e.target.value);
                  if (preset) {
                    setGradeNum(preset.gradeNum);
                    setBasicPay(preset.basicPay);
                  }
                }}
                className="px-2.5 py-1 border border-blue-300 rounded bg-white text-[11px] font-semibold text-blue-950"
              >
                <option value="">পদবি অনুযায়ী জেএসআই ০১/২০২৬ মূল বেতন নির্বাচন করুন...</option>
                {JSI_01_2026_RANK_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.labelBn} — ৳ {toBengaliDigits(p.basicPay.toLocaleString('en-IN'))}/-
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">জাতীয় পে-গ্রেড (জেএসআই ০১/২০২৬):</label>
              <select
                value={gradeNum}
                onChange={(e) => {
                  const nextGrade = Number(e.target.value);
                  setGradeNum(nextGrade);
                  setBasicPay(getGradeInfo(nextGrade).defaultBasicPay);
                }}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                {GRADE_DEFINITIONS.map((g) => (
                  <option key={g.gradeNum} value={g.gradeNum}>
                    {g.labelBn} ({g.payScale})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">মূল বেতন (টাকা):</label>
              <input
                type="number"
                value={basicPay}
                onChange={(e) => setBasicPay(Number(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">পি.আর.পি / বিধি:</label>
              <input
                type="text"
                value={prpRule}
                onChange={(e) => setPrpRule(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">ব্যাংক হিসাব নং:</label>
              <input
                type="text"
                value={bankAccountNo}
                onChange={(e) => setBankAccountNo(e.target.value)}
                placeholder="হিসাব নম্বর লিখুন"
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">ব্যাংকের নাম ও শাখা:</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">সদস্য সংখ্যা (জন):</label>
              <input
                type="number"
                min={1}
                value={dutyType === 'স্থায়ী' ? familyMembersCount : travelersCount}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  if (dutyType === 'স্থায়ী') setFamilyMembersCount(val);
                  else setTravelersCount(val);
                }}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">স্ত্রীর/স্বামীর নাম (বাংলা):</label>
              <input
                type="text"
                value={spouseNameText}
                onChange={(e) => setSpouseNameText(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">স্ত্রীর/স্বামীর নাম (ইংরেজি):</label>
              <input
                type="text"
                value={spouseNameEnText}
                onChange={(e) => setSpouseNameEnText(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Authority Letters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-900">২। ভ্রমণের প্রাধিকার / সাধারণ তথ্য নম্বরসমূহ</span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedGenformImportId}
                disabled={applicantGenforms.length === 0}
                onChange={(e) => handleImportGenform(e.target.value)}
                className="p-1.5 border border-blue-200 rounded-lg bg-blue-50 text-blue-950 font-semibold text-[11px] disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                <option value="">
                  {applicantGenforms.length > 0
                    ? `নিজ নামে জারিকৃত জেনফর্ম ২৩৮ যুক্ত করুন (${toBengaliDigits(applicantGenforms.length)}টি)...`
                    : `আবেদনকারীর নামে কোনো জেনফর্ম ২৩৮ পাওয়া যায়নি`}
                </option>
                {applicantGenforms.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.genformSlNo} · {formatDateDMY(g.signDate)} ({g.nameBn || g.nameEn})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddAuthority}
                className="px-2.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> প্রাধিকার যোগ
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {authorityLetters.map((auth, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="font-bold text-slate-500 w-6 text-right">
                  {toBengaliDigits(idx + 1)}।
                </span>
                <input
                  type="text"
                  value={auth}
                  onChange={(e) => handleUpdateAuthority(idx, e.target.value)}
                  placeholder="যেমনঃ সাঃ তথ্য নং - ০/৫৬৩ তাং ০১-০১-২০২৬"
                  className="flex-1 p-2 border border-slate-300 rounded-lg bg-white"
                />
                {authorityLetters.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveAuthority(idx)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Compact Horizontal Journey Movement Strips (Form Sample Page 1 & 2) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <span className="font-bold text-slate-900 block">
                ৩। ভ্রমণের ধাপসমূহ (গমনাগমনের বিবরণ · ফরম নমুনা ১ ও ২ নং পৃষ্ঠা অনুযায়ী)
              </span>
              <span className="text-[11px] text-slate-500">
                হইতে স্থান, ত্যাগের সময় ও তারিখ, পর্যন্ত স্থান, উপস্থিত সময় ও তারিখ এবং কি যোগে যাত্রা (যেমন: বিমানযোগে/সড়কপথে)
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddJourneyStrip}
              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> ভ্রমণের বিবরণ আরও যোগ করুন
            </button>
          </div>

          <div className="space-y-2.5">
            {journeyStrips.map((leg, idx) => (
              <div
                key={leg.id}
                className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span>ধাপ #{toBengaliDigits(idx + 1)}</span>
                  {journeyStrips.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveJourneyStrip(idx)}
                      className="text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> মুছুন
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 items-end">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">হইতে স্থান</label>
                    <input
                      type="text"
                      value={leg.fromPlace}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { fromPlace: e.target.value })
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">ত্যাগের সময়</label>
                    <input
                      type="text"
                      value={leg.fromTime}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { fromTime: e.target.value })
                      }
                      placeholder="১৫০০"
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">হইতে তারিখ</label>
                    <input
                      type="date"
                      value={leg.fromDate}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { fromDate: e.target.value })
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">পর্যন্ত স্থান</label>
                    <input
                      type="text"
                      value={leg.toPlace}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { toPlace: e.target.value })
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">উপস্থিত সময়</label>
                    <input
                      type="text"
                      value={leg.toTime}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { toTime: e.target.value })
                      }
                      placeholder="২১০০"
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">পর্যন্ত তারিখ</label>
                    <input
                      type="date"
                      value={leg.toDate}
                      onChange={(e) =>
                        handleUpdateJourneyStrip(idx, { toDate: e.target.value })
                      }
                      className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-blue-900 mb-0.5">
                      কি যোগে যাত্রা (সিলেক্ট/লিখুন)
                    </label>
                    <div className="space-y-1">
                      <select
                        value={
                          PRESET_MODE_OPTIONS.includes(leg.modeLabel)
                            ? leg.modeLabel
                            : '__custom__'
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === '__custom__') return;
                          const inferredMode: 'air' | 'road' | 'rail' | 'launch' =
                            v.includes('বিমান')
                              ? 'air'
                              : v.includes('রেল')
                              ? 'rail'
                              : v.includes('লঞ্চ')
                              ? 'launch'
                              : 'road';
                          handleUpdateJourneyStrip(idx, {
                            mode: inferredMode,
                            modeLabel: v,
                          });
                        }}
                        className="w-full p-1 border border-slate-300 rounded bg-white text-[11px]"
                      >
                        {PRESET_MODE_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                        <option value="__custom__">নিজ হাতে লিখুন...</option>
                      </select>
                      <input
                        type="text"
                        value={leg.modeLabel}
                        onChange={(e) =>
                          handleUpdateJourneyStrip(idx, { modeLabel: e.target.value })
                        }
                        placeholder="যেমন: বিমানযোগে / সড়কপথে"
                        className="w-full p-1 border border-blue-200 rounded bg-white text-[11px] font-semibold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Manual Calculation Lines Builder (Column 10 Formula + Column 11 Taka) */}
        <div className="bg-teal-50/40 border-2 border-teal-300 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 pb-2.5">
            <div>
              <h3 className="font-extrabold text-sm text-teal-950 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-700" />
                ৪। ম্যানুয়াল ভ্রমণ/দৈনিক ভাতা ও মালামালের হিসাব লাইনসমূহ (কলাম ১০ ও ১১)
              </h3>
              <p className="text-[11px] text-teal-800">
                প্রতিটি লাইনে কলাম-১০ এ প্রদর্শিত বাংলা হিসাবের বিবরণ এবং কলাম-১১ এ প্রাপ্য টাকা সম্পূর্ণ নিজের মতো লিখুন বা ক্যালকুলেটর দিয়ে গুণ করুন
              </p>
            </div>
          </div>

          {/* Preset Template Buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addPresetLine('roundtrip_ta')}
              className="px-2.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold text-[11px] cursor-pointer"
            >
              + অস্থায়ী যাওয়া ও আসা (×২)
            </button>
            <button
              type="button"
              onClick={() => addPresetLine('single_ta')}
              className="px-2.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg font-bold text-[11px] cursor-pointer"
            >
              + একমুখী গমন (×১)
            </button>
            <button
              type="button"
              onClick={() => addPresetLine('da')}
              className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-[11px] cursor-pointer"
            >
              + দৈনিক ভাতা (DA)
            </button>
            <button
              type="button"
              onClick={() => addPresetLine('personal_effect')}
              className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
            >
              + স্থায়ী পারিবারিক মালামাল
            </button>
            <button
              type="button"
              onClick={() => addPresetLine('blank')}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg font-bold text-[11px] cursor-pointer"
            >
              + খালি লাইন যোগ
            </button>
          </div>

          <div className="space-y-3">
            {lineItems.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white border border-teal-200 rounded-xl p-3 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-950">
                    হিসাব লাইন #{toBengaliDigits(idx + 1)}
                  </span>
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      className="text-rose-600 hover:bg-rose-50 px-2 py-0.5 rounded font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> লাইন মুছুন
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  <div className="lg:col-span-9 space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      ফরম কলাম-১০ এ প্রদর্শিত হিসাবের সম্পূর্ণ বিবরণ:
                    </label>
                    <textarea
                      rows={2}
                      value={item.formulaText}
                      onChange={(e) =>
                        updateLineItem(idx, { formulaText: e.target.value })
                      }
                      placeholder="হিসাবের বাংলা বিবরণ লিখুন..."
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs leading-relaxed"
                    />
                  </div>

                  <div className="lg:col-span-3 space-y-1">
                    <label className="block text-[11px] font-bold text-emerald-900">
                      প্রাপ্য টাকা (কলাম-১১ সরাসরি এন্ট্রি):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={item.amount}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          amount: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full p-2 border-2 border-emerald-400 rounded-lg bg-emerald-50/40 font-mono font-extrabold text-sm text-emerald-950 text-right"
                    />
                  </div>
                </div>

                {/* Inline Mini-Multiplier Calculator Helper */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-bold text-slate-600">সহায়ক হিসাব:</span>
                  <label className="flex items-center gap-1">
                    <span>ফিক্সড:</span>
                    <input
                      type="number"
                      value={item.helperFixed}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          helperFixed: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-20 p-1 border border-slate-300 rounded bg-white font-mono text-right"
                    />
                  </label>
                  <span>+ (</span>
                  <label className="flex items-center gap-1">
                    <span>কি.মি/দিন:</span>
                    <input
                      type="number"
                      step="0.5"
                      value={item.helperQty}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          helperQty: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-20 p-1 border border-slate-300 rounded bg-white font-mono text-right"
                    />
                  </label>
                  <span>×</span>
                  <label className="flex items-center gap-1">
                    <span>হার (৳):</span>
                    <input
                      type="number"
                      step="0.25"
                      value={item.helperRate}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          helperRate: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-20 p-1 border border-slate-300 rounded bg-white font-mono text-right"
                    />
                  </label>
                  <span>×</span>
                  <label className="flex items-center gap-1">
                    <span>গুণক:</span>
                    <input
                      type="number"
                      step="1"
                      value={item.helperMultiplier}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          helperMultiplier: parseFloat(e.target.value) || 1,
                        })
                      }
                      className="w-14 p-1 border border-slate-300 rounded bg-white font-mono text-center"
                    />
                  </label>
                  <span>)</span>
                  <button
                    type="button"
                    onClick={() => applyLineHelperCalc(idx)}
                    className="ml-auto px-2.5 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded font-bold cursor-pointer"
                  >
                    গুণফল টাকায় বসান (৳{' '}
                    {formatTakaBn(
                      (item.helperFixed || 0) +
                        (item.helperQty || 0) *
                          (item.helperRate || 0) *
                          (item.helperMultiplier || 1)
                    )}
                    )
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Advance, Declaration & Grand Summary */}
        <div className="bg-slate-900 text-white rounded-xl p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                অগ্রিম গ্রহণ (যদি থাকে - টাকা):
              </label>
              <input
                type="number"
                value={advanceTakenAmount}
                onChange={(e) =>
                  setAdvanceTakenAmount(parseFloat(e.target.value) || 0)
                }
                className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                কোন জাহাজ/ঘাঁটি হতে অগ্রিম গ্রহণ:
              </label>
              <input
                type="text"
                list="manual-tada-advance-units-list"
                value={advanceTakenFrom}
                onChange={(e) => setAdvanceTakenFrom(e.target.value)}
                placeholder="যেমন: বানৌজা নির্ভীক / বানৌজা ঈসা খান"
                className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder:text-slate-400"
              />
              <datalist id="manual-tada-advance-units-list">
                {navyUnits.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                অগ্রিম ভাউচার নং:
              </label>
              <input
                type="text"
                value={advanceVoucherNo}
                onChange={(e) => setAdvanceVoucherNo(e.target.value)}
                className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                ভাউচার তারিখ:
              </label>
              <input
                type="date"
                value={advanceVoucherDate}
                onChange={(e) => setAdvanceVoucherDate(e.target.value)}
                className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                ঘোষণাপত্র ভ্রমণ মাধ্যম:
              </label>
              <select
                value={declarationMode}
                onChange={(e) =>
                  setDeclarationMode(e.target.value as 'air' | 'road')
                }
                className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
              >
                <option value="road">সড়কপথে ভ্রমণ</option>
                <option value="air">বিমানযোগে ভ্রমণ</option>
              </select>
            </div>

            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={freeFacilityProvided}
                  onChange={(e) => setFreeFacilityProvided(e.target.checked)}
                  className="accent-amber-400"
                />
                <span>সরকারি বিনামূল্যে যানবাহন / থাকা-খাওয়া সুবিধা গ্রহণ করা হয়েছে (টিক না দিলে পায় নাই)</span>
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-300">
                সর্বমোট দাবি:{' '}
                <span className="font-mono font-bold text-white">
                  ৳ {formatTakaBn(grossTotal)}
                </span>{' '}
                · অগ্রিম বাদ
                {advanceTakenFrom.trim() ? ` (${advanceTakenFrom.trim()})` : ''}:{' '}
                <span className="font-mono font-bold text-rose-300">
                  ৳ {formatTakaBn(advanceTakenAmount)}
                </span>
              </div>
              <div className="text-base font-extrabold text-amber-300 font-mono">
                নিট প্রাপ্য টাকা: ৳ {formatTakaBn(netPayable)}
              </div>
              <div className="text-[11px] text-emerald-300">
                কথায়: {netWordsBn}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                তাৎক্ষণিক প্রিভিউ ও প্রিন্ট
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <CheckCircle2 className="w-4 h-4" />
                সংরক্ষণ ও প্রিন্ট করুন
              </button>
            </div>
          </div>
        </div>
      </form>

      {showPreview && (
        <TaDaFormDocumentView
          application={previewApp}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
};
