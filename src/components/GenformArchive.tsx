import React, { useState } from 'react';
import { OfficialGenformDocument, UserRoleProfile } from '../types/navy';
import { Search, Printer, FileText, Download, FileSpreadsheet, Stamp, QrCode, Edit3, Trash2, AlertTriangle } from 'lucide-react';
import { BatchGenformPdfExportModal } from './BatchGenformPdfExportModal';
import { GenformStateSheetModal } from './GenformStateSheetModal';
import { GenformQrScannerModal } from './GenformQrScannerModal';
import { GenformQrGeneratorModal } from './GenformQrGeneratorModal';
import { formatDateDMY } from '../utils/dateHelper';
import {
  consolidateGenformsBySerial,
  getGenformMembers,
  matchesGenformApplicant,
  toBengaliDigits,
} from '../utils/genformGenerator';

interface GenformArchiveProps {
  genforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  onSelectGenform: (genform: OfficialGenformDocument) => void;
  onEditGenform?: (genform: OfficialGenformDocument) => void;
  onDeleteGenform?: (genform: OfficialGenformDocument) => void;
  onOpenVerificationView?: (genform: OfficialGenformDocument) => void;
  onOpenRules: () => void;
  onOpenDirectGenform?: () => void;
}

export const GenformArchive: React.FC<GenformArchiveProps> = ({
  genforms,
  currentUser,
  onSelectGenform,
  onEditGenform,
  onDeleteGenform,
  onOpenVerificationView,
  onOpenRules,
  onOpenDirectGenform,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isBatchExportOpen, setIsBatchExportOpen] = useState(false);
  const [isStateSheetOpen, setIsStateSheetOpen] = useState(false);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [qrGeneratorTarget, setQrGeneratorTarget] = useState<OfficialGenformDocument | null>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<OfficialGenformDocument | null>(null);

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const isApplicant =
    currentUser.role === 'applicant_officer' ||
    currentUser.role === 'applicant_sailor';
  const isPrivileged =
    isAdmin ||
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'commanding_officer';

  const consolidatedGenforms = consolidateGenformsBySerial(genforms);

  // Data Scoping:
  // "যার যার আবেদন ও ডাটা তার তার একাউন্ট এ থাকবে। সকল ডাটা এডমিন, জেনফর্ম ইস্যু সেল, নির্বাহী কর্মকর্তা ও অধিনায়ক দেখতে পারবে।"
  const scopedGenforms = isPrivileged
    ? consolidatedGenforms
    : currentUser.role === 'regulating_office'
    ? consolidatedGenforms.filter(
        (g) => g.prefixType !== 'O/' || g.mlrStatus === 'granted' || g.mlrStatus === 'cancelled'
      )
    : consolidatedGenforms.filter((g) =>
        matchesGenformApplicant(g, currentUser.pNo, currentUser.nameBn, currentUser.nameEn)
      );

  const filtered = scopedGenforms.filter((g) => {
    const q = searchTerm.toLowerCase();
    const members = getGenformMembers(g);
    const matchesSearch =
      !q ||
      g.genformSlNo.toLowerCase().includes(q) ||
      g.pNo.toLowerCase().includes(q) ||
      g.nameEn.toLowerCase().includes(q) ||
      g.nameBn.toLowerCase().includes(q) ||
      g.categoryTitleBn.toLowerCase().includes(q) ||
      members.some(
        (m) =>
          m.pNo.toLowerCase().includes(q) ||
          m.nameBn.toLowerCase().includes(q) ||
          m.nameEn.toLowerCase().includes(q) ||
          m.rankBn.toLowerCase().includes(q)
      ) ||
      g.paragraphs.some((p) => p.toLowerCase().includes(q));

    const matchesCategory =
      selectedCategory === 'all' || g.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Control */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-900"></span>
            বাংলাদেশ নৌবাহিনী সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) প্রকাশনা আর্কাইভ
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            অনুমোদিত সকল কর্মকর্তা ও নাবিকদের প্রকাশিত জেনফর্ম অর্ডার ও প্রজ্ঞাপন সংকলন
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenDirectGenform && (
            <button
              onClick={onOpenDirectGenform}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              title="যেকোনো সময় যেকোনো কর্মকর্তা বা নাবিকের একক/যৌথ জেনফর্ম সরাসরি জারি করুন"
            >
              <Stamp className="w-3.5 h-3.5 text-slate-950" />
              তাৎক্ষণিক জেনফর্ম জারি (একক / যৌথ)
            </button>
          )}

          <button
            onClick={() => setIsQrScannerOpen(true)}
            className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            title="প্রিন্টেড জেনফর্মের QR কোড স্ক্যান করে সত্যতা যাচাই করুন"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-300" />
            QR স্ক্যান যাচাই (Verify QR)
          </button>

          <button
            onClick={() => setIsStateSheetOpen(true)}
            className="px-3.5 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            title="সকল আবেদনকারীর জেনফর্ম স্টেট মতো (A4 Landscape সাধারণ টেবিল) আকারে প্রিন্ট ও এক্সপোর্ট করুন"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
            স্টেট আকারে জেনফর্ম প্রিন্ট (A4 Landscape)
          </button>

          <button
            onClick={() => setIsBatchExportOpen(true)}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            title="১ মাস বা কাস্টম দিন/বছর অনুযায়ী সকল জেনফর্ম PDF এ আমদানি ও প্রিন্ট"
          >
            <Download className="w-3.5 h-3.5 text-emerald-200" />
            মাসিক ও কাস্টম PDF এক্সপোর্ট (Batch PDF)
          </button>

          {isAdmin && (
            <button
              onClick={onOpenRules}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-amber-300" />
              ইস্যু অফ জেনফর্ম নির্দেশিকা (Rules)
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="জেনফর্ম ক্রমিক (যেমন: O/ 641(B)), পি/ও নম্বর (যেমন: 904) বা নাম দিয়ে অনুসন্ধান..."
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs bg-slate-50/50 focus:bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto text-xs pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'সকল জেনফর্ম' },
              { id: 'transfer', label: 'বদলি' },
              { id: 'leave', label: 'ছুটি' },
              { id: 'marriage', label: 'বিবাহ ভাতা' },
              { id: 'education', label: 'শিক্ষা ভাতা' },
              { id: 'retirement', label: 'অবসর/LPR' },
              { id: 'other', label: 'MLR / প্রশাসনিক' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                  selectedCategory === tab.id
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

      {/* Genforms Grid / Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((genform) => (
          <div
            key={genform.id}
            className="bg-white rounded-xl border border-slate-200 hover:border-blue-900/40 hover:shadow-md transition-all p-5 flex flex-col justify-between group"
          >
            <div>
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-blue-950 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      {genform.genformSlNo}
                    </span>
                    {(() => {
                      const members = getGenformMembers(genform);
                      return members.length > 1 ? (
                        <span className="text-[11px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                          যৌথ ({toBengaliDigits(members.length)} জন){members.length > 5 ? ' · অপর পৃষ্ঠা দ্রষ্টব্য' : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500">
                          পি/ও: {genform.pNo}
                        </span>
                      );
                    })()}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mt-1 font-sans">
                    {(() => {
                      const members = getGenformMembers(genform);
                      if (members.length > 5) return `অপর পৃষ্ঠা দ্রষ্টব্য (${toBengaliDigits(members.length)} জন সদস্য)`;
                      if (members.length > 1) return members.map((m) => m.nameBn || m.nameEn).join(', ');
                      return genform.nameEn;
                    })()}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {(() => {
                      const members = getGenformMembers(genform);
                      if (members.length > 1) {
                        return `সঃ সংখ্যা: ${members.slice(0, 3).map((m) => toBengaliDigits(m.pNo)).join(', ')}${members.length > 3 ? ` (+${toBengaliDigits(members.length - 3)} জন)` : ''}`;
                      }
                      return `${genform.nameBn} · ${genform.rankWithDecorations}`;
                    })()}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 block">
                    বাঃ নৌঃ ২৩৮
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono mt-1 block">
                    {formatDateDMY(genform.signDate)}
                  </span>
                </div>
              </div>

              {/* Subject Tag */}
              <div className="py-2.5">
                <span className="text-xs font-semibold text-blue-900">
                  {genform.categoryTitleBn}
                </span>

                {/* Excerpt of paragraphs */}
                <div className="mt-2 space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-sans text-xs text-slate-700">
                  {genform.paragraphs.slice(0, 3).map((para, idx) => (
                    <div key={idx} className="line-clamp-1 text-[11px]">
                      <span className="font-bold text-slate-900 mr-1">{idx + 1}.</span>
                      {para}
                    </div>
                  ))}
                  {genform.paragraphs.length > 3 && (
                    <div className="text-[10px] text-slate-500 italic pt-1">
                      + আরও {genform.paragraphs.length - 3}টি অনুচ্ছেদ...
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card Footer */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[11px] text-slate-500">
                স্বাক্ষর: <span className="font-medium text-slate-700">{genform.signatoryName}</span> ({genform.shipOrBaseBn})
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {isAdmin && onEditGenform && (
                  <button
                    type="button"
                    onClick={() => onEditGenform(genform)}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md font-semibold text-xs transition-colors cursor-pointer"
                    title="অ্যাডমিন: জেনফর্মের সকল তথ্য এডিট করুন"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                    এডিট
                  </button>
                )}

                {isAdmin && onDeleteGenform && (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmTarget(genform)}
                    className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md font-semibold text-xs transition-colors cursor-pointer"
                    title="অ্যাডমিন: এই জেনফর্মটি মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    মুছুন
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setQrGeneratorTarget(genform)}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 rounded-md font-semibold text-xs transition-colors cursor-pointer"
                  title="QR কোড তৈরি ও সত্যতা যাচাই লিংক দেখুন"
                >
                  <QrCode className="w-3.5 h-3.5 text-indigo-700" />
                  QR লিংক
                </button>

                <button
                  onClick={() => onSelectGenform(genform)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-900 group-hover:bg-blue-950 text-white rounded-md font-semibold text-xs transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-300" />
                  জেনফর্ম দেখুন ও প্রিন্ট
                </button>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-400" />
            <p className="text-xs">কোনো সাধারণ তথ্য (Genform) পাওয়া যায়নি।</p>
          </div>
        )}
      </div>

      {/* Batch Monthly / Custom PDF Export Modal */}
      {isBatchExportOpen && (
        <BatchGenformPdfExportModal
          genforms={scopedGenforms}
          currentUser={currentUser}
          onClose={() => setIsBatchExportOpen(false)}
        />
      )}

      {/* Clean A4 Landscape State-Style Genform Print Modal (Accessible to All Applicants) */}
      {isStateSheetOpen && (
        <GenformStateSheetModal
          genforms={scopedGenforms}
          currentUser={currentUser}
          initialCategoryFilter={selectedCategory}
          onClose={() => setIsStateSheetOpen(false)}
        />
      )}

      {/* Camera-based QR Code Authenticity Scanner Modal */}
      {isQrScannerOpen && (
        <GenformQrScannerModal
          genforms={consolidatedGenforms}
          canViewFullDocument={(doc) =>
            isPrivileged ||
            (currentUser.role === 'regulating_office' &&
              (doc.prefixType !== 'O/' ||
                doc.mlrStatus === 'granted' ||
                doc.mlrStatus === 'cancelled')) ||
            matchesGenformApplicant(
              doc,
              currentUser.pNo,
              currentUser.nameBn,
              currentUser.nameEn
            )
          }
          onSelectGenform={onSelectGenform}
          onOpenVerificationView={onOpenVerificationView}
          onClose={() => setIsQrScannerOpen(false)}
        />
      )}

      {/* Per-Genform QR Generator & Verification Link Modal */}
      {qrGeneratorTarget && (
        <GenformQrGeneratorModal
          genform={qrGeneratorTarget}
          onOpenVerificationView={(targetDoc) => {
            setQrGeneratorTarget(null);
            if (onOpenVerificationView) {
              onOpenVerificationView(targetDoc);
            } else {
              onSelectGenform(targetDoc);
            }
          }}
          onClose={() => setQrGeneratorTarget(null)}
        />
      )}

      {/* Admin Delete Genform Confirmation Modal */}
      {deleteConfirmTarget && isAdmin && onDeleteGenform && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full overflow-hidden">
            <div className="bg-rose-800 text-white px-5 py-3.5 flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              জেনফর্ম মুছে ফেলার নিশ্চিতকরণ (Admin)
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="font-bold text-sm text-slate-900">
                আপনি কি নিশ্চিতভাবে জেনফর্ম ক্রমিক{' '}
                <span className="text-rose-800">{deleteConfirmTarget.genformSlNo}</span> (
                {deleteConfirmTarget.nameBn || deleteConfirmTarget.nameEn}) স্থায়ীভাবে মুছে ফেলতে চান?
              </p>
              <p className="text-[11px] text-slate-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                এটি ডাটাবেস ও আর্কাইভ থেকে মুছে যাবে। যুক্ত থাকা আবেদনের জারি অবস্থা পুনরায় অনুমোদিত পর্যায়ে ফিরে যাবে।
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTarget(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGenform(deleteConfirmTarget);
                    setDeleteConfirmTarget(null);
                  }}
                  className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-bold shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  হ্যাঁ, মুছে ফেলুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
