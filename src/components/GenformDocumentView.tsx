import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  OfficialGenformDocument,
  UserRoleProfile,
  Application,
  LeaveTicketDocument,
  GenformGroupMember,
} from '../types/navy';
import {
  Printer,
  FileText,
  Edit3,
  Check,
  Tag,
  Trash2,
  Plus,
  AlertTriangle,
  QrCode,
} from 'lucide-react';
import { SignatureUploadInput } from './SignatureUploadInput';
import { useLanguage } from '../context/LanguageContext';
import { GenformDualCopySheet } from './GenformDualCopySheet';
import { LeaveTicketDualCopySheet } from './LeaveTicketDualCopySheet';
import { GenformQrGeneratorModal } from './GenformQrGeneratorModal';
import { generateLeaveTicketFromGenform } from '../utils/leaveTicketHelper';
import { formatDateDMY } from '../utils/dateHelper';
import { ALL_SAILOR_RANKS_FLAT, OFFICIAL_OFFICER_RANKS } from '../data/navyRanks';

interface GenformDocumentViewProps {
  genform: OfficialGenformDocument;
  application?: Application;
  currentUser?: UserRoleProfile;
  onClose?: () => void;
  showPrintActions?: boolean;
  initialEditMode?: boolean;
  onUpdateGenform?: (updated: OfficialGenformDocument) => void;
  onDeleteGenform?: (genform: OfficialGenformDocument) => void;
  onOpenVerificationView?: (genform: OfficialGenformDocument) => void;
}

