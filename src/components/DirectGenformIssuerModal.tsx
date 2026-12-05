import React, { useState, useMemo, useEffect } from 'react';
import {
  ApplicationCategory,
  GenformGroupMember,
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import {
  X,
  Stamp,
  Users,
  Search,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Eye,
  Edit3,
  CheckCircle2,
  UserCheck,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  calculateNextGenformSerial,
  getAnnualCycle,
  toBengaliDigits,
} from '../utils/genformGenerator';
import { formatDateDMY } from '../utils/dateHelper';
import { SignatureUploadInput } from './SignatureUploadInput';
import { GenformDocumentView } from './GenformDocumentView';
import { ALL_SAILOR_RANKS_FLAT, OFFICIAL_OFFICER_RANKS } from '../data/navyRanks';

interface DirectGenformIssuerModalProps {
  accounts: UserRoleProfile[];
  existingGenforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  initialSelectAll?: boolean;
  initialIssuanceMode?: 'joint' | 'individual';
  initialTargetScope?: 'sailor' | 'officer' | 'all';
  onIssueGenforms: (docs: OfficialGenformDocument[]) => void;
  onClose: () => void;
}

interface DirectPreset {
  id: string;
  labelBn: string;
  category: ApplicationCategory;
  categoryTitleBn: string;
  officerParagraphs: string[];
  sailorParagraphs: string[];
  mlrStatus?: 'none' | 'granted' | 'cancelled';
}

const DIRECT_GENFORM_PRESETS: DirectPreset[] = [
  {
    id: 'joining_transfer',
    labelBn: 'যোগদান / বদলি আদেশ',
    category: 'transfer',
    categoryTitleBn: 'বদলি ও যোগদান সংক্রান্ত সাধারণ তথ্য',
    officerParagraphs: [
      'Transferred to BNS NIRVIK and Joined.',
      'Granted Messing & Living Ration (MLR) as per Naval Regulations.',
    ],
    sailorParagraphs: [
      'বাঃ নৌঃ জাঃ নির্ভীক-এ বদলি সূত্রে যোগদান করিলেন।',
      'নৌবাহিনীর প্রচলিত বিধি মোতাবেক ভাতা ও রেশন প্রাপ্য হইবেন।',
    ],
    mlrStatus: 'none',
  },
  {
    id: 'ty_duty',
    labelBn: 'অস্থায়ী কর্তব্য (TAD)',
    category: 'transfer',
    categoryTitleBn: 'অস্থায়ী কর্তব্য (Temporary Duty)',
    officerParagraphs: [
      'Proceeded on Temporary Duty (TAD) to Naval Headquarters, Dhaka.',
      'TA/DA admissible as per existing Naval Regulations.',
    ],
    sailorParagraphs: [
      'দাপ্তরিক ও প্রশাসনিক কাজে অস্থায়ী কর্তব্যে (TAD) গমণ করিলেন।',
      'বিধি মোতাবেক টিএ/ডিএ প্রাপ্য হইবেন।',
    ],
    mlrStatus: 'none',
  },
  {
    id: 'leave_order',
    labelBn: 'ছুটি মঞ্জুরি',
    category: 'leave',
    categoryTitleBn: 'অর্জিত / সুবিধাজনক ছুটি মঞ্জুরি',
    officerParagraphs: [
      'Granted Privilege Leave (PL) with permission to leave the station.',
      'To report back on completion of leave.',
    ],
    sailorParagraphs: [
      'সুবিধাজনক ছুটি (Privilege Leave) মঞ্জুর করা হইল এবং স্টেশন ত্যাগের অনুমতি প্রদান করা হইল।',
      'ছুটি শেষে যথাসময়ে অত্র জাহাজে/ঘাঁটিতে যোগদান করিবেন।',
    ],
    mlrStatus: 'none',
  },
  {
    id: 'mlr_grant',
    labelBn: 'রসদ ভাতা (MLR) মঞ্জুর',
    category: 'other',
    categoryTitleBn: 'রসদ ভাতা (MLR) মঞ্জুর',
    officerParagraphs: ['Granted Messing & Living Ration (MLR).'],
    sailorParagraphs: ['রসদ ভাতা মঞ্জুর করা হইল'],
    mlrStatus: 'granted',
  },
  {
    id: 'mlr_cancel',
    labelBn: 'রসদ ভাতা (MLR) বাতিল',
    category: 'other',
    categoryTitleBn: 'রসদ ভাতা (MLR) বাতিল',
    officerParagraphs: ['Cancelled Messing & Living Ration (MLR).'],
    sailorParagraphs: ['রসদ ভাতা বাতিল করা হইল'],
    mlrStatus: 'cancelled',
  },
  {
    id: 'admin_misc',
    labelBn: 'প্রশাসনিক / বিবিধ আদেশ',
    category: 'other',
    categoryTitleBn: 'প্রশাসনিক সাধারণ তথ্য (Misc Order)',
    officerParagraphs: [
      'Administrative order promulgated in accordance with Naval Headquarters directive.',
    ],
    sailorParagraphs: [
      'নৌ সদর দপ্তর ও জাহাজ/ঘাঁটি কর্তৃপক্ষের নির্দেশক্রমে প্রয়োজনীয় প্রশাসনিক আদেশ জারি করা হইল।',
    ],
    mlrStatus: 'none',
  },
];

const CATEGORY_TITLES_BN: Record<ApplicationCategory, string> = {
  transfer: 'বদলি / অস্থায়ী কর্তব্য সাধারণ তথ্য',
  temporary_transfer: 'অস্থায়ী বদলি সাধারণ তথ্য',
  leave: 'ছুটি মঞ্জুরি সংক্রান্ত সাধারণ তথ্য',
  marriage: 'বিবাহ ও পারিবারিক ভাতা সাধারণ তথ্য',
  education: 'শিক্ষা সহায়ক ভাতা সাধারণ তথ্য',
  retirement: 'অবসর / এলপিআর সাধারণ তথ্য',
  ta_da: 'ভ্রমণ ও দৈনিক ভাতা (TA/DA) সাধারণ তথ্য',
  clothing: 'সরকারি ক্লোথিং সংক্রান্ত তথ্য',
  other: 'প্রশাসনিক সাধারণ তথ্য (বাঃ নৌঃ ২৩৮)',
};

const getLocalTodayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const DirectGenformIssuerModal: React.FC<DirectGenformIssuerModalProps> = ({
  accounts,
  existingGenforms,
  currentUser,
  initialSelectAll = false,
  initialIssuanceMode = 'joint',
  initialTargetScope,
  onIssueGenforms,
  onClose,
}) => {
  const todayIso = getLocalTodayIso();
  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const canSwitchScope = isAdmin || currentUser.role === 'genform_cell';

  const initialScope: 'sailor' | 'officer' | 'all' =
    currentUser.role === 'genform_cell_officers'
      ? 'officer'
      : currentUser.role === 'genform_cell_sailors'
      ? 'sailor'
      : initialTargetScope || 'sailor';

  const [targetScope, setTargetScope] = useState<'sailor' | 'officer' | 'all'>(initialScope);
  const [roleFilter, setRoleFilter] = useState<'all_members' | 'applicants_only'>('all_members');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPNos, setSelectedPNos] = useState<string[]>(() => {
    if (!initialSelectAll) return [];
    return accounts
      .filter((acc) => {
        if (acc.role === 'admin' || acc.pNo.toLowerCase() === 'admin') return false;
        const resolvedType =
          acc.type ||
          (acc.role === 'applicant_sailor' || acc.role === 'genform_cell_sailors'
            ? 'sailor'
            : 'officer');
        if (initialScope === 'sailor' && resolvedType !== 'sailor') return false;
        if (initialScope === 'officer' && resolvedType !== 'officer') return false;
        return true;
      })
      .map((a) => a.pNo);
  });
  const [issuanceMode, setIssuanceMode] = useState<'joint' | 'individual'>(initialIssuanceMode);

  // Document metadata & content state
  const [selectedPresetId, setSelectedPresetId] = useState<string>('joining_transfer');
  const [category, setCategory] = useState<ApplicationCategory>('transfer');
  const [categoryTitleBn, setCategoryTitleBn] = useState<string>(
    DIRECT_GENFORM_PRESETS[0].categoryTitleBn
  );
  const [mlrStatus, setMlrStatus] = useState<'none' | 'granted' | 'cancelled'>('none');
  const [paragraphs, setParagraphs] = useState<string[]>(
    initialScope === 'officer'
      ? DIRECT_GENFORM_PRESETS[0].officerParagraphs
      : DIRECT_GENFORM_PRESETS[0].sailorParagraphs
  );
  const [newParagraph, setNewParagraph] = useState('');

  const [signDateIso, setSignDateIso] = useState<string>(todayIso);
  const [effectiveDateIso, setEffectiveDateIso] = useState<string>(todayIso);
  const [timeType, setTimeType] = useState<'সকাল' | 'বিকাল'>('বিকাল');
  const [shipOrBaseBn, setShipOrBaseBn] = useState<string>(
    currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক'
  );
  const [signatoryName, setSignatoryName] = useState<string>(
    currentUser.nameBn || 'মোঃ শরিফুল হক খান'
  );
  const [signatoryRank, setSignatoryRank] = useState<string>(
    currentUser.rankBn || currentUser.rank || 'লেঃ কমান্ডার বিএন'
  );
  const [signatoryRole, setSignatoryRole] = useState<string>(
    currentUser.role === 'genform_cell_officers'
      ? 'জেনফর্ম ইস্যু কর্মকর্তা (কর্মকর্তা শাখা)'
      : currentUser.role === 'genform_cell_sailors'
      ? 'জেনফর্ম ইস্যু সেল (নাবিক শাখা)'
      : 'অধিনায়কের পক্ষে / জেনফর্ম ইস্যু কর্মকর্তা'
  );
  const [signatureImageUrl, setSignatureImageUrl] = useState<string>(
    currentUser.signatureUrl || ''
  );

  const [serialOverride, setSerialOverride] = useState<string>('');
  const [isManualSerial, setIsManualSerial] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [validationError, setValidationError] = useState<string>('');

  const targetSignYear = useMemo(() => {
    const yr = parseInt((signDateIso || '').slice(0, 4), 10);
    return Number.isNaN(yr) ? new Date().getFullYear() : yr;
  }, [signDateIso]);

  // Personnel candidates filtered by role access (search-independent so selections persist across searches)
  const scopeMatchedPersonnel = useMemo(() => {
    return accounts
      .filter((acc) => {
        if (acc.role === 'admin' || acc.pNo.toLowerCase() === 'admin') return false;
        const resolvedType =
          acc.type ||
          (acc.role === 'applicant_sailor' || acc.role === 'genform_cell_sailors'
            ? 'sailor'
            : 'officer');
        if (targetScope === 'sailor' && resolvedType !== 'sailor') return false;
        if (targetScope === 'officer' && resolvedType !== 'officer') return false;
        if (roleFilter === 'applicants_only') {
          if (acc.role !== 'applicant_officer' && acc.role !== 'applicant_sailor') {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const aIsApp = a.role === 'applicant_officer' || a.role === 'applicant_sailor' ? 0 : 1;
        const bIsApp = b.role === 'applicant_officer' || b.role === 'applicant_sailor' ? 0 : 1;
        if (aIsApp !== bIsApp) return aIsApp - bIsApp;
        return (a.pNo || '').localeCompare(b.pNo || '', undefined, { numeric: true });
      });
  }, [accounts, targetScope, roleFilter]);

  const eligiblePersonnel = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return scopeMatchedPersonnel;
    return scopeMatchedPersonnel.filter(
      (acc) =>
        acc.pNo.toLowerCase().includes(q) ||
        (acc.nameBn || '').toLowerCase().includes(q) ||
        (acc.nameEn || '').toLowerCase().includes(q) ||
        (acc.rank || '').toLowerCase().includes(q) ||
        (acc.rankBn || '').toLowerCase().includes(q) ||
        (acc.baseUnitBn || '').toLowerCase().includes(q)
    );
  }, [scopeMatchedPersonnel, searchTerm]);

  const selectedPersonnel = useMemo(() => {
    const set = new Set(selectedPNos.map((p) => p.toLowerCase()));
    return scopeMatchedPersonnel.filter((p) => set.has(p.pNo.toLowerCase()));
  }, [scopeMatchedPersonnel, selectedPNos]);

  // Determine effective document prefix type based on selected personnel or current tab
  const effectiveDocType: 'officer' | 'sailor' = useMemo(() => {
    if (selectedPersonnel.length > 0) {
      return selectedPersonnel.every((p) => p.type === 'officer') ? 'officer' : 'sailor';
    }
    return targetScope === 'officer' ? 'officer' : 'sailor';
  }, [selectedPersonnel, targetScope]);

  const autoSerialInfo = useMemo(
    () => calculateNextGenformSerial(effectiveDocType, existingGenforms, targetSignYear),
    [effectiveDocType, existingGenforms, targetSignYear]
  );

  const activeSerialNo = isManualSerial
    ? serialOverride.trim() || autoSerialInfo.serial
    : autoSerialInfo.serial;

  useEffect(() => {
    if (!isManualSerial) {
      setSerialOverride(autoSerialInfo.serial);
    }
  }, [autoSerialInfo.serial, isManualSerial]);

  const handleScopeChange = (nextScope: 'sailor' | 'officer' | 'all') => {
    if (!canSwitchScope) return;
    setTargetScope(nextScope);
    setSelectedPNos([]);
    setIsManualSerial(false);
    const preset = DIRECT_GENFORM_PRESETS.find((p) => p.id === selectedPresetId);
    if (preset) {
      setParagraphs(
        nextScope === 'officer' ? preset.officerParagraphs : preset.sailorParagraphs
      );
    }
  };

  const handleApplyPreset = (preset: DirectPreset) => {
    setSelectedPresetId(preset.id);
    setCategory(preset.category);
    setCategoryTitleBn(preset.categoryTitleBn);
    setMlrStatus(preset.mlrStatus || 'none');
    const useOfficerText = effectiveDocType === 'officer';
    setParagraphs(
      useOfficerText ? [...preset.officerParagraphs] : [...preset.sailorParagraphs]
    );
  };

  const toggleSelectPerson = (pNo: string) => {
    setValidationError('');
    setSelectedPNos((prev) =>
      prev.includes(pNo) ? prev.filter((item) => item !== pNo) : [...prev, pNo]
    );
  };

  const handleSelectAllFiltered = () => {
    setValidationError('');
    setSelectedPNos(eligiblePersonnel.map((p) => p.pNo));
  };

  const handleClearSelection = () => {
    setSelectedPNos([]);
  };

  const handleAddParagraph = () => {
    const trimmed = newParagraph.trim();
    if (!trimmed) return;
    setParagraphs((prev) => [...prev, trimmed]);
    setNewParagraph('');
  };

  const handleUpdateParagraph = (idx: number, val: string) => {
    setParagraphs((prev) => prev.map((p, i) => (i === idx ? val : p)));
  };

  const handleRemoveParagraph = (idx: number) => {
    setParagraphs((prev) => prev.filter((_, i) => i !== idx));
  };

  const buildDocumentsToIssue = (): OfficialGenformDocument[] => {
    if (selectedPersonnel.length === 0) return [];
    const cleanParagraphs = paragraphs.map((p) => p.trim()).filter(Boolean);
    const activePreset = DIRECT_GENFORM_PRESETS.find((p) => p.id === selectedPresetId);

    const cycle = getAnnualCycle(targetSignYear);
    const amPm = timeType === 'সকাল' ? 'AM' : 'PM';
    const signDateValue = signDateIso || todayIso;

    if (issuanceMode === 'joint' || selectedPersonnel.length === 1) {
      const officerGroup = selectedPersonnel.filter((p) => p.type === 'officer');
      const sailorGroup = selectedPersonnel.filter((p) => p.type !== 'officer');
      const branchGroups = [
        ...(officerGroup.length > 0
          ? [{ isOff: true, list: officerGroup }]
          : []),
        ...(sailorGroup.length > 0
          ? [{ isOff: false, list: sailorGroup }]
          : []),
      ];

      const isMixedBothBranches = officerGroup.length > 0 && sailorGroup.length > 0;
      const workingList = [...existingGenforms];

      return branchGroups.map(({ isOff, list }, gIdx) => {
        const lead = list[0];
        const manualTrim = isManualSerial ? serialOverride.trim() : '';
        const manualMatchesBranch =
          manualTrim &&
          ((isOff && manualTrim.startsWith('O/')) || (!isOff && !manualTrim.startsWith('O/')));

        const slNo = manualMatchesBranch
          ? manualTrim
          : calculateNextGenformSerial(
              isOff ? 'officer' : 'sailor',
              workingList,
              targetSignYear
            ).serial;

        const prefixType: 'O/' | 'নৌ/' = isOff ? 'O/' : 'নৌ/';
        const effDmy = formatDateDMY(effectiveDateIso, !isOff) || effectiveDateIso;

        // When both Officers & Sailors are selected together in "All" scope and user used a preset,
        // ensure Officer Genform gets English paragraphs & Sailor Genform gets Bengali paragraphs.
        let groupParagraphs = cleanParagraphs;
        if (isMixedBothBranches && activePreset) {
          const matchesSailorPreset =
            JSON.stringify(cleanParagraphs) === JSON.stringify(activePreset.sailorParagraphs);
          const matchesOfficerPreset =
            JSON.stringify(cleanParagraphs) === JSON.stringify(activePreset.officerParagraphs);
          if (isOff && matchesSailorPreset) {
            groupParagraphs = [...activePreset.officerParagraphs];
          } else if (!isOff && matchesOfficerPreset) {
            groupParagraphs = [...activePreset.sailorParagraphs];
          }
        }
        const finalParagraphs =
          groupParagraphs.length > 0
            ? groupParagraphs
            : [
                isOff
                  ? 'Administrative order promulgated as directed.'
                  : 'প্রশাসনিক আদেশ জারি করা হইল।',
              ];

        const groupMembers: GenformGroupMember[] = list.map((p) => ({
          pNo: p.pNo,
          nameBn: p.nameBn || p.nameEn || '',
          nameEn: p.nameEn || p.nameBn || '',
          rankBn: p.rankBn || p.rank || '',
          rankEn: p.rankEn || p.rank || '',
        }));

        const isMulti = list.length > 1;
        const leadRankOfficer = lead.rankEn
          ? lead.rankEn.includes('BN')
            ? lead.rankEn
            : `${lead.rankEn}, BN`
          : lead.rank || 'Officer BN';

        const jointDoc: OfficialGenformDocument = {
          id: `gf_direct_${Date.now()}_${gIdx}_${Math.random().toString(36).slice(2, 6)}`,
          formNoBn: 'বাঃ নৌঃ - ২৩৮',
          formRefBn: 'এফ (পিএ)-২৩',
          pNo: lead.pNo,
          nameEn: (lead.nameEn || lead.nameBn).toUpperCase(),
          nameBn: lead.nameBn || lead.nameEn,
          genformSlNo: slNo,
          prefixType,
          rankWithDecorations: isOff
            ? leadRankOfficer
            : lead.rankBn || lead.rank || 'নাবিক',
          paragraphs: finalParagraphs,
          timeType,
          effectiveDateTime: `${amPm} ${effDmy}`,
          signatoryName: signatoryName.trim() || 'মোঃ শরিফুল হক খান',
          signatoryRank: signatoryRank.trim() || 'লেঃ কমান্ডার বিএন',
          signatoryRole: signatoryRole.trim() || 'জেনফর্ম ইস্যু কর্মকর্তা',
          signatureImageUrl: signatureImageUrl || undefined,
          shipOrBaseBn:
            (shipOrBaseBn || lead.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক').split('(')[0].trim(),
          signDate: signDateValue,
          annualCycle: isOff ? cycle.cycleEn : cycle.cycleBn,
          annualCycleYear: targetSignYear,
          groupMembers,
          category,
          categoryTitleBn: isMulti
            ? `${categoryTitleBn || CATEGORY_TITLES_BN[category]} (${toBengaliDigits(
                list.length
              )} জন যৌথ)`
            : categoryTitleBn || CATEGORY_TITLES_BN[category],
          publishedAt: new Date().toISOString(),
          mlrStatus: mlrStatus !== 'none' ? mlrStatus : undefined,
          mlrEffectiveDate: mlrStatus !== 'none' ? effectiveDateIso : undefined,
        };

        workingList.unshift(jointDoc);
        return jointDoc;
      });
    }

    // Individual sequential Genforms for each selected member
    const workingList = [...existingGenforms];
    const docs: OfficialGenformDocument[] = [];
    const finalIndividualParagraphs =
      cleanParagraphs.length > 0
        ? cleanParagraphs
        : [
            effectiveDocType === 'officer'
              ? 'Administrative order promulgated as directed.'
              : 'প্রশাসনিক আদেশ জারি করা হইল।',
          ];

    selectedPersonnel.forEach((person, index) => {
      const personIsOfficer = person.type === 'officer';
      const personEffDmy = formatDateDMY(effectiveDateIso, !personIsOfficer) || effectiveDateIso;
      let slNo = '';

      if (index === 0 && isManualSerial && serialOverride.trim()) {
        slNo = serialOverride.trim();
      } else {
        slNo = calculateNextGenformSerial(
          personIsOfficer ? 'officer' : 'sailor',
          workingList,
          targetSignYear
        ).serial;
      }

      const prefixType: 'O/' | 'নৌ/' = slNo.startsWith('O/')
        ? 'O/'
        : personIsOfficer
        ? 'O/'
        : 'নৌ/';

      const doc: OfficialGenformDocument = {
        id: `gf_direct_${person.pNo}_${Date.now()}_${index}`,
        formNoBn: 'বাঃ নৌঃ - ২৩৮',
        formRefBn: 'এফ (পিএ)-২৩',
        pNo: person.pNo,
        nameEn: (person.nameEn || person.nameBn).toUpperCase(),
        nameBn: person.nameBn || person.nameEn,
        genformSlNo: slNo,
        prefixType,
        rankWithDecorations: personIsOfficer
          ? person.rankEn || person.rank || 'Officer BN'
          : person.rankBn || person.rank || 'নাবিক',
        groupMembers: [
          {
            pNo: person.pNo,
            nameBn: person.nameBn || person.nameEn || '',
            nameEn: person.nameEn || person.nameBn || '',
            rankBn: person.rankBn || person.rank || '',
            rankEn: person.rankEn || person.rank || '',
          },
        ],
        paragraphs: finalIndividualParagraphs,
        timeType,
        effectiveDateTime: `${amPm} ${personEffDmy}`,
        signatoryName: signatoryName.trim() || 'মোঃ শরিফুল হক খান',
        signatoryRank: signatoryRank.trim() || 'লেঃ কমান্ডার বিএন',
        signatoryRole: signatoryRole.trim() || 'জেনফর্ম ইস্যু কর্মকর্তা',
        signatureImageUrl: signatureImageUrl || undefined,
        shipOrBaseBn: (
          shipOrBaseBn ||
          person.baseUnitBn ||
          'বাঃ নৌঃ জাঃ নির্ভীক'
        )
          .split('(')[0]
          .trim(),
        signDate: signDateValue,
        annualCycle: cycle.cycleBn,
        annualCycleYear: targetSignYear,
        category,
        categoryTitleBn: categoryTitleBn || CATEGORY_TITLES_BN[category],
        publishedAt: new Date().toISOString(),
        mlrStatus: mlrStatus !== 'none' ? mlrStatus : undefined,
        mlrEffectiveDate: mlrStatus !== 'none' ? effectiveDateIso : undefined,
      };

      workingList.unshift(doc);
      docs.push(doc);
    });

    return docs;
  };

  const previewDocs = useMemo(
    () => buildDocumentsToIssue(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedPersonnel,
      issuanceMode,
      activeSerialNo,
      paragraphs,
      timeType,
      effectiveDateIso,
      signDateIso,
      shipOrBaseBn,
      signatoryName,
      signatoryRank,
      signatoryRole,
      signatureImageUrl,
      category,
      categoryTitleBn,
      mlrStatus,
    ]
  );

  const handleOpenPreview = () => {
    if (selectedPersonnel.length === 0) {
      setValidationError('অনুগ্রহ করে কমপক্ষে ১ জন কর্মকর্তা বা নাবিক সিলেক্ট করুন।');
      return;
    }
    setValidationError('');
    setViewMode('preview');
  };

  const handleConfirmIssue = () => {
    if (selectedPersonnel.length === 0) {
      setValidationError('অনুগ্রহ করে কমপক্ষে ১ জন কর্মকর্তা বা নাবিক সিলেক্ট করুন।');
      return;
    }
    const docs = buildDocumentsToIssue();
    if (docs.length === 0) return;
    onIssueGenforms(docs);
  };

  const scopeBadgeText =
    currentUser.role === 'genform_cell_sailors'
      ? 'নাবিক শাখা (যেকোনো সময় যেকোনো নাবিকের জেনফর্ম জারি)'
      : currentUser.role === 'genform_cell_officers'
      ? 'কর্মকর্তা শাখা (যেকোনো সময় যেকোনো কর্মকর্তার জেনফর্ম জারি)'
      : 'কেন্দ্রীয় জেনফর্ম সেল (সকল কর্মকর্তা ও নাবিক)';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="bg-slate-950 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Stamp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-white flex flex-wrap items-center gap-2">
                তাৎক্ষণিক সরাসরি জেনফর্ম জারি (বাঃ নৌঃ ২৩৮)
                <span className="text-[11px] font-normal px-2 py-0.5 rounded bg-blue-900/90 border border-blue-700 text-amber-300">
                  {scopeBadgeText}
                </span>
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                আবেদন ছাড়াই সরাসরি ১ জন, পছন্দমত একাধিক (টিক মার্ক), অথবা সবাইকে একত্রে সিলেক্ট করে একক বা যৌথ জেনফর্ম জারি করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-900 p-1 rounded-lg border border-slate-700 flex items-center text-xs">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'edit'
                    ? 'bg-blue-800 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                তথ্য ও নির্বাচন
              </button>
              <button
                type="button"
                onClick={handleOpenPreview}
                className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewMode === 'preview'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                লাইভ প্রিভিউ ({toBengaliDigits(previewDocs.length || 0)})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Validation Warning */}
        {validationError && (
          <div className="bg-rose-50 border-b border-rose-200 px-5 py-2.5 text-xs font-bold text-rose-800 flex items-center justify-between">
            <span>{validationError}</span>
            <button
              type="button"
              onClick={() => setValidationError('')}
              className="text-rose-700 underline cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
          {viewMode === 'preview' ? (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-950 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>প্রিভিউ মোড:</strong> মোট{' '}
                  <strong>{toBengaliDigits(selectedPersonnel.length)} জন</strong> সদস্যের জন্য{' '}
                  <strong>{toBengaliDigits(previewDocs.length)}টি</strong> জেনফর্ম প্রস্তুত করা হয়েছে
                  {issuanceMode === 'joint' && selectedPersonnel.length > 5 && (
                    <span className="ml-1 text-indigo-800 font-bold">
                      (৫ জনের অধিক হওয়ায় স্বয়ংক্রিয়ভাবে &quot;অপর পৃষ্ঠা দ্রষ্টব্য&quot; সংযুক্তি টেবিল যুক্ত হয়েছে)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  className="px-3 py-1 bg-white border border-blue-300 rounded-lg font-bold text-blue-900 hover:bg-blue-100 cursor-pointer"
                >
                  ← সম্পাদনায় ফিরুন
                </button>
              </div>

              {previewDocs.map((doc, dIdx) => (
                <div key={doc.id} className="space-y-2">
                  {previewDocs.length > 1 && (
                    <div className="text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200 inline-flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-blue-900" />
                      <span>
                        জেনফর্ম #{toBengaliDigits(dIdx + 1)} · {doc.genformSlNo} ·{' '}
                        {doc.nameBn || doc.nameEn}
                      </span>
                    </div>
                  )}
                  <GenformDocumentView genform={doc} currentUser={currentUser} showPrintActions={false} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT PANE: Personnel Multi-Selection (5 cols) */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden max-h-[70vh]">
                <div className="p-4 border-b border-slate-200 bg-slate-900 text-white space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold flex items-center gap-1.5 text-amber-300">
                      <Users className="w-4 h-4" />
                      সদস্য নির্বাচন (একক, টিক মার্ক বা সবাই একত্রে)
                    </h3>
                    <span className="text-[11px] font-mono bg-blue-900 px-2 py-0.5 rounded border border-blue-700">
                      নির্বাচিত: {toBengaliDigits(selectedPersonnel.length)} /{' '}
                      {toBengaliDigits(eligiblePersonnel.length)}
                    </span>
                  </div>

                  {/* Scope Tabs (Switchable for Admin / Central Genform Cell) */}
                  {canSwitchScope && (
                    <div className="grid grid-cols-3 gap-1 bg-slate-800 p-1 rounded-lg text-[11px]">
                      {[
                        { id: 'sailor' as const, label: 'নাবিক' },
                        { id: 'officer' as const, label: 'কর্মকর্তা' },
                        { id: 'all' as const, label: 'সকল একত্রে' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => handleScopeChange(tab.id)}
                          className={`py-1 rounded font-semibold cursor-pointer transition-colors ${
                            targetScope === tab.id
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Search & Role Sub-filter */}
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="সঃ/পি.নং, নাম, পদবি বা ইউনিট দিয়ে খুঁজুন..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setRoleFilter('all_members')}
                          className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                            roleFilter === 'all_members'
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          সকল সদস্য
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoleFilter('applicants_only')}
                          className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                            roleFilter === 'applicants_only'
                              ? 'bg-blue-700 text-white'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          শুধু আবেদনকারী
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleSelectAllFiltered}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckSquare className="w-3 h-3" />
                          সবাইকে সিলেক্ট
                        </button>
                        {selectedPNos.length > 0 && (
                          <button
                            type="button"
                            onClick={handleClearSelection}
                            className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded font-semibold cursor-pointer"
                          >
                            মুছুন
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scrollable Checklist */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
                  {eligiblePersonnel.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      কোনো সদস্য পাওয়া যায়নি।
                    </div>
                  ) : (
                    eligiblePersonnel.map((person) => {
                      const isChecked = selectedPNos.includes(person.pNo);
                      return (
                        <label
                          key={person.id}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-colors text-xs ${
                            isChecked
                              ? 'bg-blue-50/90 border border-blue-200'
                              : 'hover:bg-slate-50 border border-transparent'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectPerson(person.pNo)}
                            className="w-4 h-4 accent-blue-900 rounded cursor-pointer shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-blue-950 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                                {person.type === 'officer'
                                  ? `P.No ${person.pNo}`
                                  : `সঃ ${person.pNo}`}
                              </span>
                              <span className="font-bold text-slate-900 truncate">
                                {person.nameBn || person.nameEn}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2 mt-0.5">
                              <span className="truncate">
                                {person.rankBn || person.rank} · {person.roleTitleBn}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0 truncate max-w-[120px]">
                                {(person.baseUnitBn || '').split('(')[0]}
                              </span>
                            </div>
                          </div>
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-blue-900 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300 shrink-0" />
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT PANE: Order Content, Joint Mode & Signatory Details (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                {/* 1. Issuance Mode & Serial */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-blue-900" />
                      জেনফর্ম জারির ধরন ও ক্রমিক নং (বাঃ নৌঃ ২৩৮)
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500">
                      বাৎসরিক চক্র: {getAnnualCycle(targetSignYear).cycleBn}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setIssuanceMode('joint')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        issuanceMode === 'joint'
                          ? 'bg-blue-900 text-white border-blue-950 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>সবার জন্য একত্রে ১টি যৌথ জেনফর্ম</span>
                        {issuanceMode === 'joint' && (
                          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <p
                        className={`text-[10px] mt-1 ${
                          issuanceMode === 'joint' ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        সিলেক্টকৃত সকলের নাম একই জেনফর্মে থাকবে (৫ জন পর্যন্ত সামনে, ৫+ জনে অপর পৃষ্ঠায় তালিকা)
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIssuanceMode('individual')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        issuanceMode === 'individual'
                          ? 'bg-blue-900 text-white border-blue-950 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>প্রত্যেকের জন্য আলাদা ক্রমিক জেনফর্ম</span>
                        {issuanceMode === 'individual' && (
                          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <p
                        className={`text-[10px] mt-1 ${
                          issuanceMode === 'individual' ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        প্রত্যেক নির্বাচিত সদস্যের নামে ধারাবাহিক স্বতন্ত্র ক্রমিক নম্বরে জেনফর্ম তৈরি হবে
                      </p>
                    </button>
                  </div>

                  {selectedPersonnel.length > 0 && (
                    <div
                      className={`px-3 py-2 rounded-lg border text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2 ${
                        issuanceMode === 'joint' && selectedPersonnel.length > 5
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : issuanceMode === 'joint' && selectedPersonnel.length > 1
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-blue-50 border-blue-200 text-blue-950'
                      }`}
                    >
                      <span>
                        {issuanceMode === 'individual' && selectedPersonnel.length > 1
                          ? `নির্বাচিত বিধি: ${toBengaliDigits(selectedPersonnel.length)} জনের জন্য আলাদা ক্রমিক জেনফর্ম জারি হবে।`
                          : selectedPersonnel.length === 1
                          ? 'নির্বাচিত বিধি (১ জন): মূল ফরমের নির্দিষ্ট ঘরে ব্যক্তিগত নং, নাম ও পদবি বসবে।'
                          : selectedPersonnel.length <= 5
                          ? `নির্বাচিত বিধি (২–৫ জন): মোট ${toBengaliDigits(selectedPersonnel.length)} জনের নাম ও পদবি মূল জেনফর্মের মাঝের ঘরে সারি আকারে বসবে।`
                          : `নির্বাচিত বিধি (৫ জনের অধিক — ${toBengaliDigits(selectedPersonnel.length)} জন): মূল জেনফর্মে "অপর পৃষ্ঠা দ্রষ্টব্য" লেখা থাকবে এবং সংযুক্ত তালিকায় সবার ক্রমিক / সঃ সংখ্যা / নাম ও পদবি প্রিন্ট হবে।`}
                      </span>
                      {issuanceMode === 'joint' &&
                        selectedPersonnel.some((p) => p.type === 'officer') &&
                        selectedPersonnel.some((p) => p.type !== 'officer') && (
                          <span className="text-[10.5px] font-bold underline">
                            কর্মকর্তা (O/) ও নাবিক (নৌ/) স্বয়ংক্রিয়ভাবে ২টি পৃথক যৌথ জেনফর্মে বিভক্ত হবে
                          </span>
                        )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {issuanceMode === 'individual' && selectedPersonnel.length > 1
                          ? 'প্রারম্ভিক ক্রমিক নং:'
                          : 'জেনফর্ম ক্রমিক নং:'}
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={serialOverride}
                          onChange={(e) => {
                            setIsManualSerial(true);
                            setSerialOverride(e.target.value);
                          }}
                          className="flex-1 px-2.5 py-1.5 border rounded-lg font-mono font-bold text-blue-950 bg-blue-50/40"
                        />
                        {isManualSerial && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsManualSerial(false);
                              setSerialOverride(autoSerialInfo.serial);
                            }}
                            className="px-2 py-1 bg-slate-200 hover:bg-slate-300 rounded-lg text-[10px] font-bold cursor-pointer"
                            title="স্বয়ংক্রিয় ক্রমিক"
                          >
                            অটো
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        কার্যকরী তারিখ ও সময়:
                      </label>
                      <div className="flex gap-1">
                        <select
                          value={timeType}
                          onChange={(e) => setTimeType(e.target.value as 'সকাল' | 'বিকাল')}
                          className="px-2 py-1.5 border rounded-lg bg-white font-semibold"
                        >
                          <option value="সকাল">সকাল</option>
                          <option value="বিকাল">বিকাল</option>
                        </select>
                        <input
                          type="date"
                          value={effectiveDateIso}
                          onChange={(e) => setEffectiveDateIso(e.target.value)}
                          className="flex-1 px-2 py-1.5 border rounded-lg font-mono bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        জারি / স্বাক্ষরের তারিখ:
                      </label>
                      <input
                        type="date"
                        value={signDateIso}
                        onChange={(e) => setSignDateIso(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg font-mono bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Quick Presets & Paragraphs */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      আদেশের বিষয়বস্তু ও অনুচ্ছেদ (Genform Body)
                    </h3>
                    <span className="text-[10px] text-slate-500">
                      দ্রুত টেমপ্লেট থেকে বেছে নিন বা নিজস্ব অনুচ্ছেদ লিখুন
                    </span>
                  </div>

                  {/* Preset Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {DIRECT_GENFORM_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          selectedPresetId === preset.id
                            ? 'bg-amber-500 text-slate-950 border-amber-600 font-bold'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.labelBn}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ক্যাটাগরি:</label>
                      <select
                        value={category}
                        onChange={(e) => {
                          const cat = e.target.value as ApplicationCategory;
                          setCategory(cat);
                          setCategoryTitleBn(CATEGORY_TITLES_BN[cat]);
                        }}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      >
                        <option value="transfer">বদলি / অস্থায়ী কর্তব্য</option>
                        <option value="leave">ছুটি</option>
                        <option value="marriage">বিবাহ ভাতা</option>
                        <option value="education">শিক্ষা ভাতা</option>
                        <option value="retirement">অবসর / এলপিআর</option>
                        <option value="ta_da">ভ্রমণ ও দৈনিক ভাতা (TA/DA)</option>
                        <option value="other">অন্যান্য / প্রশাসনিক</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        আর্কাইভ শিরোনাম (Subject):
                      </label>
                      <input
                        type="text"
                        value={categoryTitleBn}
                        onChange={(e) => setCategoryTitleBn(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* Paragraphs Editor */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      জেনফর্ম অনুচ্ছেদসমূহ:
                    </label>
                    {paragraphs.map((para, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500 pt-2 w-5 text-right shrink-0">
                          {toBengaliDigits(idx + 1)}.
                        </span>
                        <textarea
                          rows={2}
                          value={para}
                          onChange={(e) => handleUpdateParagraph(idx, e.target.value)}
                          className="flex-1 px-2.5 py-1.5 border rounded-lg text-xs bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                        />
                        {paragraphs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveParagraph(idx)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer mt-1"
                            title="অনুচ্ছেদ মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newParagraph}
                        onChange={(e) => setNewParagraph(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddParagraph();
                          }
                        }}
                        placeholder="নতুন অনুচ্ছেদ যোগ করুন (যেমন: বিধি মোতাবেক ভাতা প্রাপ্য হইবেন)..."
                        className="flex-1 px-3 py-1.5 border rounded-lg text-xs bg-slate-50 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddParagraph}
                        className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        যোগ করুন
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. Ship/Base & Signatory Details */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3 text-xs">
                  <h3 className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                    জাহাজ / ঘাঁটি ও স্বাক্ষরকারী কর্মকর্তার তথ্য
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">জাহাজ / ঘাঁটি:</label>
                      <input
                        type="text"
                        value={shipOrBaseBn}
                        onChange={(e) => setShipOrBaseBn(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        স্বাক্ষরকারীর নাম:
                      </label>
                      <input
                        type="text"
                        value={signatoryName}
                        onChange={(e) => setSignatoryName(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        স্বাক্ষরকারীর পদবি:
                      </label>
                      <input
                        type="text"
                        list="direct-gf-signatory-ranks"
                        value={signatoryRank}
                        onChange={(e) => setSignatoryRank(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                      <datalist id="direct-gf-signatory-ranks">
                        {OFFICIAL_OFFICER_RANKS.map((r) => (
                          <option key={`dgf-en-${r.code}`} value={`${r.code} BN`} />
                        ))}
                        {OFFICIAL_OFFICER_RANKS.map((r) => (
                          <option key={`dgf-bn-${r.code}`} value={`${r.nameBn} বিএন`} />
                        ))}
                        {ALL_SAILOR_RANKS_FLAT.map((sr) => (
                          <option key={`dgf-sr-${sr}`} value={sr} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">পদমর্যাদা:</label>
                      <input
                        type="text"
                        value={signatoryRole}
                        onChange={(e) => setSignatoryRole(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <SignatureUploadInput
                    currentSignatureUrl={signatureImageUrl}
                    onSignatureChange={setSignatureImageUrl}
                    label="স্বাক্ষরকারীর অফিসিয়াল স্বাক্ষর (ঐচ্ছিক):"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Footer Action Bar */}
        <div className="bg-white border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            নির্বাচিত সদস্য:{' '}
            <strong className="text-blue-950 font-mono">
              {toBengaliDigits(selectedPersonnel.length)} জন
            </strong>{' '}
            ·{' '}
            {previewDocs.length <= 1
              ? `১টি জেনফর্ম (${previewDocs[0]?.genformSlNo || activeSerialNo})`
              : issuanceMode === 'joint'
              ? `${toBengaliDigits(previewDocs.length)}টি যৌথ জেনফর্ম (${previewDocs
                  .map((d) => d.genformSlNo)
                  .join(', ')})`
              : `${toBengaliDigits(selectedPersonnel.length)}টি ক্রমিক জেনফর্ম (${activeSerialNo} থেকে শুরু)`}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
            >
              বাতিল
            </button>
            {viewMode === 'edit' && (
              <button
                type="button"
                onClick={handleOpenPreview}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-amber-300" />
                প্রিভিউ দেখুন
              </button>
            )}
            <button
              type="button"
              onClick={handleConfirmIssue}
              className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Stamp className="w-4 h-4 text-amber-300" />
              চূড়ান্ত জেনফর্ম জারি করুন (বাঃ নৌঃ ২৩৮)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
