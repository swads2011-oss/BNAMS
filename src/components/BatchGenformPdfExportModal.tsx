import React, { useState, useMemo, useRef } from 'react';
import { OfficialGenformDocument, UserRoleProfile } from '../types/navy';
import {
  GENFORM_ATTACHMENT_ROWS_PER_PAGE,
  GenformDualCopySheet,
} from './GenformDualCopySheet';
import {
  consolidateGenformsBySerial,
  getGenformMembers,
  toBengaliDigits,
  toEnglishDigits,
} from '../utils/genformGenerator';
import {
  FileText,
  Printer,
  Calendar,
  Filter,
  CheckCircle2,
  X,
  Layers,
  ChevronRight,
  Download,
  Search,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BatchGenformPdfExportModalProps {
  genforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  onClose: () => void;
}

type FilterMode = 'month' | 'single_day' | 'date_range' | 'year';

export const BatchGenformPdfExportModal: React.FC<BatchGenformPdfExportModalProps> = ({
  genforms,
  currentUser,
  onClose,
}) => {
  const { language } = useLanguage();
  const printAreaRef = useRef<HTMLDivElement>(null);

  // Filter states
  const [filterMode, setFilterMode] = useState<FilterMode>('month');
  const [selectedCellType, setSelectedCellType] = useState<'all' | 'officers' | 'sailors'>(() => {
    if (currentUser.role === 'genform_cell_officers') return 'officers';
    if (currentUser.role === 'genform_cell_sailors') return 'sailors';
    return 'all';
  });

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1 - 12

  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedSingleDate, setSelectedSingleDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [dateRangeStart, setDateRangeStart] = useState<string>(
    `${currentYear}-01-01`
  );
  const [dateRangeEnd, setDateRangeEnd] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const [activeTab, setActiveTab] = useState<'selection' | 'preview'>('selection');

  // Helper to parse dates from genforms (supports DD-MM-YYYY and YYYY-MM-DD)
  const parseGenformDate = (dateStr: string) => {
    if (!dateStr) return null;
    const clean = toEnglishDigits(dateStr.trim());
    const parts = clean.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        // YYYY-MM-DD
        return {
          year: parseInt(parts[0], 10),
          month: parseInt(parts[1], 10),
          day: parseInt(parts[2], 10),
          formatted: clean,
        };
      } else {
        // DD-MM-YYYY
        return {
          year: parseInt(parts[2], 10),
          month: parseInt(parts[1], 10),
          day: parseInt(parts[0], 10),
          formatted: `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`,
        };
      }
    }
    return null;
  };

  // Consolidate same-serial genforms and filter according to user selection
  const matchedGenforms = useMemo(() => {
    const consolidated = consolidateGenformsBySerial(genforms);
    return consolidated.filter((g) => {
      // 1. Filter by cell type
      const isOfficer = g.prefixType === 'O/' || g.genformSlNo.startsWith('O/');
      if (selectedCellType === 'officers' && !isOfficer) return false;
      if (selectedCellType === 'sailors' && isOfficer) return false;

      // 2. Parse date
      const parsed = parseGenformDate(g.signDate) || parseGenformDate(g.publishedAt);
      if (!parsed) return true; // fallback include if date is irregular

      if (filterMode === 'month') {
        return parsed.year === selectedYear && parsed.month === selectedMonth;
      } else if (filterMode === 'single_day') {
        const targetParsed = parseGenformDate(selectedSingleDate);
        if (!targetParsed) return true;
        return (
          parsed.year === targetParsed.year &&
          parsed.month === targetParsed.month &&
          parsed.day === targetParsed.day
        );
      } else if (filterMode === 'date_range') {
        const start = parseGenformDate(dateRangeStart);
        const end = parseGenformDate(dateRangeEnd);
        if (!start || !end) return true;
        const gTime = new Date(parsed.year, parsed.month - 1, parsed.day).getTime();
        const sTime = new Date(start.year, start.month - 1, start.day).getTime();
        const eTime = new Date(end.year, end.month - 1, end.day).getTime();
        return gTime >= sTime && gTime <= eTime;
      } else if (filterMode === 'year') {
        return parsed.year === selectedYear;
      }
      return true;
    });
  }, [
    genforms,
    selectedCellType,
    filterMode,
    selectedMonth,
    selectedYear,
    selectedSingleDate,
    dateRangeStart,
    dateRangeEnd,
  ]);

  const totalPrintableSheets = useMemo(() => {
    return matchedGenforms.reduce((sum, g) => {
      const members = getGenformMembers(g);
      const attachmentPages =
        members.length > 5
          ? Math.ceil(members.length / GENFORM_ATTACHMENT_ROWS_PER_PAGE)
          : 0;
      return sum + 1 + attachmentPages;
    }, 0);
  }, [matchedGenforms]);

  const monthNamesBn = [
    'জানুয়ারি (January)',
    'ফেব্রুয়ারি (February)',
    'মার্চ (March)',
    'এপ্রিল (April)',
    'মে (May)',
    'জুন (June)',
    'জুলাই (July)',
    'আগস্ট (August)',
    'সেপ্টেম্বর (September)',
    'অক্টোবর (October)',
    'নভেম্বর (November)',
    'ডিসেম্বর (December)',
  ];

  const handlePrintBatch = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="no-print px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-950 border border-blue-700 flex items-center justify-center text-amber-400">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-white">
                  মাসিক ও কাস্টম সময়কালের জেনফর্ম PDF এক্সপোর্ট ও প্রিন্ট
                </h3>
                <span className="text-[11px] bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded font-mono">
                  8.5" × 13.5" Portrait (২ কপি)
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                ১ মাসে বা কাস্টম দিন/বছর অনুযায়ী ইস্যুকৃত সকল জেনফর্ম একত্রিত করে প্রতিটি পাতায় ২ কপি সহকারে PDF তৈরি করুন
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation & Controls Bar */}
        <div className="no-print bg-slate-100 border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('selection')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'selection'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
              }`}
            >
              ফিল্টার ও জেনফর্ম নির্বাচন ({matchedGenforms.length}টি প্রস্তুত)
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
              }`}
            >
              সম্পূর্ণ PDF পেজ ভিউ ({totalPrintableSheets}টি পাতা)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintBatch}
              disabled={matchedGenforms.length === 0}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-100" />
              PDF ডাউনলোড / প্রিন্ট করুন ({totalPrintableSheets}টি পাতা)
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'selection' && (
            <div className="space-y-6">
              {/* Filter Criteria Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Filter className="w-4 h-4 text-blue-900" />
                    জেনফর্ম ফিল্টারিং সময়কাল ও সেল নির্বাচন
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    মোট জেনফর্ম: {genforms.length}টি
                  </span>
                </div>

                {/* Filter Mode Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'month', label: '১ মাস অনুযায়ী (Monthly)' },
                    { id: 'single_day', label: '১ নির্দিষ্ট দিন (Single Date)' },
                    { id: 'date_range', label: 'কাস্টম তারিখ ব্যাপ্তি (Range)' },
                    { id: 'year', label: 'নির্দিষ্ট বছর (Annual Year)' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setFilterMode(mode.id as FilterMode)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer ${
                        filterMode === mode.id
                          ? 'bg-blue-900 text-white border-blue-950 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {/* Specific Filter Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {/* Cell Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      জেনফর্ম ইস্যু সেল:
                    </label>
                    <select
                      value={selectedCellType}
                      onChange={(e) => setSelectedCellType(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-lg text-xs bg-white text-slate-900 font-semibold focus:ring-1 focus:ring-blue-900"
                    >
                      <option value="all">সকল সেল (কর্মকর্তা ও নাবিক)</option>
                      <option value="officers">জেনফর্ম ইস্যু সেল (কর্মকর্তা - O/)</option>
                      <option value="sailors">জেনফর্ম ইস্যু সেল (নাবিক - অ/)</option>
                    </select>
                  </div>

                  {filterMode === 'month' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          মাস নির্বাচন করুন:
                        </label>
                        <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                          className="w-full px-3 py-2 border rounded-lg text-xs bg-white text-slate-900 font-semibold focus:ring-1 focus:ring-blue-900"
                        >
                          {monthNamesBn.map((name, idx) => (
                            <option key={idx + 1} value={idx + 1}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          বছর নির্বাচন করুন:
                        </label>
                        <select
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                          className="w-full px-3 py-2 border rounded-lg text-xs bg-white text-slate-900 font-mono font-bold focus:ring-1 focus:ring-blue-900"
                        >
                          {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
                            <option key={y} value={y}>
                              {y} (বাৎসরিক চক্র)
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {filterMode === 'single_day' && (
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ১টি নির্দিষ্ট দিন নির্বাচন করুন:
                      </label>
                      <input
                        type="date"
                        value={selectedSingleDate}
                        onChange={(e) => setSelectedSingleDate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-lg text-xs bg-white font-mono text-slate-900"
                      />
                    </div>
                  )}

                  {filterMode === 'date_range' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          শুরুর তারিখ (From):
                        </label>
                        <input
                          type="date"
                          value={dateRangeStart}
                          onChange={(e) => setDateRangeStart(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-xs bg-white font-mono text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          শেষ তারিখ (To):
                        </label>
                        <input
                          type="date"
                          value={dateRangeEnd}
                          onChange={(e) => setDateRangeEnd(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-xs bg-white font-mono text-slate-900"
                        />
                      </div>
                    </>
                  )}

                  {filterMode === 'year' && (
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        বাৎসরিক চক্র (০১ জানুয়ারি - ৩১ ডিসেম্বর):
                      </label>
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                        className="w-full px-3 py-2 border rounded-lg text-xs bg-white text-slate-900 font-mono font-bold"
                      >
                        {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
                          <option key={y} value={y}>
                            {y} (০১ জানুয়ারি হতে ৩১ ডিসেম্বর পর্যন্ত)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Matched Summary Banner */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <div>
                    <span className="font-bold">
                      {matchedGenforms.length}টি জেনফর্ম নির্বাচন সম্পন্ন হয়েছে
                    </span>
                    <span className="text-emerald-700 ml-1">
                      (প্রিন্ট / PDF এ মোট {totalPrintableSheets}টি পৃষ্ঠা তৈরি হবে)
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-emerald-800">
                  * প্রত্যেক পৃষ্ঠায় একই জেনফর্ম ২ টি করে (উর্ধ্বতন ও অফিস কপি, ১ ইঞ্চি ব্যবধানে) স্বয়ংক্রিয়ভাবে সাজানো হবে।
                </div>
              </div>

              {/* Matched Genforms Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
                  <span>নির্বাচিত জেনফর্মসমূহের তালিকা ({matchedGenforms.length}টি)</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    পৃষ্ঠা মাপ: 13.5" × 8.5" Landscape (মার্জিন ০.৫ ইঞ্চি)
                  </span>
                </div>

                <div className="overflow-x-auto max-h-[340px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[10px] tracking-wider border-b">
                      <tr>
                        <th className="py-2.5 px-4">ক্রমিক</th>
                        <th className="py-2.5 px-4">জেনফর্ম নং</th>
                        <th className="py-2.5 px-4">ব্যক্তিগত নং</th>
                        <th className="py-2.5 px-4">নাম ও পদবী</th>
                        <th className="py-2.5 px-4">ক্যাটাগরি</th>
                        <th className="py-2.5 px-4">স্বাক্ষরের তারিখ</th>
                        <th className="py-2.5 px-4">জাহাজ/ঘাঁটি</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {matchedGenforms.map((g, idx) => (
                        <tr key={g.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4 font-mono font-bold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold text-blue-950">
                            {g.genformSlNo}
                          </td>
                          <td className="py-2.5 px-4 font-mono">
                            {(() => {
                              const ms = getGenformMembers(g);
                              return ms.length > 1
                                ? `${ms.length} জন (যৌথ)`
                                : g.pNo;
                            })()}
                          </td>
                          <td className="py-2.5 px-4">
                            {(() => {
                              const ms = getGenformMembers(g);
                              return (
                                <>
                                  <div className="font-bold text-slate-900">
                                    {ms.length > 5
                                      ? `অপর পৃষ্ঠা দ্রষ্টব্য (${toBengaliDigits(ms.length)} জন)`
                                      : ms.length > 1
                                      ? ms.map((m) => m.nameBn || m.nameEn).join(', ')
                                      : g.nameEn}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {ms.length > 1
                                      ? `সঃ সংখ্যা: ${ms.slice(0, 4).map((m) => m.pNo).join(', ')}${ms.length > 4 ? '...' : ''}`
                                      : g.rankWithDecorations}
                                  </div>
                                </>
                              );
                            })()}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-800">
                            {g.categoryTitleBn}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-700">{g.signDate}</td>
                          <td className="py-2.5 px-4 text-slate-600">{g.shipOrBaseBn}</td>
                        </tr>
                      ))}

                      {matchedGenforms.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                            নির্বাচিত ফিল্টারে কোনো জেনফর্ম পাওয়া যায়নি। অনুগ্রহ করে সময়কাল বা সেল পরিবর্তন করুন।
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Complete Preview Tab */}
          {activeTab === 'preview' && (
            <div className="space-y-6">
              <div className="no-print bg-amber-50 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 flex items-center justify-between">
                <div>
                  <span className="font-bold">লাইভ প্রিন্ট প্রিভিউ:</span> মোট {matchedGenforms.length}টি জেনফর্ম ({totalPrintableSheets}টি পৃষ্ঠা)। প্রত্যেক মূল পৃষ্ঠায় একই জেনফর্মের ২ কপি এবং ৫+ সদস্যের ক্ষেত্রে সংযুক্ত তালিকা পৃষ্ঠা সাজানো হয়েছে।
                </div>
                <button
                  onClick={handlePrintBatch}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PDF প্রিন্ট / সেভ করুন
                </button>
              </div>

              {/* Printable batch sheets container */}
              <div
                ref={printAreaRef}
                className="space-y-8 print:space-y-0 overflow-x-auto pb-6 print:overflow-visible print:pb-0"
              >
                {matchedGenforms.map((genform, idx) => (
                  <div
                    key={genform.id}
                    className="bg-slate-200/80 p-4 sm:p-6 rounded-xl border border-slate-300 shadow-inner mx-auto w-fit print:p-0 print:border-none print:shadow-none print:bg-white"
                  >
                    <div className="text-[10px] font-mono text-slate-500 mb-2 no-print">
                      পৃষ্ঠা {idx + 1} / {matchedGenforms.length} · জেনফর্ম: {genform.genformSlNo} ({genform.pNo})
                    </div>
                    <div className="bg-white shadow-2xl border border-slate-400/80 p-6 print:p-0 print:border-none print:shadow-none print:m-0">
                      <GenformDualCopySheet
                        genform={genform}
                        isLastPage={idx === matchedGenforms.length - 1}
                      />
                    </div>
                  </div>
                ))}

                {matchedGenforms.length === 0 && (
                  <div className="text-center py-12 text-slate-400 text-xs bg-white rounded-xl border">
                    কোনো জেনফর্ম নির্বাচিত নেই।
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