export const GenformDocumentView: React.FC<GenformDocumentViewProps> = ({
  genform,
  application,
  currentUser,
  onClose,
  showPrintActions = true,
  initialEditMode = false,
  onUpdateGenform,
  onDeleteGenform,
  onOpenVerificationView,
}) => {
  const { language } = useLanguage();
  const printRef = useRef<HTMLDivElement>(null);

  const isAdmin =
    currentUser?.role === 'admin' || currentUser?.pNo === 'admin';
  const canEdit = Boolean(onUpdateGenform) && isAdmin;
  const canDelete = Boolean(onDeleteGenform) && isAdmin;

  const [isEditing, setIsEditing] = useState(Boolean(initialEditMode) && canEdit);
  const [activeDocType, setActiveDocType] = useState<'genform' | 'leave_ticket'>('genform');
  const [isQrGeneratorOpen, setIsQrGeneratorOpen] = useState(false);

  const isLeave =
    genform.category === 'leave' ||
    application?.category === 'leave' ||
    genform.categoryTitleBn?.includes('ছুটি') ||
    genform.paragraphs?.some((p) => p.includes('ছুটি') || p.toLowerCase().includes('leave'));

  const leaveTicketDoc: LeaveTicketDocument = useMemo(() => {
    if (application) {
      return generateLeaveTicketFromGenform(application, genform, currentUser);
    }
    const endD = new Date();
    endD.setDate(endD.getDate() + 20);
    const reportD = new Date(endD);
    reportD.setDate(reportD.getDate() + 1);

    return {
      id: `ticket_${genform.id}`,
      formRefBn: 'এফ(এনএল)-২২',
      shipOrBaseBn: genform.shipOrBaseBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
      applicantNameBn: genform.nameBn,
      applicantPNo: genform.pNo,
      rankBn: genform.rankWithDecorations,
      timeType: genform.timeType || 'সকাল',
      startDate: formatDateDMY(genform.signDate),
      endDate: formatDateDMY(endD.toISOString().split('T')[0]),
      leaveDays: 20,
      leaveTypeBn: 'সুবিধাজনক ছুটি',
      age: currentUser?.age || '২৯',
      heightFeet: currentUser?.heightFeet || '৫',
      heightInches: currentUser?.heightInches || '৬',
      ethnicity: currentUser?.ethnicity || currentUser?.religion || 'ইসলাম',
      genformSlNo: genform.genformSlNo,
      genformDate: formatDateDMY(genform.signDate),
      reportOnDate: formatDateDMY(reportD.toISOString().split('T')[0]),
      signatoryName: genform.signatoryName || 'মোঃ শরিফুল হক খান',
      signatoryRank: genform.signatoryRank || 'ক্যাপ্টেন বিএন',
      signatoryRole: genform.signatoryRole || 'কমান্ডিং অফিসারের দস্তখত',
      signDate: formatDateDMY(genform.signDate),
      signatureImageUrl: genform.signatureImageUrl,
      applicationId: genform.applicationId,
    };
  }, [application, genform, currentUser]);

  // Edit fields (Full Admin editing for every Genform field)
  const [editSerial, setEditSerial] = useState(genform.genformSlNo);
  const [editCategoryTitleBn, setEditCategoryTitleBn] = useState(genform.categoryTitleBn || '');
  const [editPNo, setEditPNo] = useState(genform.pNo || '');
  const [editNameBn, setEditNameBn] = useState(genform.nameBn || '');
  const [editNameEn, setEditNameEn] = useState(genform.nameEn || '');
  const [editRankWithDecorations, setEditRankWithDecorations] = useState(
    genform.rankWithDecorations || ''
  );
  const [editShipOrBaseBn, setEditShipOrBaseBn] = useState(genform.shipOrBaseBn || '');
  const [editEffectiveDateTime, setEditEffectiveDateTime] = useState(genform.effectiveDateTime);
  const [editTimeType, setEditTimeType] = useState<'সকাল' | 'বিকাল'>(genform.timeType);
  const [editSignDate, setEditSignDate] = useState(genform.signDate);
  const [editSignatoryName, setEditSignatoryName] = useState(genform.signatoryName);
  const [editSignatoryRank, setEditSignatoryRank] = useState(genform.signatoryRank);
  const [editSignatoryRole, setEditSignatoryRole] = useState(genform.signatoryRole);
  const [editSignatureImageUrl, setEditSignatureImageUrl] = useState(genform.signatureImageUrl || '');
  const [editParagraphs, setEditParagraphs] = useState<string[]>(
    genform.paragraphs && genform.paragraphs.length > 0 ? [...genform.paragraphs] : ['']
  );
  const [editGroupMembers, setEditGroupMembers] = useState<GenformGroupMember[]>(
    genform.groupMembers ? [...genform.groupMembers] : []
  );
  const [editMlrStatus, setEditMlrStatus] = useState<'none' | 'granted' | 'cancelled'>(
    genform.mlrStatus || 'none'
  );
  const [editMlrEffectiveDate, setEditMlrEffectiveDate] = useState<string>(
    genform.mlrEffectiveDate || new Date().toISOString().split('T')[0]
  );
  const [showMlrSaveConfirm, setShowMlrSaveConfirm] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);

  // Sync state when viewing a different genform or toggling initialEditMode
  useEffect(() => {
    setEditSerial(genform.genformSlNo);
    setEditCategoryTitleBn(genform.categoryTitleBn || '');
    setEditPNo(genform.pNo || '');
    setEditNameBn(genform.nameBn || '');
    setEditNameEn(genform.nameEn || '');
    setEditRankWithDecorations(genform.rankWithDecorations || '');
    setEditShipOrBaseBn(genform.shipOrBaseBn || '');
    setEditEffectiveDateTime(genform.effectiveDateTime);
    setEditTimeType(genform.timeType);
    setEditSignDate(genform.signDate);
    setEditSignatoryName(genform.signatoryName);
    setEditSignatoryRank(genform.signatoryRank);
    setEditSignatoryRole(genform.signatoryRole);
    setEditSignatureImageUrl(genform.signatureImageUrl || '');
    setEditParagraphs(
      genform.paragraphs && genform.paragraphs.length > 0 ? [...genform.paragraphs] : ['']
    );
    setEditGroupMembers(genform.groupMembers ? [...genform.groupMembers] : []);
    setEditMlrStatus(genform.mlrStatus || 'none');
    setEditMlrEffectiveDate(genform.mlrEffectiveDate || new Date().toISOString().split('T')[0]);
    setIsEditing(Boolean(initialEditMode) && canEdit);
  }, [genform, initialEditMode, canEdit]);

  const handlePrint = () => {
    window.print();
  };

  const commitSaveEdit = () => {
    if (!onUpdateGenform) return;
    const cleanedParagraphs = editParagraphs
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const baseParas = cleanedParagraphs.filter(
      (p) =>
        !p.includes('রসদ ভাতা (MLR)') &&
        !p.includes('রসদ ভাতা মঞ্জুর') &&
        !p.includes('রসদ ভাতা বাতিল') &&
        !p.includes('Messing & Living Ration (MLR)')
    );
    const nextParagraphs = [...baseParas];
    if (editMlrStatus === 'granted') {
      nextParagraphs.push('রসদ ভাতা মঞ্জুর করা হইল');
    } else if (editMlrStatus === 'cancelled') {
      nextParagraphs.push('রসদ ভাতা বাতিল করা হইল');
    }

    const sanitizedGroupMembers = editGroupMembers
      .filter((m) => (m.pNo || m.nameBn || m.nameEn).trim().length > 0)
      .map((m) => ({
        ...m,
        pNo: m.pNo.trim(),
        nameBn: m.nameBn.trim(),
        nameEn: m.nameEn.trim(),
        rankBn: m.rankBn.trim(),
        rankEn: m.rankEn.trim(),
      }));

    const updated: OfficialGenformDocument = {
      ...genform,
      genformSlNo: editSerial.trim(),
      prefixType: editSerial.trim().startsWith('O/') ? 'O/' : 'নৌ/',
      categoryTitleBn: editCategoryTitleBn.trim() || genform.categoryTitleBn,
      pNo: editPNo.trim(),
      nameBn: editNameBn.trim(),
      nameEn: editNameEn.trim(),
      rankWithDecorations: editRankWithDecorations.trim(),
      shipOrBaseBn: editShipOrBaseBn.trim(),
      effectiveDateTime: editEffectiveDateTime.trim(),
      timeType: editTimeType,
      signDate: editSignDate.trim(),
      signatoryName: editSignatoryName.trim(),
      signatoryRank: editSignatoryRank.trim(),
      signatoryRole: editSignatoryRole.trim(),
      signatureImageUrl: editSignatureImageUrl,
      paragraphs: nextParagraphs.length > 0 ? nextParagraphs : [''],
      groupMembers:
        sanitizedGroupMembers.length > 0 ? sanitizedGroupMembers : undefined,
      mlrStatus: editMlrStatus,
      mlrEffectiveDate: editMlrStatus === 'none' ? undefined : editMlrEffectiveDate,
      isManuallyEdited: true,
    };
    onUpdateGenform(updated);
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    if (editMlrStatus === 'granted' || editMlrStatus === 'cancelled') {
      setShowMlrSaveConfirm(true);
      return;
    }
    commitSaveEdit();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top action bar (hidden during print) */}
      {showPrintActions && (
        <div className="no-print space-y-2">
          {/* Document Switcher Tab (for Leave applications) */}
          {isLeave && (
            <div className="flex items-center gap-2 bg-slate-800 p-1.5 rounded-lg border border-slate-700">
              <span className="text-xs font-bold text-amber-400 px-2">ডকুমেন্ট নির্বাচন:</span>
              <button
                type="button"
                onClick={() => setActiveDocType('genform')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeDocType === 'genform'
                    ? 'bg-blue-900 text-white shadow ring-1 ring-blue-400'
                    : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                বাঃ নৌঃ ২৩৮ (Genform Form 238)
              </button>
              <button
                type="button"
                onClick={() => setActiveDocType('leave_ticket')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeDocType === 'leave_ticket'
                    ? 'bg-emerald-800 text-white shadow ring-1 ring-emerald-400'
                    : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Tag className="w-3.5 h-3.5 text-amber-300" />
                ছুটির ছাড়পত্র (Leave Ticket - এফ(এনএল)-২২)
              </button>
              <span className="text-[11px] text-slate-400 ml-auto hidden md:inline">
                * একই জেনফর্মের তথ্য দ্বারা স্বয়ংক্রিয়ভাবে ২ কপির ছুটির ছাড়পত্র প্রস্তুত
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900 text-white rounded-lg shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span className="font-semibold text-sm">
                {activeDocType === 'genform'
                  ? 'বাংলাদেশ নৌবাহিনী - অফিসিয়াল জেনফর্ম বাঃ নৌঃ ২৩৮'
                  : 'বাংলাদেশ নৌবাহিনী - ছুটির ছাড়পত্র (এফ(এনএল)-২২)'}
              </span>
              <span className="text-xs bg-blue-950 text-blue-200 border border-blue-700/50 px-2 py-0.5 rounded font-mono">
                {genform.genformSlNo}
              </span>
              {genform.annualCycle && (
                <span className="text-[11px] text-amber-300 hidden md:inline">
                  ({genform.annualCycle})
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeDocType === 'genform' && (
                <button
                  type="button"
                  onClick={() => setIsQrGeneratorOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 text-white font-semibold text-xs rounded transition-colors cursor-pointer"
                  title="জেনফর্মের সত্যতা যাচাইয়ের QR কোড ও লিংক তৈরি করুন"
                >
                  <QrCode className="w-3.5 h-3.5 text-amber-300" />
                  QR কোড ও যাচাই লিংক
                </button>
              )}

              {canEdit && !isEditing && activeDocType === 'genform' && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-800 hover:bg-blue-700 text-white font-medium text-xs rounded transition-colors cursor-pointer"
                  title="অ্যাডমিন হিসেবে জেনফর্মের সকল তথ্য মেন্যুয়ালি এডিট করুন"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                  সম্পূর্ণ এডিট (Admin Edit)
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs rounded transition-colors cursor-pointer"
                  title="অ্যাডমিন হিসেবে এই জেনফর্মটি সম্পূর্ণ মুছে ফেলুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  মুছে ফেলুন (Delete)
                </button>
              )}

              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs rounded transition-colors shadow-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {activeDocType === 'genform'
                  ? 'প্রিন্ট / PDF সেভ (বাঃ নৌঃ ২৩৮ - ২ কপি)'
                  : 'প্রিন্ট / PDF সেভ (ছুটির ছাড়পত্র - ২ কপি)'}
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded transition-colors cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full Admin Manual Edit Panel (if toggled) */}
      {isEditing && canEdit && (
        <div className="no-print bg-amber-50 border-2 border-amber-300 p-4 rounded-xl shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-amber-200 pb-2">
            <h4 className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-amber-700" />
              অ্যাডমিন জেনফর্ম সম্পূর্ণ সম্পাদনা (সকল তথ্য, অনুচ্ছেদ, তারিখ ও স্বাক্ষর)
            </h4>
            <span className="text-[11px] text-amber-800 font-medium">
              * শুধুমাত্র অ্যাডমিন প্রিভিলেজ (পূর্ণ অধিকার)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                জেনফর্ম ক্রমিক নং (Sl No):
              </label>
              <input
                type="text"
                value={editSerial}
                onChange={(e) => setEditSerial(e.target.value)}
                placeholder="যেমন: O/1 অথবা নৌ/১"
                className="w-full px-2.5 py-1.5 border rounded font-bold text-blue-950 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                ব্যক্তিগত নং / সরকারি সংখ্যা (P/O No):
              </label>
              <input
                type="text"
                value={editPNo}
                onChange={(e) => setEditPNo(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded font-bold text-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                বিষয় / ক্যাটাগরি শিরোনাম (Subject):
              </label>
              <input
                type="text"
                value={editCategoryTitleBn}
                onChange={(e) => setEditCategoryTitleBn(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                সদস্যের নাম (বাংলা):
              </label>
              <input
                type="text"
                value={editNameBn}
                onChange={(e) => setEditNameBn(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                সদস্যের নাম (ইংরেজি):
              </label>
              <input
                type="text"
                value={editNameEn}
                onChange={(e) => setEditNameEn(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                পদবী ও অলংকরণ (Rank with Decorations):
              </label>
              <input
                type="text"
                value={editRankWithDecorations}
                onChange={(e) => setEditRankWithDecorations(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                জাহাজ / ঘাঁটি (Ship / Base):
              </label>
              <input
                type="text"
                value={editShipOrBaseBn}
                onChange={(e) => setEditShipOrBaseBn(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                কার্যকরী তারিখ ও সময়:
              </label>
              <div className="flex gap-1.5">
                <select
                  value={editTimeType}
                  onChange={(e) => setEditTimeType(e.target.value as 'সকাল' | 'বিকাল')}
                  className="px-2 py-1.5 border rounded bg-white font-medium"
                >
                  <option value="বিকাল">বিকাল</option>
                  <option value="সকাল">সকাল</option>
                </select>
                <input
                  type="text"
                  value={editEffectiveDateTime}
                  onChange={(e) => setEditEffectiveDateTime(e.target.value)}
                  placeholder="PM 01-01-2026"
                  className="flex-1 px-2.5 py-1.5 border rounded bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                ইস্যু / স্বাক্ষরের তারিখ:
              </label>
              <input
                type="text"
                value={editSignDate}
                onChange={(e) => setEditSignDate(e.target.value)}
                placeholder="11-10-2026"
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                স্বাক্ষরকারীর নাম:
              </label>
              <input
                type="text"
                value={editSignatoryName}
                onChange={(e) => setEditSignatoryName(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                স্বাক্ষরকারীর পদবী (কর্মকর্তা / নাবিক):
              </label>
              <input
                type="text"
                list="genform-doc-signatory-ranks"
                value={editSignatoryRank}
                onChange={(e) => setEditSignatoryRank(e.target.value)}
                placeholder="Lt BN / MCPO / CPO"
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
              <datalist id="genform-doc-signatory-ranks">
                {OFFICIAL_OFFICER_RANKS.map((r) => (
                  <option key={`gd-en-${r.code}`} value={`${r.code} BN`} />
                ))}
                {OFFICIAL_OFFICER_RANKS.map((r) => (
                  <option key={`gd-bn-${r.code}`} value={`${r.nameBn} বিএন`} />
                ))}
                {ALL_SAILOR_RANKS_FLAT.map((sr) => (
                  <option key={`gd-sr-${sr}`} value={sr} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                স্বাক্ষরকারীর পদমর্যাদা (Designation):
              </label>
              <input
                type="text"
                value={editSignatoryRole}
                onChange={(e) => setEditSignatoryRole(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>
          </div>

          {/* Paragraphs full editor */}
          <div className="pt-2 border-t border-amber-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800">
                জেনফর্মের অনুচ্ছেদসমূহ (Paragraphs — ১, ২, ৩...):
              </label>
              <button
                type="button"
                onClick={() => setEditParagraphs((prev) => [...prev, ''])}
                className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                নতুন অনুচ্ছেদ যোগ করুন
              </button>
            </div>
            <div className="space-y-2">
              {editParagraphs.map((para, pIdx) => (
                <div key={pIdx} className="flex items-start gap-2">
                  <span className="font-bold text-slate-700 pt-2 w-6 text-right shrink-0">
                    {pIdx + 1}.
                  </span>
                  <textarea
                    rows={2}
                    value={para}
                    onChange={(e) =>
                      setEditParagraphs((prev) =>
                        prev.map((item, idx) => (idx === pIdx ? e.target.value : item))
                      )
                    }
                    className="flex-1 px-2.5 py-1.5 border rounded bg-white text-xs"
                    placeholder={`অনুচ্ছেদ ${pIdx + 1} লিখুন...`}
                  />
                  {editParagraphs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditParagraphs((prev) => prev.filter((_, idx) => idx !== pIdx))
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-100 rounded border border-rose-200 bg-white mt-0.5 cursor-pointer"
                      title="অনুচ্ছেদ মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Joint/Group Members Editor (if groupMembers exist) */}
          {editGroupMembers.length > 0 && (
            <div className="pt-2 border-t border-amber-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">
                  অন্তর্ভুক্ত যৌথ সদস্য তালিকা ({editGroupMembers.length} জন):
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditGroupMembers((prev) => [
                      ...prev,
                      {
                        pNo: '',
                        nameBn: '',
                        nameEn: '',
                        rankBn: '',
                        rankEn: '',
                        type: genform.prefixType === 'O/' ? 'officer' : 'sailor',
                      },
                    ])
                  }
                  className="px-2.5 py-1 bg-indigo-800 hover:bg-indigo-900 text-white rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  সদস্য যোগ করুন
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {editGroupMembers.map((member, mIdx) => (
                  <div
                    key={mIdx}
                    className="grid grid-cols-12 gap-1.5 items-center bg-white p-1.5 rounded border border-amber-200"
                  >
                    <input
                      type="text"
                      value={member.pNo}
                      onChange={(e) =>
                        setEditGroupMembers((prev) =>
                          prev.map((it, idx) =>
                            idx === mIdx ? { ...it, pNo: e.target.value } : it
                          )
                        )
                      }
                      placeholder="P/O No"
                      className="col-span-2 px-2 py-1 border rounded text-[11px] font-bold"
                    />
                    <input
                      type="text"
                      value={member.nameBn}
                      onChange={(e) =>
                        setEditGroupMembers((prev) =>
                          prev.map((it, idx) =>
                            idx === mIdx ? { ...it, nameBn: e.target.value } : it
                          )
                        )
                      }
                      placeholder="নাম (বাংলা)"
                      className="col-span-4 px-2 py-1 border rounded text-[11px]"
                    />
                    <input
                      type="text"
                      value={member.nameEn}
                      onChange={(e) =>
                        setEditGroupMembers((prev) =>
                          prev.map((it, idx) =>
                            idx === mIdx ? { ...it, nameEn: e.target.value } : it
                          )
                        )
                      }
                      placeholder="Name (EN)"
                      className="col-span-3 px-2 py-1 border rounded text-[11px]"
                    />
                    <input
                      type="text"
                      value={member.rankBn}
                      onChange={(e) =>
                        setEditGroupMembers((prev) =>
                          prev.map((it, idx) =>
                            idx === mIdx ? { ...it, rankBn: e.target.value } : it
                          )
                        )
                      }
                      placeholder="পদবী"
                      className="col-span-2 px-2 py-1 border rounded text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditGroupMembers((prev) => prev.filter((_, idx) => idx !== mIdx))
                      }
                      className="col-span-1 p-1 text-rose-600 hover:bg-rose-50 rounded flex items-center justify-center cursor-pointer"
                      title="সদস্য অপসারণ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MLR Grant / Cancel controls in edit panel */}
          <div className="pt-2 border-t border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                রসদ ভাতা (MLR) প্রদান / বাতিল অপশন:
              </label>
              <select
                value={editMlrStatus}
                onChange={(e) => setEditMlrStatus(e.target.value as 'none' | 'granted' | 'cancelled')}
                className="w-full px-2.5 py-1.5 border rounded bg-white font-semibold"
              >
                <option value="none">কোনো MLR পরিবর্তন নয়</option>
                <option value="granted">রসদ ভাতা মঞ্জুর করা হইল</option>
                <option value="cancelled">রসদ ভাতা বাতিল করা হইল</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                MLR কার্যকর তারিখ:
              </label>
              <input
                type="date"
                value={editMlrEffectiveDate}
                onChange={(e) => setEditMlrEffectiveDate(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>
          </div>

          {/* Signature upload in edit panel */}
          <div className="pt-2 border-t border-amber-200">
            <SignatureUploadInput
              currentSignatureUrl={editSignatureImageUrl}
              onSignatureChange={setEditSignatureImageUrl}
              label="জেনফর্ম ইস্যু কর্মকর্তার অফিসিয়াল স্বাক্ষর ছবি (Signature Image):"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 border border-slate-300 rounded text-xs text-slate-700 bg-white hover:bg-slate-50 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              onClick={handleSaveEdit}
              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded flex items-center gap-1 shadow-sm cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              সংরক্ষণ করুন (Save Changes)
            </button>
          </div>
        </div>
      )}

      {/* Page Layout Spec Banner (Screen only) */}
      <div className="no-print bg-blue-50 border border-blue-200 text-blue-900 px-4 py-2.5 rounded-lg text-xs flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800">অফিসিয়াল পৃষ্ঠা স্পেসিফিকেশন:</span>
          <span className="bg-white px-2 py-0.5 rounded border border-blue-300 text-[11px] text-blue-950 font-bold">
            Height 13.5" · Width 8.5" (Legal Portrait)
          </span>
          <span className="bg-white px-2 py-0.5 rounded border border-blue-300 text-[11px] text-blue-950">
            মার্জিন: ০.৫ ইঞ্চি
          </span>
          <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300 text-[11px] font-bold">
            ব্যবধান: কাটার স্থান (Cut Line)
          </span>
        </div>
        <span className="text-[11px] text-blue-800 font-medium">
          {activeDocType === 'genform'
            ? '* ১ পৃষ্ঠায় একই জেনফর্মের ২ টি কপি (একটির নিচে আরেকটি ১ ইঞ্চি গ্যাপ দিয়ে) প্রস্তুতকৃত'
            : '* ১ পৃষ্ঠায় একই ছুটির ছাড়পত্রের (Leave Ticket) ২ টি কপি (একটির নিচে আরেকটি কাটার দাগ সহ) প্রস্তুতকৃত'}
        </span>
      </div>

      {/* The Printable Sheet (Dual Copy) */}
      <div className="overflow-x-auto pb-6 print:overflow-visible print:pb-0">
        <div
          ref={printRef}
          className="bg-slate-200/80 p-4 sm:p-6 rounded-xl border border-slate-300 shadow-inner mx-auto w-fit print:p-0 print:border-none print:shadow-none print:bg-white"
        >
          <div className="bg-white shadow-2xl border border-slate-400/80 p-6 print:p-0 print:border-none print:shadow-none print:m-0">
            {activeDocType === 'genform' ? (
              <GenformDualCopySheet genform={genform} isLastPage={true} />
            ) : (
              <LeaveTicketDualCopySheet ticket={leaveTicketDoc} isLastPage={true} />
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog before saving MLR Grant / Cancel */}
      {showMlrSaveConfirm && (editMlrStatus === 'granted' || editMlrStatus === 'cancelled') && (
        <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-md w-full overflow-hidden">
            <div
              className={`px-5 py-3.5 text-white font-bold text-sm ${
                editMlrStatus === 'granted' ? 'bg-emerald-800' : 'bg-rose-800'
              }`}
            >
              {editMlrStatus === 'granted'
                ? 'MLR মঞ্জুর করার পূর্বে নিশ্চিত করুন'
                : 'MLR বাতিল করার পূর্বে নিশ্চিত করুন'}
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="font-bold text-sm text-slate-900">
                আপনি কি নিশ্চিতভাবে{' '}
                <span className="text-blue-900">
                  {genform.nameBn || genform.nameEn} ({genform.pNo})
                </span>{' '}
                এর জেনফর্মে{' '}
                <span
                  className={
                    editMlrStatus === 'granted'
                      ? 'text-emerald-700 underline'
                      : 'text-rose-700 underline'
                  }
                >
                  MLR {editMlrStatus === 'granted' ? 'মঞ্জুর' : 'বাতিল'}
                </span>{' '}
                সংরক্ষণ করতে চান?
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <div>
                  <span className="text-slate-600 font-semibold">জেনফর্ম ক্রমিক: </span>
                  <strong className="font-mono">{editSerial}</strong>
                </div>
                <div>
                  <span className="text-slate-600 font-semibold">কার্যকর তারিখ: </span>
                  <strong className="font-mono">
                    {formatDateDMY(editMlrEffectiveDate)} ({editTimeType})
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMlrSaveConfirm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                >
                  না, ফিরে যান
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMlrSaveConfirm(false);
                    commitSaveEdit();
                  }}
                  className={`px-4 py-2 text-white rounded-lg font-bold shadow cursor-pointer ${
                    editMlrStatus === 'granted'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-rose-700 hover:bg-rose-800'
                  }`}
                >
                  হ্যাঁ, নিশ্চিত ({editMlrStatus === 'granted' ? 'MLR মঞ্জুর' : 'MLR বাতিল'})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Genform Delete Confirmation Modal */}
      {showDeleteConfirm && canDelete && onDeleteGenform && (
        <div className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full overflow-hidden">
            <div className="bg-rose-800 text-white px-5 py-3.5 flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              {language === 'bn'
                ? 'জেনফর্ম সম্পূর্ণ মুছে ফেলার নিশ্চিতকরণ'
                : 'Confirm Genform Deletion'}
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="font-bold text-sm text-slate-900">
                আপনি কি নিশ্চিতভাবে জেনফর্ম ক্রমিক{' '}
                <span className="text-rose-800 font-mono">{genform.genformSlNo}</span> (
                {genform.nameBn || genform.nameEn}) স্থায়ীভাবে মুছে ফেলতে চান?
              </p>
              <p className="text-[11px] text-slate-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                এটি ডাটাবেস ও আর্কাইভ থেকে মুছে যাবে। যদি কোনো আবেদনের সাথে যুক্ত থাকে তবে আবেদনটির জারি অবস্থা পুনরায় অনুমোদিত পর্যায়ে ফিরে যাবে।
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    onDeleteGenform(genform);
                  }}
                  className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  হ্যাঁ, স্থায়ীভাবে মুছুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Generator & Verification Link Modal */}
      {isQrGeneratorOpen && (
        <GenformQrGeneratorModal
          genform={genform}
          onOpenVerificationView={(targetDoc) => {
            setIsQrGeneratorOpen(false);
            if (onOpenVerificationView) {
              onOpenVerificationView(targetDoc);
            }
          }}
          onClose={() => setIsQrGeneratorOpen(false)}
        />
      )}
    </div>
  );
};
