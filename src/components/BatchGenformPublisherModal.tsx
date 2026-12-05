import React, { useMemo, useState, useEffect } from 'react';
import {
  Application,
  ApplicationCategory,
  GenformGroupMember,
  OfficialGenformDocument,
  UserRoleProfile,
} from '../types/navy';
import {
  calculateNextGenformSerial,
  generateGenformFromApplication,
  getAnnualCycle,
  toBengaliDigits,
} from '../utils/genformGenerator';
import { formatDateDMY } from '../utils/dateHelper';
import { GenformDocumentView } from './GenformDocumentView';
import { SignatureUploadInput } from './SignatureUploadInput';
import { ALL_SAILOR_RANKS_FLAT, OFFICIAL_OFFICER_RANKS } from '../data/navyRanks';
import {
  FileCheck,
  Stamp,
  Users,
  Layers,
  Plus,
  Trash2,
  Eye,
  Shield,
  Check,
  X,
  Calendar,
  AlertCircle,
} from 'lucide-react';

interface BatchGenformPublisherModalProps {
  applications: Application[];
  existingGenforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  onPublishBatch: (docs: OfficialGenformDocument[]) => void;
  onClose: () => void;
}

type BatchGenformMode = 'joint' | 'by_category' | 'individual';

interface DraftGenformItem {
  key: string;
  labelBn: string;
  rankType: 'officer' | 'sailor';
  category: ApplicationCategory;
  categoryTitleBn: string;
  apps: Application[];
  serialNo: string;
  paragraphs: string[];
}

const CATEGORY_LABEL_BN: Record<ApplicationCategory, string> = {
  transfer: 'স্থায়ী বদলি ও পদায়ন',
  temporary_transfer: 'অস্থায়ী বদলি (TAD)',
  leave: 'ছুটি মঞ্জুরি',
  marriage: 'বিবাহ ও পারিবারিক ভাতা',
  education: 'শিক্ষা সহায়ক ভাতা',
  retirement: 'অবসর / এলপিআর',
  ta_da: 'ভ্রমণ ও দৈনিক ভাতা',
  clothing: 'ক্লোথিং পরিবর্তন',
  other: 'বিবিধ প্রশাসনিক আদেশ',
};

const CATEGORY_LABEL_EN: Record<ApplicationCategory, string> = {
  transfer: 'Transfer & Posting',
  temporary_transfer: 'Temporary Duty (TAD)',
  leave: 'Leave Sanction',
  marriage: 'Marriage & Family Allowance',
  education: 'Children Education Allowance',
  retirement: 'Retirement / LPR',
  ta_da: 'TA / DA Sanction',
  clothing: 'Clothing Exchange',
  other: 'Administrative Order',
};

function formatSerialFromStart(
  prefix: 'O/' | 'নৌ/',
  startNum: number,
  offset: number
): string {
  const num = startNum + offset;
  return prefix === 'O/' ? `O/${num}` : `নৌ/${toBengaliDigits(num)}`;
}

function buildCombinedParagraphs(
  apps: Application[],
  existingGenforms: OfficialGenformDocument[],
  rankType: 'officer' | 'sailor'
): string[] {
  const uniqueCategories = new Set(apps.map((a) => a.category));
  const isMixedOrMulti = apps.length > 1;
  const collected: string[] = [];
  const seen = new Set<string>();

  apps.forEach((app) => {
    const isOff = app.applicant.type === 'officer';
    const generated = generateGenformFromApplication(
      app,
      isOff ? 'O/1' : 'নৌ/১',
      undefined,
      existingGenforms
    );
    const idPrefix =
      isMixedOrMulti && (uniqueCategories.size > 1 || generated.paragraphs.length > 0)
        ? isOff
          ? `[P.No ${app.applicant.pNo} ${app.applicant.rankEn || app.applicant.rankBn} · ${
              CATEGORY_LABEL_EN[app.category] || app.category
            }] `
          : `[সঃ সংখ্যা ${toBengaliDigits(app.applicant.pNo)} ${app.applicant.rankBn || app.applicant.rankEn} · ${
              CATEGORY_LABEL_BN[app.category] || app.category
            }] `
        : '';

    generated.paragraphs.forEach((rawP) => {
      const clean = rawP.trim();
      if (!clean) return;
      const line = uniqueCategories.size > 1 ? `${idPrefix}${clean}` : clean;
      if (!seen.has(line)) {
        seen.add(line);
        collected.push(line);
      }
    });
  });

  return collected.length > 0
    ? collected
    : [
        rankType === 'officer'
          ? 'Necessary order promulgated in accordance with Naval Regulations.'
          : 'নৌবাহিনীর বিধি মোতাবেক প্রয়োজনীয় আদেশ জারি করা হইল।',
      ];
}

