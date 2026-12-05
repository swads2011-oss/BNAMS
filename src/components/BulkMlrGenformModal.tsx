import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import {
  calculateNextGenformSerial,
  getAnnualCycle,
  getGenformMembers,
  toBengaliDigits,
} from '../utils/genformGenerator';
import {
  evaluateMlrEligibility,
  resolveDutyPostingType,
  resolveResidenceType,
  formatDotDateShort,
} from '../utils/mlrHelper';
import { formatDateDMY } from '../utils/dateHelper';
import { ALL_SAILOR_RANKS_FLAT, OFFICIAL_OFFICER_RANKS } from '../data/navyRanks';
import {
  CheckSquare,
  Square,
  CheckCircle2,
  XCircle,
  Search,
  Users,
  Ship,
  Building2,
  X,
  Stamp,
  Filter,
} from 'lucide-react';

interface BulkMlrGenformModalProps {
  accounts: UserRoleProfile[];
  genforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  onIssueGenforms: (newGenforms: OfficialGenformDocument[]) => void;
  onClose: () => void;
}

export const BulkMlrGenformModal: React.FC<BulkMlrGenformModalProps> = ({
  accounts,
  genforms,
  currentUser,
  onIssueGenforms,
  onClose,
}) => {
  const todayIso = new Date().toISOString().split('T')[0];

  const [residenceFilter, setResidenceFilter] = useState<'outside' | 'inside' | 'all'>('outside');
  const [postingFilter, setPostingFilter] = useState<'all' | 'ship' | 'base'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'sailor' | 'officer'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPNos, setSelectedPNos] = useState<string[]>([]);

  // Issuance form fields
  const [effectiveDate, setEffectiveDate] = useState<string>(todayIso);
  const [timeType, setTimeType] = useState<'সকাল' | 'বিকাল'>('সকাল');
  const [signDateIso, setSignDateIso] = useState<string>(todayIso);
  const [shipOrBaseBn, setShipOrBaseBn] = useState<string>(
    currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক'
  );
  const [signatoryName, setSignatoryName] = useState<string>(
    currentUser.nameEn || currentUser.nameBn || 'REGULATING OFFICER'
  );
  const [signatoryRank, setSignatoryRank] = useState<string>(
    currentUser.rank || 'Lt Cdr BN'
  );
  const [signatoryRole, setSignatoryRole] = useState<string>(
    currentUser.role === 'regulating_office'
      ? 'রেগুলেটিং অফিস / for কমান্ডিং অফিসার'
      : 'জেনফর্ম ইস্যু কর্মকর্তা / for কমান্ডিং অফিসার'
  );
  const [serialMode, setSerialMode] = useState<'sequential' | 'shared'>('sequential');
  const [customSharedSerial, setCustomSharedSerial] = useState<string>(() => {
    const nextSailor = calculateNextGenformSerial('sailor', genforms, new Date().getFullYear());
    return nextSailor.serial;
  });

  const targetSignYear = useMemo(() => {
    if (signDateIso && /^\d{4}/.test(signDateIso)) {
      const y = parseInt(signDateIso.slice(0, 4), 10);
      if (!Number.isNaN(y)) return y;
    }
    return new Date().getFullYear();
  }, [signDateIso]);

  const nextOfficerSerialPreview = useMemo(
    () => calculateNextGenformSerial('officer', genforms, targetSignYear).serial,
    [genforms, targetSignYear]
  );
  const nextSailorSerialPreview = useMemo(
    () => calculateNextGenformSerial('sailor', genforms, targetSignYear).serial,
    [genforms, targetSignYear]
  );

  const [issuedBanner, setIssuedBanner] = useState<{
    count: number;
    action: 'granted' | 'cancelled';
    serialsPreview: string;
  } | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    targets: UserRoleProfile[];
    action: 'granted' | 'cancelled';
  } | null>(null);

  // Only Applicant Officers & Sailors (never command/admin accounts)
  const applicantList = useMemo(
    () =>
      accounts.filter(
        (acc) => acc.role === 'applicant_officer' || acc.role === 'applicant_sailor'
      ),
    [accounts]
  );

  // Determine latest MLR Genform status per applicant
  const latestMlrByPNo = useMemo(() => {
    const map = new Map<
      string,
      { status: 'granted' | 'cancelled'; slNo: string; date: string }
    >();
    const sorted = [...genforms].sort((a, b) => {
      const da = a.mlrEffectiveDate || a.publishedAt || '';
      const db = b.mlrEffectiveDate || b.publishedAt || '';
      return db.localeCompare(da);
    });
    for (const g of sorted) {
      const members = getGenformMembers(g);
      const isGranted =
        g.mlrStatus === 'granted' ||
        g.paragraphs.some(
          (p) =>
            p.includes('রসদ ভাতা (MLR) প্রদান') ||
            p.includes('রসদ ভাতা মঞ্জুর') ||
            p.toLowerCase().includes('granted/restored') ||
            p.toLowerCase().includes('granted mlr')
        );
      const isCancelled =
        g.mlrStatus === 'cancelled' ||
        g.paragraphs.some(
          (p) =>
            p.includes('রসদ ভাতা (MLR) বাতিল') ||
            p.includes('রসদ ভাতা বাতিল') ||
            p.toLowerCase().includes('cancelled/stopped') ||
            p.toLowerCase().includes('cancelled mlr')
        );

      if (!isGranted && !isCancelled) continue;

      for (const m of members) {
        const key = (m.pNo || '').trim().toLowerCase();
        if (!key || map.has(key)) continue;
        map.set(key, {
          status: isGranted ? 'granted' : 'cancelled',
          slNo: g.genformSlNo,
          date: formatDotDateShort(g.mlrEffectiveDate || g.signDate),
        });
      }
    }
    return map;
  }, [genforms]);

  const filteredApplicants = useMemo(() => {
    return applicantList.filter((acc) => {
      const res = resolveResidenceType(acc.residenceType);
      const post = resolveDutyPostingType(acc.dutyPostingType, acc.baseUnitBn);

      if (residenceFilter !== 'all' && res !== residenceFilter) return false;
      if (postingFilter !== 'all' && post !== postingFilter) return false;
      if (typeFilter !== 'all' && acc.type !== typeFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const match =
          acc.pNo.toLowerCase().includes(q) ||
          (acc.nameBn || '').toLowerCase().includes(q) ||
          (acc.nameEn || '').toLowerCase().includes(q) ||
          (acc.rankBn || '').toLowerCase().includes(q) ||
          (acc.rank || '').toLowerCase().includes(q) ||
          (acc.baseUnitBn || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [applicantList, residenceFilter, postingFilter, typeFilter, searchTerm]);

  const toggleSelectOne = (pNo: string) => {
    setSelectedPNos((prev) =>
      prev.includes(pNo) ? prev.filter((id) => id !== pNo) : [...prev, pNo]
    );
  };

  const handleSelectAllOutsideVisible = () => {
    const outsidePNos = filteredApplicants
      .filter((acc) => resolveResidenceType(acc.residenceType) === 'outside')
      .map((acc) => acc.pNo);
    setSelectedPNos((prev) => Array.from(new Set([...prev, ...outsidePNos])));
  };

  const handleSelectAllVisible = () => {
    const visiblePNos = filteredApplicants.map((acc) => acc.pNo);
    const allSelected = visiblePNos.length > 0 && visiblePNos.every((p) => selectedPNos.includes(p));
    if (allSelected) {
      setSelectedPNos((prev) => prev.filter((p) => !visiblePNos.includes(p)));
    } else {
      setSelectedPNos((prev) => Array.from(new Set([...prev, ...visiblePNos])));
    }
  };

  const handleClearSelection = () => {
    setSelectedPNos([]);
  };

  const issueForTargets = (targets: UserRoleProfile[], action: 'granted' | 'cancelled') => {
    if (targets.length === 0) return;

    const targetYear = targetSignYear;
    const cycle = getAnnualCycle(targetYear);
    const formattedSignDate = formatDateDMY(signDateIso) || formatDateDMY(todayIso);
    const formattedEffDmy = formatDateDMY(effectiveDate) || effectiveDate;
    const amPm = timeType === 'সকাল' ? 'AM' : 'PM';
    const workingGenforms = [...genforms];
    const generated: OfficialGenformDocument[] = [];

    // যদি 'একই যৌথ জেনফর্ম নং' নির্বাচিত থাকে এবং ১ জনের বেশি থাকে তবে কর্মকর্তা (O/) ও নাবিক (নৌ/) অনুযায়ী যৌথ জেনফর্ম তৈরি হবে
    if (serialMode === 'shared' && targets.length > 1) {
      const officerTargets = targets.filter((t) => t.type === 'officer');
      const sailorTargets = targets.filter((t) => t.type !== 'officer');
      const branchGroups = [
        ...(officerTargets.length > 0 ? [{ allOfficers: true, list: officerTargets }] : []),
        ...(sailorTargets.length > 0 ? [{ allOfficers: false, list: sailorTargets }] : []),
      ];

      branchGroups.forEach(({ allOfficers, list }, gIdx) => {
        const lead = list[0];
        const manualTrim = customSharedSerial.trim();
        const manualMatchesBranch =
          manualTrim &&
          ((allOfficers && manualTrim.startsWith('O/')) ||
            (!allOfficers && !manualTrim.startsWith('O/')));

        const serialToUse = manualMatchesBranch
          ? manualTrim
          : calculateNextGenformSerial(
              allOfficers ? 'officer' : 'sailor',
              workingGenforms,
              targetYear
            ).serial;
        const prefixType: 'O/' | 'নৌ/' = allOfficers ? 'O/' : 'নৌ/';
        const unitClean = (shipOrBaseBn || lead.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক')
          .split('(')[0]
          .trim();

        const paragraphs = allOfficers
          ? [
              action === 'granted'
                ? 'Granted Messing & Living Ration (MLR).'
                : 'Cancelled Messing & Living Ration (MLR).',
            ]
          : [
              action === 'granted'
                ? 'রসদ ভাতা মঞ্জুর করা হইল'
                : 'রসদ ভাতা বাতিল করা হইল',
            ];

        const groupMembers = list.map((person) => ({
          pNo: person.pNo,
          nameBn: person.nameBn || person.nameEn || '',
          nameEn: person.nameEn || person.nameBn || '',
          rankBn: person.rankBn || person.rank || '',
          rankEn: person.rankEn || person.rank || '',
        }));

        const sharedDoc: OfficialGenformDocument = {
          id: `gf_mlr_group_${Date.now()}_${gIdx}_${Math.random().toString(36).slice(2, 6)}`,
          formNoBn: 'বাঃ নৌঃ - ২৩৮',
          formRefBn: 'এফ (পিএ)-২৩',
          pNo: lead.pNo,
          nameEn: (lead.nameEn || lead.nameBn).toUpperCase(),
          nameBn: lead.nameBn || lead.nameEn,
          genformSlNo: serialToUse,
          prefixType,
          rankWithDecorations: allOfficers
            ? lead.rankEn || lead.rank || 'Officer BN'
            : lead.rankBn || lead.rank || 'নাবিক',
          paragraphs,
          timeType,
          effectiveDateTime: `${amPm} ${formattedEffDmy}`,
          signatoryName,
          signatoryRank,
          signatoryRole,
          shipOrBaseBn: shipOrBaseBn || unitClean,
          signDate: formattedSignDate,
          annualCycle: allOfficers ? cycle.cycleEn : cycle.cycleBn,
          annualCycleYear: targetYear,
          groupMembers,
          category: 'other',
          categoryTitleBn:
            action === 'granted'
              ? `রসদ ভাতা (MLR) মঞ্জুর (${toBengaliDigits(list.length)} জন যৌথ)`
              : `রসদ ভাতা (MLR) বাতিল (${toBengaliDigits(list.length)} জন যৌথ)`,
          publishedAt: new Date().toISOString(),
          mlrStatus: action,
          mlrEffectiveDate: effectiveDate,
        };

        workingGenforms.unshift(sharedDoc);
        generated.push(sharedDoc);
      });

      onIssueGenforms(generated);
      setIssuedBanner({
        count: targets.length,
        action,
        serialsPreview: generated
          .map(
            (g) =>
              `${g.genformSlNo} (${toBengaliDigits(g.groupMembers?.length || 1)} জন যৌথ)`
          )
          .join(', '),
      });
      return;
    }

    for (const person of targets) {
      const isOfficer = person.type === 'officer';
      let serialToUse = customSharedSerial.trim();

      if (serialMode === 'sequential' || !serialToUse) {
        const nextSl = calculateNextGenformSerial(
          isOfficer ? 'officer' : 'sailor',
          workingGenforms,
          targetYear
        );
        serialToUse = nextSl.serial;
      }

      const prefixType: 'O/' | 'নৌ/' = serialToUse.startsWith('O/') ? 'O/' : isOfficer ? 'O/' : 'নৌ/';
      const unitClean = (person.baseUnitBn || shipOrBaseBn).split('(')[0].trim();

      const paragraphs = isOfficer
        ? [
            action === 'granted'
              ? 'Granted Messing & Living Ration (MLR).'
              : 'Cancelled Messing & Living Ration (MLR).',
          ]
        : [
            action === 'granted'
              ? 'রসদ ভাতা মঞ্জুর করা হইল'
              : 'রসদ ভাতা বাতিল করা হইল',
          ];

      const newDoc: OfficialGenformDocument = {
        id: `gf_mlr_${person.pNo}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        formNoBn: 'বাঃ নৌঃ - ২৩৮',
        formRefBn: 'এফ (পিএ)-২৩',
        pNo: person.pNo,
        nameEn: (person.nameEn || person.nameBn).toUpperCase(),
        nameBn: person.nameBn || person.nameEn,
        genformSlNo: serialToUse,
        prefixType,
        rankWithDecorations: isOfficer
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
        paragraphs,
        timeType,
        effectiveDateTime: `${amPm} ${formattedEffDmy}`,
        signatoryName,
        signatoryRank,
        signatoryRole,
        shipOrBaseBn: shipOrBaseBn || unitClean,
        signDate: formattedSignDate,
        annualCycle: isOfficer ? cycle.cycleEn : cycle.cycleBn,
        annualCycleYear: targetYear,
        category: 'other',
        categoryTitleBn:
          action === 'granted'
            ? 'রসদ ভাতা (MLR) মঞ্জুর'
            : 'রসদ ভাতা (MLR) বাতিল',
        publishedAt: new Date().toISOString(),
        mlrStatus: action,
        mlrEffectiveDate: effectiveDate,
      };

      workingGenforms.unshift(newDoc);
      generated.push(newDoc);
    }

    onIssueGenforms(generated);
    setIssuedBanner({
      count: generated.length,
      action,
      serialsPreview: generated
        .slice(0, 4)
        .map((g) => g.genformSlNo)
        .join(', ') + (generated.length > 4 ? ` (+আরও ${generated.length - 4}টি)` : ''),
    });
  };

  const selectedTargets = useMemo(
    () => applicantList.filter((a) => selectedPNos.includes(a.pNo)),
    [applicantList, selectedPNos]
  );

  const modalContent = (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Stamp className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-amber-300">
                MLR মঞ্জুর ও বাতিল ব্যবস্থাপনা (জেনফর্ম ইস্যু সেল ও রেগুলেটিং অফিস)
              </h3>
              <p className="text-[11px] text-slate-300">
                জাহাজ বা ঘাঁটিতে কর্মরত বাহিরে বসবাসকারী সকলকে একত্রে অথবা টিক মার্ক দিয়ে একক/একাধিক জেনফর্ম (বাঃ নৌঃ ২৩৮) জারি করে MLR মঞ্জুর ও বাতিল করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-rose-800 hover:bg-rose-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            বন্ধ
          </button>
        </div>

        {/* Issuance Parameters Strip */}
        <div className="px-5 py-3 bg-blue-50/80 border-b border-blue-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div>
            <label className="block font-bold text-blue-950 mb-1">MLR কার্যকর তারিখ *</label>
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full p-1.5 border border-blue-300 rounded bg-white font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-blue-950 mb-1">সময় (AM/PM) *</label>
            <select
              value={timeType}
              onChange={(e) => setTimeType(e.target.value as 'সকাল' | 'বিকাল')}
              className="w-full p-1.5 border border-blue-300 rounded bg-white font-bold"
            >
              <option value="সকাল">সকাল (AM)</option>
              <option value="বিকাল">বিকাল (PM)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-blue-950 mb-1">জেনফর্ম স্বাক্ষরের তারিখ</label>
            <input
              type="date"
              value={signDateIso}
              onChange={(e) => setSignDateIso(e.target.value)}
              className="w-full p-1.5 border border-blue-300 rounded bg-white font-mono"
            />
          </div>

          <div>
            <label className="block font-bold text-blue-950 mb-1">জেনফর্ম নম্বর পদ্ধতি</label>
            <select
              value={serialMode}
              onChange={(e) => setSerialMode(e.target.value as 'sequential' | 'shared')}
              className="w-full p-1.5 border border-blue-300 rounded bg-white font-semibold"
            >
              <option value="sequential">স্বয়ংক্রিয় ক্রমিক নং (আলাদা)</option>
              <option value="shared">একই যৌথ জেনফর্ম নং (সকলের)</option>
            </select>
          </div>

          {serialMode === 'shared' ? (
            <div>
              <label className="block font-bold text-blue-950 mb-1">যৌথ জেনফর্ম নং (ম্যানুয়াল)</label>
              <input
                type="text"
                value={customSharedSerial}
                onChange={(e) => setCustomSharedSerial(e.target.value)}
                placeholder="নৌ/১ বা O/1"
                className="w-full p-1.5 border border-blue-300 rounded bg-white font-mono font-bold"
              />
            </div>
          ) : (
            <div>
              <label className="block font-bold text-blue-950 mb-1">জাহাজ / ঘাঁটির নাম</label>
              <input
                type="text"
                value={shipOrBaseBn}
                onChange={(e) => setShipOrBaseBn(e.target.value)}
                className="w-full p-1.5 border border-blue-300 rounded bg-white font-semibold"
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-blue-950 mb-1">স্বাক্ষরকারী (নাম ও পদবী)</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={signatoryName}
                onChange={(e) => setSignatoryName(e.target.value)}
                placeholder="নাম"
                className="w-1/2 p-1.5 border border-blue-300 rounded bg-white text-[11px]"
                title="স্বাক্ষরকারীর নাম"
              />
              <input
                type="text"
                list="bulk-mlr-signatory-ranks"
                value={signatoryRank}
                onChange={(e) => setSignatoryRank(e.target.value)}
                placeholder="পদবী"
                className="w-1/2 p-1.5 border border-blue-300 rounded bg-white text-[11px]"
                title="কর্মকর্তা বা নাবিক পদবী নির্বাচন/লিখুন"
              />
              <datalist id="bulk-mlr-signatory-ranks">
                {OFFICIAL_OFFICER_RANKS.map((r) => (
                  <option key={`bm-en-${r.code}`} value={`${r.code} BN`} />
                ))}
                {OFFICIAL_OFFICER_RANKS.map((r) => (
                  <option key={`bm-bn-${r.code}`} value={`${r.nameBn} বিএন`} />
                ))}
                {ALL_SAILOR_RANKS_FLAT.map((sr) => (
                  <option key={`bm-sr-${sr}`} value={sr} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-blue-950 border-t border-blue-200/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">পরবর্তী স্বয়ংক্রিয় ক্রমিক ({toBengaliDigits(targetSignYear)}):</span>
              <span className="px-2 py-0.5 bg-white border border-blue-300 rounded font-mono font-bold text-blue-900">
                কর্মকর্তা: {nextOfficerSerialPreview}
              </span>
              <span className="px-2 py-0.5 bg-white border border-emerald-300 rounded font-mono font-bold text-emerald-900">
                নাবিক: {nextSailorSerialPreview}
              </span>
            </div>
            <span className="text-[10.5px] text-slate-600">
              * ০১ জানুয়ারি – ৩১ ডিসেম্বর প্রতি বছর কর্মকর্তা (O/1) ও নাবিক (নৌ/১) আলাদা সিরিয়াল থেকে শুরু হয়
            </span>
          </div>
        </div>

        {/* Success Feedback Banner */}
        {issuedBanner && (
          <div className="px-5 py-2.5 bg-emerald-100 border-b border-emerald-300 text-emerald-950 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>
              ✅ সফলভাবে {toBengaliDigits(issuedBanner.count)} জন সদস্যের অনুকূলে{' '}
              {issuedBanner.action === 'granted' ? 'MLR মঞ্জুর' : 'MLR বাতিল'} জেনফর্ম (
              {issuedBanner.serialsPreview}) জারি করা হয়েছে। মাসিক MLR তালিকা স্বয়ংক্রিয়ভাবে হালনাগাদ হয়েছে।
            </span>
            <button
              type="button"
              onClick={() => setIssuedBanner(null)}
              className="text-emerald-900 underline cursor-pointer"
            >
              ঠিক আছে
            </button>
          </div>
        )}

        {/* Filters & Quick Bulk Controls */}
        <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="P/O নং, নাম বা ইউনিট খুঁজুন..."
                className="w-full pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
              />
            </div>

            <select
              value={residenceFilter}
              onChange={(e) => setResidenceFilter(e.target.value as 'outside' | 'inside' | 'all')}
              className="p-1.5 border border-slate-300 rounded-md bg-white font-bold text-slate-800"
            >
              <option value="outside">বসবাস: বাহিরে বসবাসকারী (Outside)</option>
              <option value="inside">বসবাস: ভিতরে বসবাসকারী (Inside)</option>
              <option value="all">বসবাস: সকল সদস্য</option>
            </select>

            <select
              value={postingFilter}
              onChange={(e) => setPostingFilter(e.target.value as 'all' | 'ship' | 'base')}
              className="p-1.5 border border-slate-300 rounded-md bg-white font-semibold"
            >
              <option value="all">কর্মস্থল: জাহাজ ও ঘাঁটি সকল</option>
              <option value="ship">কর্মস্থল: শুধুমাত্র জাহাজ (Ship)</option>
              <option value="base">কর্মস্থল: শুধুমাত্র ঘাঁটি (Base)</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'sailor' | 'officer')}
              className="p-1.5 border border-slate-300 rounded-md bg-white font-semibold"
            >
              <option value="all">শ্রেণি: কর্মকর্তা ও নাবিক সকল</option>
              <option value="sailor">শ্রেণি: শুধুমাত্র নাবিক</option>
              <option value="officer">শ্রেণি: শুধুমাত্র কর্মকর্তা</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllOutsideVisible}
                className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-md font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-amber-300" />
                বাহিরে বসবাসকারী সকলকে টিক দিন
              </button>
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="px-3 py-1.5 bg-white hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                তালিকার সকল টিক / আনটিক
              </button>
              {selectedPNos.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-md font-semibold cursor-pointer"
                >
                  সিলেকশন মুছুন ({toBengaliDigits(selectedPNos.length)})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedTargets.length === 0}
                onClick={() => setPendingAction({ targets: selectedTargets, action: 'granted' })}
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                নির্বাচিত ({toBengaliDigits(selectedTargets.length)} জন) — MLR মঞ্জুর ও জেনফর্ম জারি
              </button>

              <button
                type="button"
                disabled={selectedTargets.length === 0}
                onClick={() => setPendingAction({ targets: selectedTargets, action: 'cancelled' })}
                className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-40 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <XCircle className="w-4 h-4" />
                নির্বাচিত ({toBengaliDigits(selectedTargets.length)} জন) — MLR বাতিল ও জেনফর্ম জারি
              </button>
            </div>
          </div>
        </div>

        {/* Applicants Checkbox List */}
        <div className="flex-1 overflow-auto p-4 bg-white">
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="border border-slate-700 p-2 w-10 text-center">টিক</th>
                <th className="border border-slate-700 p-2 text-center w-24">পি/ও নং</th>
                <th className="border border-slate-700 p-2 text-left">নাম ও পদবী</th>
                <th className="border border-slate-700 p-2 text-center">কর্মস্থল (জাহাজ/ঘাঁটি)</th>
                <th className="border border-slate-700 p-2 text-center">বসবাস ও প্রাপ্যতা</th>
                <th className="border border-slate-700 p-2 text-center">সর্বশেষ MLR জেনফর্ম</th>
                <th className="border border-slate-700 p-2 text-center w-40">একক জারি (Single)</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 border border-slate-200">
                    বর্তমান ফিল্টারে কোনো আবেদনকারী কর্মকর্তা বা নাবিক পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((person) => {
                  const isChecked = selectedPNos.includes(person.pNo);
                  const elig = evaluateMlrEligibility({
                    type: person.type,
                    residenceType: person.residenceType,
                    dutyPostingType: person.dutyPostingType,
                    baseUnitBn: person.baseUnitBn,
                  });
                  const latestGf = latestMlrByPNo.get(person.pNo.toLowerCase());

                  return (
                    <tr
                      key={person.id}
                      className={`transition-colors ${
                        isChecked ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="border border-slate-200 p-2 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(person.pNo)}
                          className="p-1 rounded hover:bg-blue-100 cursor-pointer inline-flex items-center justify-center"
                          title={isChecked ? 'আনটিক করুন' : 'টিক দিন'}
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-blue-900" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </td>

                      <td
                        onClick={() => toggleSelectOne(person.pNo)}
                        className="border border-slate-200 p-2 text-center font-mono font-bold text-slate-900 cursor-pointer"
                      >
                        {person.pNo}
                      </td>

                      <td
                        onClick={() => toggleSelectOne(person.pNo)}
                        className="border border-slate-200 p-2 cursor-pointer"
                      >
                        <div className="font-bold text-slate-900">
                          {person.rankBn || person.rank} {person.nameBn}
                        </div>
                        <div className="text-[10.5px] text-slate-500">
                          {person.rank} {person.nameEn}
                        </div>
                      </td>

                      <td className="border border-slate-200 p-2 text-center">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                          {elig.dutyPostingType === 'ship' ? (
                            <Ship className="w-3 h-3 text-blue-800" />
                          ) : (
                            <Building2 className="w-3 h-3 text-teal-800" />
                          )}
                          <span>{elig.dutyPostingType === 'ship' ? 'জাহাজ' : 'ঘাঁটি'}</span>
                        </div>
                        <div className="text-[10px] text-slate-600 mt-0.5 line-clamp-1">
                          {person.baseUnitBn}
                        </div>
                      </td>

                      <td className="border border-slate-200 p-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold text-[10.5px] ${
                            elig.eligible
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : elig.residenceType === 'outside'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {elig.residenceType === 'outside' ? 'বাহিরে' : 'ভিতরে'} ·{' '}
                          {elig.eligible ? 'MLR প্রাপ্য' : 'প্রাপ্য নয়'}
                        </span>
                      </td>

                      <td className="border border-slate-200 p-2 text-center">
                        {latestGf ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-mono text-[10.5px] font-bold ${
                              latestGf.status === 'granted'
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : 'bg-rose-100 text-rose-900 border border-rose-300'
                            }`}
                          >
                            {latestGf.status === 'granted' ? 'মঞ্জুর' : 'বাতিল'} · {latestGf.slNo} ({latestGf.date})
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10.5px]">কোনো MLR জেনফর্ম নেই</span>
                        )}
                      </td>

                      <td className="border border-slate-200 p-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPendingAction({ targets: [person], action: 'granted' })}
                            className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-bold text-[10.5px] cursor-pointer"
                            title="শুধুমাত্র এই সদস্যের অনুকূলে MLR মঞ্জুর জেনফর্ম জারি"
                          >
                            মঞ্জুর
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingAction({ targets: [person], action: 'cancelled' })}
                            className="px-2 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded font-bold text-[10.5px] cursor-pointer"
                            title="শুধুমাত্র এই সদস্যের MLR বাতিল জেনফর্ম জারি"
                          >
                            বাতিল
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Info */}
        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-900" />
            <span>
              প্রদর্শিত: <strong>{toBengaliDigits(filteredApplicants.length)} জন</strong> · নির্বাচিত (টিক):{' '}
              <strong className="text-blue-900">{toBengaliDigits(selectedTargets.length)} জন</strong>
            </span>
          </div>
          <span>
            জারিকৃত প্রতিটি MLR জেনফর্ম (বাঃ নৌঃ ২৩৮) স্বয়ংক্রিয়ভাবে আর্কাইভ ও মাসিক MLR, TJRA &amp; LRA তালিকায় সংযুক্ত হবে।
          </span>
        </div>

        {/* Confirmation Dialog before Granting / Cancelling MLR */}
        {pendingAction && (
          <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-md w-full overflow-hidden">
              <div
                className={`px-5 py-3.5 text-white flex items-center gap-2.5 ${
                  pendingAction.action === 'granted' ? 'bg-emerald-800' : 'bg-rose-800'
                }`}
              >
                {pendingAction.action === 'granted' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-200 shrink-0" />
                )}
                <h4 className="font-bold text-sm">
                  {pendingAction.action === 'granted'
                    ? 'MLR মঞ্জুর করার পূর্বে নিশ্চিত করুন'
                    : 'MLR বাতিল করার পূর্বে নিশ্চিত করুন'}
                </h4>
              </div>

              <div className="p-5 space-y-3 text-xs text-slate-800">
                <p className="font-bold text-sm text-slate-900">
                  আপনি কি নিশ্চিতভাবে{' '}
                  <span className="text-blue-900">
                    {toBengaliDigits(pendingAction.targets.length)} জন
                  </span>{' '}
                  সদস্যের অনুকূলে{' '}
                  <span
                    className={
                      pendingAction.action === 'granted'
                        ? 'text-emerald-700 underline'
                        : 'text-rose-700 underline'
                    }
                  >
                    MLR {pendingAction.action === 'granted' ? 'মঞ্জুর' : 'বাতিল'}
                  </span>{' '}
                  জেনফর্ম জারি করতে চান?
                </p>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <div>
                    <span className="font-semibold text-slate-600">কার্যকর তারিখ: </span>
                    <strong className="font-mono">
                      {toBengaliDigits(formatDateDMY(effectiveDate))} ({timeType})
                    </strong>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-600">জেনফর্ম নং পদ্ধতি: </span>
                    <strong>
                      {serialMode === 'sequential'
                        ? 'স্বয়ংক্রিয় ক্রমিক নং'
                        : `যৌথ নং (${customSharedSerial})`}
                    </strong>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-600">নির্বাচিত সদস্য: </span>
                    <div className="mt-1 space-y-0.5 text-[11px] font-semibold text-slate-900">
                      {pendingAction.targets.slice(0, 4).map((p) => (
                        <div key={p.pNo}>
                          • {p.rankBn || p.rank} {p.nameBn} ({p.pNo})
                        </div>
                      ))}
                      {pendingAction.targets.length > 4 && (
                        <div className="text-blue-900 font-bold">
                          ... এবং আরও {toBengaliDigits(pendingAction.targets.length - 4)} জন সদস্য
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingAction(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                  >
                    না, ফিরে যান
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const { targets, action } = pendingAction;
                      setPendingAction(null);
                      issueForTargets(targets, action);
                    }}
                    className={`px-4 py-2 text-white rounded-lg font-bold shadow cursor-pointer flex items-center gap-1.5 ${
                      pendingAction.action === 'granted'
                        ? 'bg-emerald-700 hover:bg-emerald-800'
                        : 'bg-rose-700 hover:bg-rose-800'
                    }`}
                  >
                    {pendingAction.action === 'granted' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>
                      হ্যাঁ, নিশ্চিত ({pendingAction.action === 'granted' ? 'MLR মঞ্জুর' : 'MLR বাতিল'})
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
