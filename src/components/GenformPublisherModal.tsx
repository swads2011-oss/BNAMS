import React, { useMemo, useState } from 'react';
import {
  Application,
  GenformGroupMember,
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import {
  generateGenformFromApplication,
  calculateNextGenformSerial,
  getAnnualCycle,
  extractGenformCycleYear,
  normalizeGenformSerialKey,
  mergeGenformDocuments,
  toBengaliDigits,
} from '../utils/genformGenerator';
import { GENFORM_OFFICIAL_RULES } from '../data/genformRules';
import { ALL_SAILOR_RANKS_FLAT, OFFICIAL_OFFICER_RANKS } from '../data/navyRanks';
import { isSupplyClothingApplication } from '../utils/workflowHelper';
import { GenformDocumentView } from './GenformDocumentView';
import { SignatureUploadInput } from './SignatureUploadInput';
import {
  FileCheck,
  Sparkles,
  Plus,
  Trash2,
  Eye,
  Shield,
  Check,
  X,
  Calendar,
  Edit3,
  RotateCcw,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDMY } from '../utils/dateHelper';
import {
  evaluateMlrEligibility,
  getDutyPostingLabelBn,
  getResidenceLabelBn,
} from '../utils/mlrHelper';

interface GenformPublisherModalProps {
  application: Application;
  existingGenforms?: OfficialGenformDocument[];
  allApplications?: Application[];
  accounts?: UserRoleProfile[];
  onPublish: (genform: OfficialGenformDocument) => void;
  onClose: () => void;
}

export const GenformPublisherModal: React.FC<GenformPublisherModalProps> = ({
  application,
  existingGenforms = [],
  allApplications = [],
  accounts = [],
  onPublish,
  onClose,
}) => {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  const currentYear = new Date().getFullYear();
  const annualCycle = getAnnualCycle(currentYear);
  const isOfficer = application.applicant.type === 'officer';

  // Auto calculated serial
  const autoSerialObj = calculateNextGenformSerial(
    isOfficer ? 'officer' : 'sailor',
    existingGenforms,
    currentYear
  );

  // Initial generated genform
  const initialGenform = generateGenformFromApplication(
    application,
    autoSerialObj.serial,
    undefined,
    existingGenforms
  );

  const [genformSerial, setGenformSerial] = useState(autoSerialObj.serial);
  const [isManualSerial, setIsManualSerial] = useState(false);
  const [timeType, setTimeType] = useState<'সকাল' | 'বিকাল'>(initialGenform.timeType);
  const [effectiveDate, setEffectiveDate] = useState(
    application.details.preferredDate ||
      application.details.startDate ||
      new Date().toISOString().split('T')[0]
  );
  const [effectiveDateTime, setEffectiveDateTime] = useState(initialGenform.effectiveDateTime);
  const [signDate, setSignDate] = useState(initialGenform.signDate);
  const [signatoryName, setSignatoryName] = useState(initialGenform.signatoryName);
  const [signatoryRank, setSignatoryRank] = useState(initialGenform.signatoryRank);
  const [signatoryRole, setSignatoryRole] = useState(initialGenform.signatoryRole);
  const [signatureImageUrl, setSignatureImageUrl] = useState(initialGenform.signatureImageUrl || '');
  const [shipOrBase, setShipOrBase] = useState(initialGenform.shipOrBaseBn);
  const [paragraphs, setParagraphs] = useState<string[]>(initialGenform.paragraphs);
  const [newParagraphText, setNewParagraphText] = useState('');
  const [mlrStatus, setMlrStatus] = useState<'none' | 'granted' | 'cancelled'>('none');
  const [mlrEffectiveDate, setMlrEffectiveDate] = useState<string>(
    application.details.preferredDate ||
      application.details.startDate ||
      new Date().toISOString().split('T')[0]
  );
  const [showMlrConfirm, setShowMlrConfirm] = useState<boolean>(false);

  // Additional co-applicants for joint single-Genform promulgation
  const [extraMembers, setExtraMembers] = useState<GenformGroupMember[]>([]);
  const [extraMemberSearch, setExtraMemberSearch] = useState('');

  // Approved applications waiting for Genform that can be bundled into this same Genform (same branch: Officer with Officer, Sailor with Sailor)
  const bundleableApps = useMemo(() => {
    return allApplications.filter(
      (a) =>
        a.id !== application.id &&
        a.status === 'approved' &&
        a.category !== 'ta_da' &&
        !isSupplyClothingApplication(a) &&
        a.applicant.type === application.applicant.type &&
        a.applicant.pNo.toLowerCase() !== application.applicant.pNo.toLowerCase()
    );
  }, [allApplications, application.id, application.applicant.pNo, application.applicant.type]);

  // Other eligible personnel accounts of same branch (can also be bundled manually into the same Genform)
  const bundleablePersonnel = useMemo(() => {
    const q = extraMemberSearch.trim().toLowerCase();
    return accounts
      .filter((acc) => {
        if (isOfficer ? acc.role !== 'applicant_officer' : acc.role !== 'applicant_sailor') {
          return false;
        }
        if (acc.pNo.toLowerCase() === application.applicant.pNo.toLowerCase()) return false;
        if (!q) return true;
        return (
          acc.pNo.toLowerCase().includes(q) ||
          (acc.nameBn || '').toLowerCase().includes(q) ||
          (acc.nameEn || '').toLowerCase().includes(q) ||
          (acc.rankBn || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [accounts, application.applicant.pNo, extraMemberSearch, isOfficer]);

  const toggleExtraMember = (member: GenformGroupMember, sourceApp?: Application) => {
    const alreadyExists = extraMembers.some(
      (m) => m.pNo.toLowerCase() === member.pNo.toLowerCase()
    );
    setExtraMembers((prev) => {
      if (alreadyExists) {
        return prev.filter((m) => m.pNo.toLowerCase() !== member.pNo.toLowerCase());
      }
      return [...prev, member];
    });
    if (!alreadyExists && sourceApp && sourceApp.category !== application.category) {
      const generated = generateGenformFromApplication(
        sourceApp,
        genformSerial,
        undefined,
        existingGenforms
      );
      const idLabel =
        sourceApp.applicant.type === 'officer'
          ? `P.No ${sourceApp.applicant.pNo}`
          : `সঃ সংখ্যা ${toBengaliDigits(sourceApp.applicant.pNo)}`;
      const tagged = generated.paragraphs
        .map((p) => `[${idLabel}] ${p.trim()}`)
        .filter((p) => p.trim().length > 0);
      setParagraphs((prev) => Array.from(new Set([...prev, ...tagged])));
    }
  };

  // Detect if entered genformSerial already matches an existing Genform in the same cycle year
  const matchingExistingGenform = useMemo(() => {
    const enteredKey = normalizeGenformSerialKey(genformSerial, currentYear);
    if (!enteredKey) return undefined;
    return existingGenforms.find(
      (g) =>
        normalizeGenformSerialKey(g.genformSlNo, extractGenformCycleYear(g)) === enteredKey
    );
  }, [existingGenforms, genformSerial, currentYear]);

  const applicantMlrInfo = evaluateMlrEligibility({
    type: application.applicant.type,
    residenceType: application.applicant.residenceType,
    dutyPostingType: application.applicant.dutyPostingType,
    baseUnitBn: application.applicant.currentUnitBn,
  });

  const buildMlrClause = (status: 'granted' | 'cancelled') => {
    if (isOfficer) {
      return status === 'granted'
        ? 'Granted Messing & Living Ration (MLR).'
        : 'Cancelled Messing & Living Ration (MLR).';
    }
    return status === 'granted'
      ? 'রসদ ভাতা মঞ্জুর করা হইল'
      : 'রসদ ভাতা বাতিল করা হইল';
  };

  const handleSelectMlrOption = (
    nextStatus: 'none' | 'granted' | 'cancelled'
  ) => {
    setMlrStatus(nextStatus);
    const cleaned = paragraphs.filter(
      (p) =>
        !p.includes('রসদ ভাতা (MLR)') &&
        !p.includes('রসদ ভাতা মঞ্জুর') &&
        !p.includes('রসদ ভাতা বাতিল') &&
        !p.includes('Messing & Living Ration (MLR)')
    );
    if (nextStatus === 'none') {
      setParagraphs(cleaned);
    } else {
      setParagraphs([...cleaned, buildMlrClause(nextStatus)]);
    }
  };

  const handleResetToAutoSerial = () => {
    setGenformSerial(autoSerialObj.serial);
    setIsManualSerial(false);
  };

  const handleAddParagraph = () => {
    if (!newParagraphText.trim()) return;
    setParagraphs([...paragraphs, newParagraphText.trim()]);
    setNewParagraphText('');
  };

  const handleRemoveParagraph = (index: number) => {
    setParagraphs(paragraphs.filter((_, i) => i !== index));
  };

  const handleUpdateParagraph = (index: number, text: string) => {
    const updated = [...paragraphs];
    updated[index] = text;
    setParagraphs(updated);
  };

  const handleAddRuleClause = (template: string) => {
    let clause = template
      .replace('{dutyTitle}', isOfficer ? 'Officer' : 'Sailor')
      .replace('{date}', signDate)
      .replace('{targetUnit}', application.details.targetUnitEn || 'BNS UNIT')
      .replace('{appointment}', 'Command')
      .replace('{nhqRef}', application.details.nhqLetterRef || '23.02.2626.101.26.105')
      .replace('{chargePayType}', 'Charge')
      .replace('{leaveDays}', String(application.details.leaveDays || 15))
      .replace('{joiningDays}', '06')
      .replace('{over12}', '02')
      .replace('{under12}', '01')
      .replace('{station}', 'Duty Station')
      .replace('{letterDate}', signDate)
      .replace('{startDate}', application.details.startDate || '10-04-2026')
      .replace('{endDate}', application.details.endDate || '24-04-2026')
      .replace('{refLetter}', 'NHQ Ltr No. 102')
      .replace('{leaveStation}', application.details.leaveAddress || 'Home Station')
      .replace('{relievingOfficer}', application.details.relievingOfficer || 'Duty Officer')
      .replace('{spouseName}', application.details.spouseNameEn || 'SPOUSE')
      .replace('{fatherName}', application.details.spouseFatherName || 'Father')
      .replace('{childName}', application.details.childName || 'Child')
      .replace('{dob}', application.details.childDob || '01-01-2016')
      .replace('{classGrade}', application.details.classOrGrade || 'Class')
      .replace('{institutionName}', application.details.institutionName || 'School')
      .replace('{sessionYear}', String(currentYear))
      .replace('{effectiveDate}', `01-01-${currentYear}`)
      .replace('{lprStart}', application.details.lprStartDate || '01-07-2026')
      .replace('{lprEnd}', '30-06-2027')
      .replace('{finalRetireDate}', application.details.finalRetirementDate || '01-07-2027')
      .replace('{serviceLength}', String(application.details.serviceLengthYears || 28));

    setParagraphs([...paragraphs, clause]);
  };

  const baseMember: GenformGroupMember = {
    pNo: application.applicant.pNo,
    nameBn: application.applicant.nameBn || application.applicant.nameEn || '',
    nameEn: application.applicant.nameEn || application.applicant.nameBn || '',
    rankBn: application.applicant.rankBn || application.applicant.rankEn || '',
    rankEn: application.applicant.rankEn || application.applicant.rankBn || '',
    applicationId: application.id,
  };

  const combinedGroupMembers = [baseMember, ...extraMembers];
  const combinedLinkedAppIds = Array.from(
    new Set(
      [
        application.id,
        ...extraMembers.map((m) => m.applicationId).filter((id): id is string => Boolean(id)),
      ]
    )
  );

  const draftGenform: OfficialGenformDocument = {
    ...initialGenform,
    genformSlNo: genformSerial,
    prefixType: isOfficer ? 'O/' : 'নৌ/',
    paragraphs,
    timeType,
    effectiveDateTime: effectiveDateTime || `${timeType === 'সকাল' ? 'AM' : 'PM'} ${effectiveDate}`,
    signatoryName,
    signatoryRank,
    signatoryRole,
    signatureImageUrl,
    shipOrBaseBn: shipOrBase,
    signDate,
    annualCycle: isOfficer ? annualCycle.cycleEn : annualCycle.cycleBn,
    annualCycleYear: currentYear,
    isManuallyEdited: isManualSerial || genformSerial !== autoSerialObj.serial,
    groupMembers: combinedGroupMembers,
    linkedApplicationIds: combinedLinkedAppIds,
    mlrStatus,
    mlrEffectiveDate: mlrStatus === 'none' ? undefined : mlrEffectiveDate,
  };

  const previewGenform: OfficialGenformDocument = matchingExistingGenform
    ? mergeGenformDocuments(matchingExistingGenform, draftGenform)
    : draftGenform;

  const handleFinalPublish = () => {
    if (mlrStatus === 'granted' || mlrStatus === 'cancelled') {
      setShowMlrConfirm(true);
      return;
    }
    onPublish(previewGenform);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">
                  {language === 'bn'
                    ? 'সাধারণ তথ্য (Genform Form-238) প্রস্তুত ও প্রকাশনা'
                    : 'Publish Official Genform BN-238'}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-700/60">
                  {application.trackingNumber}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {language === 'bn'
                  ? 'জেনফর্ম ইস্যু কর্মকর্তা কর্তৃক অনুমোদন সাপেক্ষে বাঃ নৌঃ ২৩৮ জারিকরণ'
                  : 'Authorized publication by Genform Issue Cell'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
              <button
                onClick={() => setActiveTab('edit')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  activeTab === 'edit'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {language === 'bn' ? 'তথ্য ও অনুচ্ছেদ সম্পাদনা' : 'Edit & Rules'}
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer ${
                  activeTab === 'preview'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {language === 'bn' ? 'বাঃ নৌঃ ২৩৮ প্রিভিউ' : 'Document Preview'}
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {activeTab === 'preview' ? (
            <div className="py-2">
              <GenformDocumentView genform={previewGenform} showPrintActions={false} />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Annual Cycle & Guidelines Notice */}
              <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white p-4 rounded-xl border border-blue-800/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-800/80 flex items-center justify-center text-amber-400">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-amber-400 font-bold block">
                      বার্ষিক জেনফর্ম ইস্যু মেয়াদকাল
                    </span>
                    <span className="font-bold text-xs sm:text-sm text-slate-100">
                      {annualCycle.cycleBn} (০১ জানুয়ারি হতে ৩১ ডিসেম্বর পর্যন্ত)
                    </span>
                  </div>
                </div>

                <div className="text-xs text-right sm:border-l sm:border-slate-700 sm:pl-4">
                  <span className="text-[10px] text-slate-400 block">উপসর্গ ও ক্রমিক বিধি:</span>
                  <span className="font-semibold text-amber-300">
                    {isOfficer ? 'কর্মকর্তার ক্রমিক: O/ (যেমন: O/1)' : 'নাবিকের ক্রমিক: নৌ/ (যেমন: নৌ/১)'}
                  </span>
                </div>
              </div>

              {/* Personnel Summary bar */}
              <div className="bg-white p-4 rounded-lg border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">ব্যক্তিগত / ও নম্বর:</span>
                  <span className="font-bold text-slate-900 font-mono text-sm">
                    {isOfficer ? 'P.' : 'O.'}{application.applicant.pNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">নাম ও পদবী:</span>
                  <span className="font-bold text-slate-900">
                    {application.applicant.nameBn} ({application.applicant.rankBn})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">বর্তমান ইউনিট:</span>
                  <span className="font-medium text-slate-800">
                    {application.applicant.currentUnitBn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">আবেদনের ক্যাটাগরি:</span>
                  <span className="font-semibold text-blue-900">
                    {application.titleBn}
                  </span>
                </div>
              </div>

              {/* Form Metadata Fields with Auto + Manual Edit Controls */}
              <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-900" />
                    জেনফর্ম ক্রমিক, তারিখ ও স্বাক্ষরকারী তথ্য (স্বয়ংক্রিয় ও মেন্যুয়াল অপশন)
                  </h4>
                  <div className="flex items-center gap-2">
                    {isManualSerial && (
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        মেন্যুয়াল এডিট মোড সক্রিয়
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleResetToAutoSerial}
                      className="text-xs text-blue-900 hover:text-blue-950 font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      স্বয়ংক্রিয় গণনায় ফিরুন
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Serial No with Manual Edit */}
                  <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-800 font-bold">
                        সাধারণ তথ্যের ক্রমিক নং (Genform Sl No) *
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsManualSerial(!isManualSerial)}
                        className="text-[10px] text-blue-800 hover:underline flex items-center gap-0.5"
                      >
                        <Edit3 className="w-2.5 h-2.5" />
                        {isManualSerial ? 'স্বয়ংক্রিয় রাখুন' : 'ম্যানুয়ালি বসান'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={genformSerial}
                      onChange={(e) => {
                        setGenformSerial(e.target.value);
                        setIsManualSerial(true);
                      }}
                      className="w-full px-3 py-2 border rounded-md font-mono font-bold text-blue-950 bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                      placeholder={isOfficer ? 'O/1' : 'নৌ/১'}
                    />
                    <span className="text-[10px] text-slate-600 mt-1 block">
                      {isOfficer
                        ? 'কর্মকর্তার জন্য "O/" উপসর্গ প্রযোজ্য (বছরের শুরু O/1 থেকে)'
                        : 'নাবিকের জন্য "নৌ/" উপসর্গ প্রযোজ্য (বছরের শুরু নৌ/১ থেকে)'}
                    </span>
                    {matchingExistingGenform && (
                      <div className="mt-1.5 p-1.5 rounded bg-amber-50 border border-amber-300 text-[10px] font-bold text-amber-950">
                        একই জেনফর্ম নং ({matchingExistingGenform.genformSlNo}) পূর্বেই বিদ্যমান! প্রকাশ করলে আলাদা জেনফর্ম তৈরি না হয়ে একই জেনফর্মের তালিকায় যুক্ত হবে।
                      </div>
                    )}
                  </div>

                  {/* Effective Date & Time with Manual Edit */}
                  <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                    <label className="block text-slate-800 font-bold mb-1">
                      কার্যকরী তারিখ ও সময় (*সকাল/বিকাল) *
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={timeType}
                        onChange={(e) => {
                          const val = e.target.value as 'সকাল' | 'বিকাল';
                          setTimeType(val);
                          setEffectiveDateTime(`${val === 'সকাল' ? 'AM' : 'PM'} ${effectiveDate}`);
                        }}
                        className="px-2 py-2 border rounded-md font-medium text-xs bg-white"
                      >
                        <option value="বিকাল">বিকাল (PM)</option>
                        <option value="সকাল">সকাল (AM)</option>
                      </select>
                      <input
                        type="text"
                        value={effectiveDateTime}
                        onChange={(e) => setEffectiveDateTime(e.target.value)}
                        className="flex-1 px-3 py-2 border rounded-md font-mono text-xs bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                        placeholder="PM 01-01-2026"
                      />
                    </div>
                    <span className="text-[10px] text-slate-600 mt-1 block">
                      প্রয়োজনে মেন্যুয়ালি পরিবর্তন করা যাবে
                    </span>
                  </div>

                  {/* Issue Date with Manual Edit */}
                  <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200">
                    <label className="block text-slate-800 font-bold mb-1">
                      ইস্যুর তারিখ / স্বাক্ষরের তারিখ *
                    </label>
                    <input
                      type="text"
                      value={signDate}
                      onChange={(e) => setSignDate(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md text-xs font-mono font-bold bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                      placeholder="11-10-2026"
                    />
                    <span className="text-[10px] text-slate-600 mt-1 block">
                      স্বয়ংক্রিয়ভাবে আজকের তারিখ বসানো হয়েছে, মেন্যুয়ালি সম্পাদনযোগ্য
                    </span>
                  </div>

                  {/* Signatory Name */}
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      স্বাক্ষরকারীর নাম (Signatory Name)
                    </label>
                    <input
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md text-xs uppercase focus:ring-1 focus:ring-blue-800 focus:outline-none"
                    />
                  </div>

                  {/* Signatory Rank & Role */}
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      পদবী ও পদমর্যাদা (কর্মকর্তা / নাবিক পদবী নির্বাচন বা লিখুন)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        list="genform-pub-signatory-ranks"
                        value={signatoryRank}
                        onChange={(e) => setSignatoryRank(e.target.value)}
                        className="w-1/2 px-3 py-2 border rounded-md text-xs"
                        placeholder="Lt BN / MCPO / CPO"
                      />
                      <datalist id="genform-pub-signatory-ranks">
                        {OFFICIAL_OFFICER_RANKS.map((r) => (
                          <option key={`en-${r.code}`} value={`${r.code} BN`} />
                        ))}
                        {OFFICIAL_OFFICER_RANKS.map((r) => (
                          <option key={`bn-${r.code}`} value={`${r.nameBn} বিএন`} />
                        ))}
                        {ALL_SAILOR_RANKS_FLAT.map((sr) => (
                          <option key={`sr-${sr}`} value={sr} />
                        ))}
                      </datalist>
                      <input
                        type="text"
                        value={signatoryRole}
                        onChange={(e) => setSignatoryRole(e.target.value)}
                        className="w-1/2 px-3 py-2 border rounded-md text-xs"
                        placeholder="for কমান্ডিং অফিসার"
                      />
                    </div>
                  </div>

                  {/* Ship or Base */}
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      জাহাজ / নৌ ঘাঁটি (Ship or Base)
                    </label>
                    <input
                      type="text"
                      value={shipOrBase}
                      onChange={(e) => setShipOrBase(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md text-xs focus:ring-1 focus:ring-blue-800 focus:outline-none"
                      placeholder="বাঃ নৌঃ জাঃ HAJI MOHSIN"
                    />
                  </div>
                </div>

                {/* Genform Issue Officer Signature Upload Section */}
                <div className="pt-2 border-t border-slate-100">
                  <SignatureUploadInput
                    currentSignatureUrl={signatureImageUrl}
                    onSignatureChange={setSignatureImageUrl}
                    label="জেনফর্ম ইস্যু কর্মকর্তার অফিসিয়াল স্বাক্ষর আপলোড (Official Signature Image)"
                  />
                </div>
              </div>

              {/* Joint / Multi-Applicant Bundling Panel */}
              <div className="bg-white p-4 rounded-lg border border-indigo-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                  <div>
                    <h4 className="font-bold text-indigo-950">
                      একের অধিক আবেদনকারীর যৌথ জেনফর্ম (একই ক্রমিক নং = ১টি জেনফর্ম)
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      {isOfficer
                        ? 'সর্বোচ্চ ৫ জন কর্মকর্তা পর্যন্ত মূল ফরমে (P.No + Name, Rank ইংরেজিতে) এবং ৫ জনের অধিক হলে স্বয়ংক্রিয়ভাবে "অপর পৃষ্ঠা দ্রষ্টব্য" হয়ে আলাদা পৃষ্ঠায় তালিকা বসবে।'
                        : 'সর্বোচ্চ ৫ জন পর্যন্ত মূল ফরমে (সঃ সংখ্যা + নাম, পদবি) এবং ৫ জনের অধিক হলে স্বয়ংক্রিয়ভাবে "অপর পৃষ্ঠা দ্রষ্টব্য" হয়ে আলাদা পৃষ্ঠায় ক্রমিক / সঃ সংখ্যা / নাম ও পদবি টেবিলে বসবে।'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-bold">
                      মোট সদস্য: {toBengaliDigits(previewGenform.groupMembers?.length || combinedGroupMembers.length)} জন
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10.5px] border ${
                        (previewGenform.groupMembers?.length || combinedGroupMembers.length) > 5
                          ? 'bg-amber-100 text-amber-950 border-amber-300'
                          : (previewGenform.groupMembers?.length || combinedGroupMembers.length) > 1
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}
                    >
                      {(previewGenform.groupMembers?.length || combinedGroupMembers.length) > 5
                        ? '৫+ জন → অপর পৃষ্ঠা দ্রষ্টব্য + সংযুক্ত তালিকা'
                        : (previewGenform.groupMembers?.length || combinedGroupMembers.length) > 1
                        ? '২–৫ জন → মূল জেনফর্মে যৌথ তালিকা'
                        : '১ জন → একক জেনফর্ম'}
                    </span>
                  </div>
                </div>

                {bundleableApps.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-700">
                      অনুমোদিত অপেক্ষমাণ অন্যান্য আবেদন থেকে যুক্ত করুন:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {bundleableApps.map((bApp) => {
                        const checked = extraMembers.some(
                          (m) => m.pNo.toLowerCase() === bApp.applicant.pNo.toLowerCase()
                        );
                        return (
                          <button
                            key={bApp.id}
                            type="button"
                            onClick={() =>
                              toggleExtraMember(
                                {
                                  pNo: bApp.applicant.pNo,
                                  nameBn: bApp.applicant.nameBn || bApp.applicant.nameEn || '',
                                  nameEn: bApp.applicant.nameEn || bApp.applicant.nameBn || '',
                                  rankBn: bApp.applicant.rankBn || bApp.applicant.rankEn || '',
                                  rankEn: bApp.applicant.rankEn || bApp.applicant.rankBn || '',
                                  applicationId: bApp.id,
                                },
                                bApp
                              )
                            }
                            className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                              checked
                                ? 'bg-indigo-700 text-white border-indigo-800'
                                : 'bg-slate-50 hover:bg-indigo-50 text-slate-800 border-slate-300'
                            }`}
                          >
                            {checked ? '✓ ' : '+ '}
                            {bApp.applicant.pNo} · {bApp.applicant.nameBn} ({bApp.applicant.rankBn}) · [{bApp.titleBn.slice(0, 22)}]
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {accounts.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700">
                        অথবা সদস্য তালিকা থেকে এই জেনফর্মে আরও সদস্য যোগ করুন:
                      </span>
                      <input
                        type="text"
                        value={extraMemberSearch}
                        onChange={(e) => setExtraMemberSearch(e.target.value)}
                        placeholder="পি/ও নং বা নাম লিখে খুঁজুন..."
                        className="px-2.5 py-1 border border-slate-300 rounded text-[11px] bg-slate-50 w-52"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                      {bundleablePersonnel.map((acc) => {
                        const checked = extraMembers.some(
                          (m) => m.pNo.toLowerCase() === acc.pNo.toLowerCase()
                        );
                        return (
                          <button
                            key={acc.pNo}
                            type="button"
                            onClick={() =>
                              toggleExtraMember({
                                pNo: acc.pNo,
                                nameBn: acc.nameBn || acc.nameEn || '',
                                nameEn: acc.nameEn || acc.nameBn || '',
                                rankBn: acc.rankBn || acc.rank || '',
                                rankEn: acc.rankEn || acc.rank || '',
                              })
                            }
                            className={`px-2 py-0.5 rounded border text-[10.5px] font-medium cursor-pointer ${
                              checked
                                ? 'bg-blue-900 text-white border-blue-950'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-300'
                            }`}
                          >
                            {checked ? '✓ ' : '+ '}
                            {acc.pNo} {acc.nameBn}, {acc.rankBn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* MLR Grant / Cancel Option Panel */}
              <div className="bg-white p-5 rounded-lg border-2 border-emerald-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      রসদ ভাতা (MLR) প্রদান / বাতিল অপশন (Genform MLR Order)
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      বায়োডাটা তথ্য: {getResidenceLabelBn(application.applicant.residenceType)} ·{' '}
                      {getDutyPostingLabelBn(
                        application.applicant.dutyPostingType,
                        application.applicant.currentUnitBn
                      )}{' '}
                      ({applicantMlrInfo.reasonBn})
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600 font-semibold">কার্যকর তারিখ:</span>
                    <input
                      type="date"
                      value={mlrEffectiveDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMlrEffectiveDate(val);
                        if (mlrStatus !== 'none') {
                          handleSelectMlrOption(mlrStatus);
                        }
                      }}
                      className="px-2 py-1 border border-slate-300 rounded font-mono text-xs bg-slate-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSelectMlrOption('none')}
                    className={`px-3 py-2.5 rounded-lg border font-bold text-left transition-all cursor-pointer ${
                      mlrStatus === 'none'
                        ? 'bg-slate-900 text-white border-slate-950 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    কোনো MLR পরিবর্তন নয়
                    <span className="block text-[10px] font-normal opacity-80 mt-0.5">
                      সাধারণ জেনফর্ম অনুচ্ছেদ থাকবে
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMlrOption('granted')}
                    className={`px-3 py-2.5 rounded-lg border font-bold text-left transition-all cursor-pointer ${
                      mlrStatus === 'granted'
                        ? 'bg-emerald-700 text-white border-emerald-900 shadow-sm ring-2 ring-emerald-400/40'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    রসদ ভাতা মঞ্জুর করা হইল
                    <span className="block text-[10px] font-normal opacity-85 mt-0.5">
                      জেনফর্মে &quot;রসদ ভাতা মঞ্জুর করা হইল&quot; যুক্ত হবে
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectMlrOption('cancelled')}
                    className={`px-3 py-2.5 rounded-lg border font-bold text-left transition-all cursor-pointer ${
                      mlrStatus === 'cancelled'
                        ? 'bg-rose-700 text-white border-rose-900 shadow-sm ring-2 ring-rose-400/40'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-300'
                    }`}
                  >
                    রসদ ভাতা বাতিল করা হইল
                    <span className="block text-[10px] font-normal opacity-85 mt-0.5">
                      জেনফর্মে &quot;রসদ ভাতা বাতিল করা হইল&quot; যুক্ত হবে
                    </span>
                  </button>
                </div>
              </div>

              {/* Numbered Paragraphs Section */}
              <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      সাধারণ তথ্যের বিষয়বস্তু ও অনুচ্ছেদসমূহ (Genform Entries)
                    </h4>
                    <p className="text-xs text-slate-500">
                      নৌবাহিনী জেনফর্ম নীতি অনুযায়ী প্রতিটি অনুচ্ছেদ ক্রমানুসারে প্রকাশ করা হবে।
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    মোট অনুচ্ছেদ: {paragraphs.length}টি
                  </span>
                </div>

                <div className="space-y-2.5">
                  {paragraphs.map((p, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-md border border-slate-200"
                    >
                      <span className="font-bold text-xs text-slate-700 mt-2 font-mono">
                        {idx + 1}.
                      </span>
                      <textarea
                        value={p}
                        onChange={(e) => handleUpdateParagraph(idx, e.target.value)}
                        rows={2}
                        className="flex-1 p-2 border rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-800"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveParagraph(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors mt-1"
                        title="অনুচ্ছেদ মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new paragraph */}
                <div className="pt-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newParagraphText}
                      onChange={(e) => setNewParagraphText(e.target.value)}
                      placeholder="নতুন অনুচ্ছেদ লিখুন (যেমন: NHQ Letter Ref No...)"
                      className="flex-1 px-3 py-2 border rounded-md text-xs focus:ring-1 focus:ring-blue-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddParagraph}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      অনুচ্ছেদ যোগ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="font-mono font-bold text-blue-900">
              ক্রমিক: {genformSerial}
            </span>
            <span>·</span>
            <span>মেয়াদ: {annualCycle.startDate} হতে {annualCycle.endDate}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              বাতিল
            </button>

            <button
              onClick={handleFinalPublish}
              className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-md shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4 text-amber-300" />
              জেনফর্ম বাঃ নৌঃ ২৩৮ চূড়ান্ত প্রকাশ করুন
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal when MLR Grant/Cancel is selected */}
      {showMlrConfirm && (mlrStatus === 'granted' || mlrStatus === 'cancelled') && (
        <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-md w-full overflow-hidden">
            <div
              className={`px-5 py-3.5 text-white font-bold text-sm ${
                mlrStatus === 'granted' ? 'bg-emerald-800' : 'bg-rose-800'
              }`}
            >
              {mlrStatus === 'granted'
                ? 'MLR মঞ্জুর করার পূর্বে নিশ্চিত করুন'
                : 'MLR বাতিল করার পূর্বে নিশ্চিত করুন'}
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="font-bold text-sm text-slate-900">
                আপনি কি নিশ্চিতভাবে{' '}
                <span className="text-blue-900">
                  {application.applicant.rankBn || application.applicant.rankEn}{' '}
                  {application.applicant.nameBn} ({application.applicant.pNo})
                </span>{' '}
                এর অনুকূলে{' '}
                <span
                  className={
                    mlrStatus === 'granted' ? 'text-emerald-700 underline' : 'text-rose-700 underline'
                  }
                >
                  MLR {mlrStatus === 'granted' ? 'মঞ্জুর' : 'বাতিল'}
                </span>{' '}
                জেনফর্ম প্রকাশ করতে চান?
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div>
                  <span className="text-slate-600 font-semibold">জেনফর্ম নং: </span>
                  <strong className="font-mono">{genformSerial}</strong>
                </div>
                <div>
                  <span className="text-slate-600 font-semibold">কার্যকর তারিখ: </span>
                  <strong className="font-mono">
                    {formatDateDMY(mlrEffectiveDate)} ({timeType})
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMlrConfirm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                >
                  না, ফিরে যান
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMlrConfirm(false);
                    onPublish(previewGenform);
                  }}
                  className={`px-4 py-2 text-white rounded-lg font-bold shadow cursor-pointer ${
                    mlrStatus === 'granted'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-rose-700 hover:bg-rose-800'
                  }`}
                >
                  হ্যাঁ, নিশ্চিত ({mlrStatus === 'granted' ? 'MLR মঞ্জুর' : 'MLR বাতিল'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