export const BatchGenformPublisherModal: React.FC<BatchGenformPublisherModalProps> = ({
  applications,
  existingGenforms,
  currentUser,
  onPublishBatch,
  onClose,
}) => {
  const currentYear = new Date().getFullYear();
  const annualCycle = getAnnualCycle(currentYear);
  const todayStr = formatDateDMY(new Date());

  const [mode, setMode] = useState<BatchGenformMode>('joint');
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [previewIdx, setPreviewIdx] = useState<number>(0);

  // Common metadata
  const [timeType, setTimeType] = useState<'সকাল' | 'বিকাল'>('বিকাল');
  const [effectiveDateTime, setEffectiveDateTime] = useState<string>(
    `PM ${applications[0]?.details.preferredDate || applications[0]?.details.startDate || todayStr}`
  );
  const [signDate, setSignDate] = useState<string>(todayStr);
  const [shipOrBaseBn, setShipOrBaseBn] = useState<string>(
    applications[0]?.applicant.currentUnitBn || currentUser.baseUnitBn || 'বাঃ নৌঃ জাঃ হাজী মহসীন'
  );
  const [signatoryName, setSignatoryName] = useState<string>(
    currentUser.nameEn || currentUser.nameBn || 'M S R SAID'
  );
  const [signatoryRank, setSignatoryRank] = useState<string>(
    currentUser.rankEn || currentUser.rankBn || 'Lt BN'
  );
  const [signatoryRole, setSignatoryRole] = useState<string>('for কমান্ডিং অফিসার');
  const [signatureImageUrl, setSignatureImageUrl] = useState<string>(
    currentUser.signatureUrl || ''
  );
  const [mlrStatus, setMlrStatus] = useState<'none' | 'granted' | 'cancelled'>('none');
  const [mlrEffectiveDate, setMlrEffectiveDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Draft groups state rebuilt when mode changes
  const buildDrafts = (targetMode: BatchGenformMode): DraftGenformItem[] => {
    const officerBase = calculateNextGenformSerial('officer', existingGenforms, currentYear);
    const sailorBase = calculateNextGenformSerial('sailor', existingGenforms, currentYear);
    let officerOffset = 0;
    let sailorOffset = 0;

    const nextSerialFor = (rankType: 'officer' | 'sailor'): string => {
      if (rankType === 'officer') {
        const s = formatSerialFromStart('O/', officerBase.number, officerOffset);
        officerOffset += 1;
        return s;
      }
      const s = formatSerialFromStart('নৌ/', sailorBase.number, sailorOffset);
      sailorOffset += 1;
      return s;
    };

    if (targetMode === 'individual') {
      return applications.map((app) => {
        const rankType = app.applicant.type === 'officer' ? 'officer' : 'sailor';
        const serial = nextSerialFor(rankType);
        const gen = generateGenformFromApplication(app, serial, undefined, existingGenforms);
        return {
          key: `ind_${app.id}`,
          labelBn: `${app.trackingNumber} · ${app.applicant.nameBn} (${CATEGORY_LABEL_BN[app.category]})`,
          rankType,
          category: app.category,
          categoryTitleBn: app.titleBn,
          apps: [app],
          serialNo: serial,
          paragraphs: gen.paragraphs,
        };
      });
    }

    if (targetMode === 'by_category') {
      const grouped = new Map<string, Application[]>();
      applications.forEach((app) => {
        const rt = app.applicant.type === 'officer' ? 'officer' : 'sailor';
        const gKey = `${rt}::${app.category}`;
        const list = grouped.get(gKey) || [];
        list.push(app);
        grouped.set(gKey, list);
      });
      return Array.from(grouped.entries()).map(([gKey, groupApps]) => {
        const rt = groupApps[0].applicant.type === 'officer' ? 'officer' : 'sailor';
        const cat = groupApps[0].category;
        const serial = nextSerialFor(rt);
        return {
          key: `cat_${gKey}`,
          labelBn: `${CATEGORY_LABEL_BN[cat]} (${toBengaliDigits(groupApps.length)}টি আবেদন · ${
            rt === 'officer' ? 'কর্মকর্তা' : 'নাবিক'
          })`,
          rankType: rt,
          category: cat,
          categoryTitleBn: `${CATEGORY_LABEL_BN[cat]} (যৌথ সাধারণ তথ্য)`,
          apps: groupApps,
          serialNo: serial,
          paragraphs: buildCombinedParagraphs(groupApps, existingGenforms, rt),
        };
      });
    }

    // Mode: 'joint' (Group all officers together & all sailors together — if all one branch, 1 combined joint Genform!)
    const officerApps = applications.filter((a) => a.applicant.type === 'officer');
    const sailorApps = applications.filter((a) => a.applicant.type !== 'officer');
    const drafts: DraftGenformItem[] = [];

    if (officerApps.length > 0) {
      const serial = nextSerialFor('officer');
      const uniqueCats = Array.from(new Set(officerApps.map((a) => a.category)));
      const titleBn =
        uniqueCats.length === 1
          ? CATEGORY_LABEL_BN[uniqueCats[0]]
          : `সমন্বিত সাধারণ তথ্য (${uniqueCats.map((c) => CATEGORY_LABEL_BN[c]).join(' ও ')})`;
      drafts.push({
        key: 'joint_officer',
        labelBn: `যৌথ জেনফর্ম — কর্মকর্তা (${toBengaliDigits(officerApps.length)}টি আবেদন)`,
        rankType: 'officer',
        category: uniqueCats[0],
        categoryTitleBn: titleBn,
        apps: officerApps,
        serialNo: serial,
        paragraphs: buildCombinedParagraphs(officerApps, existingGenforms, 'officer'),
      });
    }

    if (sailorApps.length > 0) {
      const serial = nextSerialFor('sailor');
      const uniqueCats = Array.from(new Set(sailorApps.map((a) => a.category)));
      const titleBn =
        uniqueCats.length === 1
          ? CATEGORY_LABEL_BN[uniqueCats[0]]
          : `সমন্বিত সাধারণ তথ্য (${uniqueCats.map((c) => CATEGORY_LABEL_BN[c]).join(' ও ')})`;
      drafts.push({
        key: 'joint_sailor',
        labelBn: `যৌথ জেনফর্ম — নাবিক (${toBengaliDigits(sailorApps.length)}টি আবেদন)`,
        rankType: 'sailor',
        category: uniqueCats[0],
        categoryTitleBn: titleBn,
        apps: sailorApps,
        serialNo: serial,
        paragraphs: buildCombinedParagraphs(sailorApps, existingGenforms, 'sailor'),
      });
    }

    return drafts;
  };

  const [drafts, setDrafts] = useState<DraftGenformItem[]>(() => buildDrafts('joint'));
  const [newParagraphInputs, setNewParagraphInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setDrafts(buildDrafts(mode));
    setPreviewIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, applications]);

  const handleUpdateDraftSerial = (key: string, serialNo: string) => {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, serialNo } : d)));
  };

  const handleUpdateParagraph = (key: string, pIdx: number, text: string) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.key !== key) return d;
        const nextP = [...d.paragraphs];
        nextP[pIdx] = text;
        return { ...d, paragraphs: nextP };
      })
    );
  };

  const handleRemoveParagraph = (key: string, pIdx: number) => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.key === key
          ? { ...d, paragraphs: d.paragraphs.filter((_, idx) => idx !== pIdx) }
          : d
      )
    );
  };

  const handleAddParagraph = (key: string) => {
    const val = (newParagraphInputs[key] || '').trim();
    if (!val) return;
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, paragraphs: [...d.paragraphs, val] } : d))
    );
    setNewParagraphInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const builtDocuments: OfficialGenformDocument[] = useMemo(() => {
    const nowIso = new Date().toISOString();
    return drafts.map((d, idx) => {
      const leadApp = d.apps[0];
      const members: GenformGroupMember[] = d.apps.map((app) => ({
        pNo: app.applicant.pNo,
        nameBn: app.applicant.nameBn || app.applicant.nameEn || '',
        nameEn: app.applicant.nameEn || app.applicant.nameBn || '',
        rankBn: app.applicant.rankBn || app.applicant.rankEn || '',
        rankEn: app.applicant.rankEn || app.applicant.rankBn || '',
        applicationId: app.id,
      }));

      const finalParagraphs = [...d.paragraphs];
      if (
        mlrStatus === 'granted' &&
        !finalParagraphs.some(
          (p) => p.includes('রসদ ভাতা মঞ্জুর') || p.includes('Messing & Living Ration (MLR)')
        )
      ) {
        finalParagraphs.push(
          d.rankType === 'officer'
            ? 'Granted Messing & Living Ration (MLR).'
            : 'রসদ ভাতা মঞ্জুর করা হইল'
        );
      } else if (
        mlrStatus === 'cancelled' &&
        !finalParagraphs.some(
          (p) => p.includes('রসদ ভাতা বাতিল') || p.includes('Messing & Living Ration (MLR)')
        )
      ) {
        finalParagraphs.push(
          d.rankType === 'officer'
            ? 'Cancelled Messing & Living Ration (MLR).'
            : 'রসদ ভাতা বাতিল করা হইল'
        );
      }

      const leadRankOfficer = leadApp.applicant.rankEn
        ? leadApp.applicant.rankEn.includes('BN')
          ? leadApp.applicant.rankEn
          : `${leadApp.applicant.rankEn}, BN`
        : leadApp.applicant.rankBn || '';

      return {
        id: `gf_batch_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        formNoBn: 'বাঃ নৌঃ - ২৩৮',
        formRefBn: 'এফ (পিএ)-২৩',
        pNo: leadApp.applicant.pNo,
        nameEn: (leadApp.applicant.nameEn || leadApp.applicant.nameBn).toUpperCase(),
        nameBn: leadApp.applicant.nameBn || leadApp.applicant.nameEn,
        genformSlNo: d.serialNo,
        prefixType: d.rankType === 'officer' ? 'O/' : 'নৌ/',
        rankWithDecorations:
          d.rankType === 'officer'
            ? leadRankOfficer
            : leadApp.applicant.rankBn || leadApp.applicant.rankEn || '',
        paragraphs: finalParagraphs,
        timeType,
        effectiveDateTime,
        signatoryName,
        signatoryRank,
        signatoryRole,
        signatureImageUrl,
        shipOrBaseBn,
        signDate,
        annualCycle: d.rankType === 'officer' ? annualCycle.cycleEn : annualCycle.cycleBn,
        annualCycleYear: currentYear,
        isManuallyEdited: true,
        applicationId: leadApp.id,
        linkedApplicationIds: d.apps.map((a) => a.id),
        groupMembers: members,
        category: d.category,
        categoryTitleBn: d.categoryTitleBn,
        publishedAt: nowIso,
        mlrStatus,
        mlrEffectiveDate: mlrStatus === 'none' ? undefined : mlrEffectiveDate,
      };
    });
  }, [
    drafts,
    mlrStatus,
    mlrEffectiveDate,
    timeType,
    effectiveDateTime,
    signatoryName,
    signatoryRank,
    signatoryRole,
    signatureImageUrl,
    shipOrBaseBn,
    signDate,
    annualCycle.cycleBn,
    currentYear,
  ]);

  const activePreviewDoc = builtDocuments[previewIdx] || builtDocuments[0];

  const distinctCategories = Array.from(new Set(applications.map((a) => a.category)));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[93vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base">
                  ব্যাচ ও বহুমুখী ক্যাটাগরী জেনফর্ম (বাঃ নৌঃ ২৩৮) জারিকরণ
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-900 text-amber-300 border border-blue-700">
                  {toBengaliDigits(applications.length)}টি অনুমোদিত আবেদন নির্বাচিত
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                নির্বাহী কর্মকর্তার ব্যাচ অনুমোদনের মতোই একত্রে যৌথ, ক্যাটাগরী ভিত্তিক বা আলাদা ক্রমিক জেনফর্ম জারি করুন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  activeTab === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                বিন্যাস ও সম্পাদনা
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer ${
                  activeTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                প্রিভিউ ({toBengaliDigits(builtDocuments.length)}টি)
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-slate-50 space-y-5 text-xs">
          {activeTab === 'preview' ? (
            <div className="space-y-4">
              {builtDocuments.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-700">প্রিভিউ নির্বাচন করুন:</span>
                  {builtDocuments.map((doc, idx) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      className={`px-3 py-1 rounded-lg font-mono font-bold cursor-pointer transition-colors ${
                        previewIdx === idx
                          ? 'bg-blue-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {doc.genformSlNo} · {doc.categoryTitleBn} ({toBengaliDigits(doc.groupMembers?.length || 1)} জন)
                    </button>
                  ))}
                </div>
              )}
              {activePreviewDoc && (
                <GenformDocumentView genform={activePreviewDoc} showPrintActions={false} />
              )}
            </div>
          ) : (
            <>
              {/* Issuance Mode Selector */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-900" />
                    জেনফর্ম জারির ধরন নির্বাচন করুন (একত্রে / ক্যাটাগরী ভিত্তিক / আলাদা ক্রমিক)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    নির্বাচিত ক্যাটাগরীসমূহ:{' '}
                    <strong className="text-blue-950">
                      {distinctCategories.map((c) => CATEGORY_LABEL_BN[c]).join(', ')}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode('joint')}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      mode === 'joint'
                        ? 'bg-blue-950 text-white border-blue-900 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-amber-400" />
                      একত্রে যৌথ জেনফর্ম (সকল ক্যাটাগরী একসাথে)
                    </div>
                    <p className={`text-[11px] mt-1 ${mode === 'joint' ? 'text-slate-200' : 'text-slate-600'}`}>
                      সকল নির্বাচিত সদস্য ও ভিন্ন ভিন্ন ক্যাটাগরীর আদেশ একটি যৌথ জেনফর্মে সমন্বিত হবে (৫ জনের বেশি হলে স্বয়ংক্রিয় ২য় পৃষ্ঠায় যাবে)।
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('by_category')}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      mode === 'by_category'
                        ? 'bg-blue-950 text-white border-blue-900 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-amber-400" />
                      ক্যাটাগরী ভিত্তিক জেনফর্ম (ভিন্ন ক্যাটাগরী আলাদা)
                    </div>
                    <p className={`text-[11px] mt-1 ${mode === 'by_category' ? 'text-slate-200' : 'text-slate-600'}`}>
                      একই ক্যাটাগরীর আবেদনগুলো ১টি যৌথ জেনফর্মে এবং ভিন্ন ভিন্ন ক্যাটাগরীর জন্য আলাদা আলাদা ক্রমিক জেনফর্ম প্রস্তুত হবে।
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('individual')}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      mode === 'individual'
                        ? 'bg-blue-950 text-white border-blue-900 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <Stamp className="w-4 h-4 text-amber-400" />
                      আলাদা আলাদা ক্রমিক জেনফর্ম (Individual)
                    </div>
                    <p className={`text-[11px] mt-1 ${mode === 'individual' ? 'text-slate-200' : 'text-slate-600'}`}>
                      প্রতিটি নির্বাচিত আবেদনের জন্য ধারাবাহিক স্বয়ংক্রিয় ক্রমিক নং অনুযায়ী পৃথক জেনফর্ম জারি হবে।
                    </p>
                  </button>
                </div>

                {drafts.length > 1 && mode === 'joint' && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2 text-[11px]">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      আপনি কর্মকর্তা ও নাবিক উভয় শ্রেণির আবেদন নির্বাচন করেছেন — নৌবাহিনী জেনফর্ম ক্রমিক বিধি (O/ বনাম নৌ/) রক্ষার্থে কর্মকর্তা ও নাবিকের জন্য ২টি যৌথ জেনফর্ম প্রস্তুত করা হয়েছে।
                    </span>
                  </div>
                )}
              </div>

              {/* Common Signatory, Date & Time Configuration */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-900 flex items-center gap-2 border-b pb-2">
                  <Shield className="w-4 h-4 text-blue-900" />
                  সকল জেনফর্মের তারিখ, কার্যকর সময় ও স্বাক্ষরকারী তথ্য ({annualCycle.cycleBn})
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      কার্যকর সময় ও তারিখ
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={timeType}
                        onChange={(e) => {
                          const val = e.target.value as 'সকাল' | 'বিকাল';
                          setTimeType(val);
                          setEffectiveDateTime((prev) =>
                            prev.replace(/^(AM|PM)\s*/i, `${val === 'সকাল' ? 'AM' : 'PM'} `)
                          );
                        }}
                        className="px-2 py-1.5 border rounded bg-white font-medium"
                      >
                        <option value="বিকাল">বিকাল (PM)</option>
                        <option value="সকাল">সকাল (AM)</option>
                      </select>
                      <input
                        type="text"
                        value={effectiveDateTime}
                        onChange={(e) => setEffectiveDateTime(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border rounded font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      ইস্যু / স্বাক্ষরের তারিখ
                    </label>
                    <input
                      type="text"
                      value={signDate}
                      onChange={(e) => setSignDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      জাহাজ / ঘাঁটি
                    </label>
                    <input
                      type="text"
                      value={shipOrBaseBn}
                      onChange={(e) => setShipOrBaseBn(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      রসদ ভাতা (MLR) আদেশ
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={mlrStatus}
                        onChange={(e) =>
                          setMlrStatus(e.target.value as 'none' | 'granted' | 'cancelled')
                        }
                        className="flex-1 px-2 py-1.5 border rounded bg-white font-medium"
                      >
                        <option value="none">কোনো MLR নয়</option>
                        <option value="granted">MLR মঞ্জুর</option>
                        <option value="cancelled">MLR বাতিল</option>
                      </select>
                      {mlrStatus !== 'none' && (
                        <input
                          type="date"
                          value={mlrEffectiveDate}
                          onChange={(e) => setMlrEffectiveDate(e.target.value)}
                          className="px-2 py-1 border rounded font-mono text-[11px]"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      স্বাক্ষরকারীর নাম
                    </label>
                    <input
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      পদবী
                    </label>
                    <input
                      type="text"
                      list="batch-genform-ranks"
                      value={signatoryRank}
                      onChange={(e) => setSignatoryRank(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded"
                    />
                    <datalist id="batch-genform-ranks">
                      {OFFICIAL_OFFICER_RANKS.map((r) => (
                        <option key={`o-${r.code}`} value={`${r.code} BN`} />
                      ))}
                      {ALL_SAILOR_RANKS_FLAT.map((sr) => (
                        <option key={`s-${sr}`} value={sr} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      পদমর্যাদা (Signatory Role)
                    </label>
                    <input
                      type="text"
                      value={signatoryRole}
                      onChange={(e) => setSignatoryRole(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded"
                    />
                  </div>
                </div>

                <SignatureUploadInput
                  currentSignatureUrl={signatureImageUrl}
                  onSignatureChange={setSignatureImageUrl}
                  label="জেনফর্ম ইস্যু কর্মকর্তার স্বাক্ষর (ঐচ্ছিক)"
                />
              </div>

              {/* Per-Genform Editable Cards */}
              <div className="space-y-4">
                {drafts.map((draft, dIdx) => (
                  <div
                    key={draft.key}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
                  >
                    <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-blue-900 text-white font-mono font-bold text-[11px]">
                          #{toBengaliDigits(dIdx + 1)}
                        </span>
                        <span className="font-bold text-slate-900">{draft.labelBn}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10.5px] border ${
                            draft.apps.length > 5
                              ? 'bg-amber-100 text-amber-950 border-amber-300'
                              : draft.apps.length > 1
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {draft.apps.length > 5
                            ? `${toBengaliDigits(draft.apps.length)} জন → অপর পৃষ্ঠা দ্রষ্টব্য + সংযুক্ত তালিকা`
                            : draft.apps.length > 1
                            ? `${toBengaliDigits(draft.apps.length)} জন → মূল জেনফর্মে সারি আকারে`
                            : '১ জন → একক জেনফর্ম'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-bold text-slate-700">
                          ক্রমিক নং:
                        </label>
                        <input
                          type="text"
                          value={draft.serialNo}
                          onChange={(e) => handleUpdateDraftSerial(draft.key, e.target.value)}
                          className="w-28 px-2.5 py-1 border border-blue-300 rounded font-mono font-bold text-blue-950 bg-white"
                        />
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      {/* Members Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {draft.apps.map((app) => (
                          <span
                            key={app.id}
                            className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-950 font-medium text-[11px]"
                          >
                            {app.applicant.type === 'officer' ? 'P.' : 'O.'}
                            {app.applicant.pNo} · {app.applicant.nameBn} ({app.applicant.rankBn}) —{' '}
                            <span className="text-slate-600">{CATEGORY_LABEL_BN[app.category]}</span>
                          </span>
                        ))}
                      </div>

                      {/* Paragraphs Editor */}
                      <div className="space-y-2">
                        {draft.paragraphs.map((p, pIdx) => (
                          <div
                            key={`${draft.key}_p_${pIdx}`}
                            className="flex items-start gap-2 bg-slate-50 p-2 rounded border border-slate-200"
                          >
                            <span className="font-mono font-bold text-slate-600 mt-1.5">
                              {pIdx + 1}.
                            </span>
                            <textarea
                              rows={2}
                              value={p}
                              onChange={(e) =>
                                handleUpdateParagraph(draft.key, pIdx, e.target.value)
                              }
                              className="flex-1 p-1.5 border rounded bg-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-800"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveParagraph(draft.key, pIdx)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer mt-1"
                              title="অনুচ্ছেদ মুছুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newParagraphInputs[draft.key] || ''}
                            onChange={(e) =>
                              setNewParagraphInputs((prev) => ({
                                ...prev,
                                [draft.key]: e.target.value,
                              }))
                            }
                            placeholder="এই জেনফর্মে নতুন অনুচ্ছেদ যোগ করুন..."
                            className="flex-1 px-3 py-1.5 border rounded text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddParagraph(draft.key)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            অনুচ্ছেদ যোগ
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="w-4 h-4 text-blue-900" />
            <span>
              মোট জারিযোগ্য জেনফর্ম:{' '}
              <strong className="font-mono text-blue-950">
                {toBengaliDigits(builtDocuments.length)}টি
              </strong>{' '}
              ({toBengaliDigits(applications.length)}টি আবেদনের প্রেক্ষিতে)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => onPublishBatch(builtDocuments)}
              disabled={builtDocuments.length === 0}
              className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4 text-amber-300" />
              সবগুলো জেনফর্ম চূড়ান্ত প্রকাশ করুন ({toBengaliDigits(builtDocuments.length)}টি)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
