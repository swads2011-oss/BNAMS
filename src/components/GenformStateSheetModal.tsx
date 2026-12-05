import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { OfficialGenformDocument, UserRoleProfile, ApplicationCategory } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';
import {
  consolidateGenformsBySerial,
  getGenformMembers,
  toBengaliDigits,
  toEnglishDigits,
} from '../utils/genformGenerator';

interface GenformStateSheetModalProps {
  genforms: OfficialGenformDocument[];
  currentUser: UserRoleProfile;
  initialCategoryFilter?: string;
  onClose: () => void;
}

type SheetMode = 'detailed' | 'shortcut';

const CATEGORY_META: Array<{ key: string; labelBn: string; labelEn: string }> = [
  { key: 'all', labelBn: 'সকল জেনফর্ম', labelEn: 'All Promulgated Genforms' },
  { key: 'transfer', labelBn: 'স্থায়ী বদলি ও পদায়ন', labelEn: 'Permanent Transfer' },
  { key: 'temporary_transfer', labelBn: 'অস্থায়ী বদলি (TAD)', labelEn: 'Temporary Duty (TAD)' },
  { key: 'leave', labelBn: 'ছুটি মঞ্জুরি', labelEn: 'Leave Grant' },
  { key: 'ta_da', labelBn: 'ভ্রমণ ও দৈনিক ভাতা', labelEn: 'TA / DA' },
  { key: 'marriage', labelBn: 'বিবাহ ভাতা', labelEn: 'Marriage Allowance' },
  { key: 'education', labelBn: 'শিক্ষা ভাতা', labelEn: 'Children Education Allowance' },
  { key: 'retirement', labelBn: 'অবসর / এলপিআর', labelEn: 'LPR / Retirement' },
  { key: 'clothing', labelBn: 'সরকারি ক্লোথিং পরিবর্তন', labelEn: 'Clothing Exchange' },
  { key: 'other', labelBn: 'অন্যান্য আদেশ', labelEn: 'Miscellaneous Orders' },
];

export const GenformStateSheetModal: React.FC<GenformStateSheetModalProps> = ({
  genforms,
  currentUser,
  initialCategoryFilter = 'all',
  onClose,
}) => {
  const [sheetMode, setSheetMode] = useState<SheetMode>('detailed');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.classList.add('state-sheet-modal-open');
    return () => {
      document.body.classList.remove('state-sheet-modal-open');
    };
  }, []);

  const consolidatedGenforms = useMemo(
    () => consolidateGenformsBySerial(genforms),
    [genforms]
  );

  const filteredGenforms = useMemo(() => {
    return consolidatedGenforms.filter((g) => {
      if (selectedCategory !== 'all' && g.category !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const members = getGenformMembers(g);
        const hit =
          g.genformSlNo.toLowerCase().includes(q) ||
          g.pNo.toLowerCase().includes(q) ||
          g.nameBn.toLowerCase().includes(q) ||
          g.nameEn.toLowerCase().includes(q) ||
          g.categoryTitleBn.toLowerCase().includes(q) ||
          members.some(
            (m) =>
              m.pNo.toLowerCase().includes(q) ||
              m.nameBn.toLowerCase().includes(q) ||
              m.nameEn.toLowerCase().includes(q)
          ) ||
          g.paragraphs.some((p) => p.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [consolidatedGenforms, selectedCategory, searchTerm]);

  const categoryBreakdown = useMemo(() => {
    return CATEGORY_META.filter((c) => c.key !== 'all').map((cat) => {
      const matched = consolidatedGenforms.filter((g) => g.category === (cat.key as ApplicationCategory));
      const officerCount = matched.filter(
        (g) => g.prefixType === 'O/' || toEnglishDigits(g.genformSlNo).startsWith('O/')
      ).length;
      const sailorCount = matched.length - officerCount;
      return {
        ...cat,
        officerCount,
        sailorCount,
        total: matched.length,
      };
    });
  }, [consolidatedGenforms]);

  const todayStr = formatDateDMY(new Date().toISOString());
  const nowTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const catMeta = CATEGORY_META.find((c) => c.key === selectedCategory) || CATEGORY_META[0];
  const isOfficerViewer = currentUser.type === 'officer';

  const ownerScopeLabel =
    currentUser.role === 'applicant_officer' || currentUser.role === 'applicant_sailor'
      ? `${currentUser.rankBn || currentUser.rank} ${currentUser.nameBn} (${isOfficerViewer ? `P.No ${currentUser.pNo}` : `নৌ/ ${currentUser.pNo}`})`
      : 'সকল প্রাপ্য সদস্য / তালিকাভুক্ত জেনফর্ম';

  const buildStandaloneHtml = (isWordDoc = false) => {
    const escapeHtml = (str: string) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const titleBn =
      sheetMode === 'shortcut'
        ? 'সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) শর্টকাট সংখ্যাসারণী স্টেট শীট (১ পৃষ্ঠা)'
        : `সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) স্টেট শীট — ${catMeta.labelBn}`;
    const titleEn =
      sheetMode === 'shortcut'
        ? 'OFFICIAL GENFORM (FORM BN-238) SHORTCUT SUMMARY STATE SHEET (A4 LANDSCAPE)'
        : `OFFICIAL GENFORM (FORM BN-238) STATE SHEET — ${catMeta.labelEn.toUpperCase()}`;

    const detailedRowsHtml =
      filteredGenforms.length === 0
        ? `<tr><td colspan="8" style="text-align:center;padding:20px;font-style:italic;">কোনো সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) রেকর্ড পাওয়া যায়নি।</td></tr>`
        : filteredGenforms
            .map((g, idx) => {
              const members = getGenformMembers(g);
              const isGroup = members.length > 1;
              const pFormatted = isGroup
                ? members.map((m) => (g.prefixType === 'O/' ? `P.${m.pNo}` : `নৌ/${m.pNo}`)).join(', ')
                : g.prefixType === 'O/'
                ? `P.No ${g.pNo}`
                : `নৌ/ ${g.pNo}`;
              const nameCellHtml = isGroup
                ? `<strong>যৌথ (${toBengaliDigits(members.length)} জন)</strong><br/><span style="font-size:9.5px;">${escapeHtml(
                    members.map((m) => `${m.nameBn || m.nameEn} (${m.rankBn || m.rankEn})`).join(', ')
                  )}</span>`
                : `<strong>${escapeHtml(g.nameBn || g.nameEn)}</strong><br/><span style="font-size:9.5px;">${escapeHtml(
                    g.rankWithDecorations
                  )}</span>`;
              const summaryText = g.paragraphs.join(' ');
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td style="font-weight:bold;white-space:nowrap;">${escapeHtml(g.genformSlNo)}</td>
                  <td>${escapeHtml(pFormatted)}</td>
                  <td>${nameCellHtml}</td>
                  <td style="font-weight:bold;">${escapeHtml(g.categoryTitleBn)}</td>
                  <td style="text-align:center;white-space:nowrap;">${escapeHtml(g.effectiveDateTime || g.signDate)}<br/><span style="font-size:9.5px;">(${escapeHtml(g.timeType)})</span></td>
                  <td style="font-size:10px;line-height:1.3;">${escapeHtml(summaryText)}</td>
                  <td style="white-space:nowrap;"><strong>${escapeHtml(g.signatoryName)}</strong><br/><span style="font-size:9.5px;">${escapeHtml(g.signatoryRank)} · ${escapeHtml(formatDateDMY(g.signDate))}</span></td>
                </tr>
              `;
            })
            .join('');

    const detailedHtml = `
      <table>
        <thead>
          <tr>
            <th style="width:34px;text-align:center;">ক্রঃ নং</th>
            <th>জেনফর্ম ক্রমিক নং</th>
            <th>নৌ / পি.নং</th>
            <th>নাম ও পদবি</th>
            <th>বিষয় / ক্যাটাগরি</th>
            <th style="text-align:center;">কার্যকর তারিখ ও সময়</th>
            <th>বিস্তারিত বিবরণ (অনুচ্ছেদ)</th>
            <th>স্বাক্ষরকারী ও তারিখ</th>
          </tr>
        </thead>
        <tbody>
          ${detailedRowsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right;font-weight:bold;">সর্বমোট প্রকাশিত জেনফর্ম সংখ্যা:</td>
            <td colspan="4" style="font-weight:bold;">${filteredGenforms.length} টি (${escapeHtml(catMeta.labelBn)})</td>
          </tr>
        </tfoot>
      </table>
    `;

    const totalOfficers = categoryBreakdown.reduce((s, r) => s + r.officerCount, 0);
    const totalSailors = categoryBreakdown.reduce((s, r) => s + r.sailorCount, 0);

    const shortcutHtml = `
      <table>
        <thead>
          <tr>
            <th style="width:45px;text-align:center;">ক্রঃ নং</th>
            <th>জেনফর্ম বিষয় / ক্যাটাগরি (Category)</th>
            <th style="text-align:center;width:120px;">কর্মকর্তা (O/)</th>
            <th style="text-align:center;width:120px;">নাবিক (নৌ/)</th>
            <th style="text-align:center;width:120px;">সর্বমোট সংখ্যা (টি)</th>
            <th style="text-align:center;width:110px;">মোটের শতকরা (%)</th>
          </tr>
        </thead>
        <tbody>
          ${categoryBreakdown
            .map((row, idx) => {
              const pct = consolidatedGenforms.length
                ? ((row.total / consolidatedGenforms.length) * 100).toFixed(1)
                : '0.0';
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td><strong>${escapeHtml(row.labelBn)}</strong> <span style="font-size:9.5px;">(${escapeHtml(row.labelEn)})</span></td>
                  <td style="text-align:center;">${row.officerCount}</td>
                  <td style="text-align:center;">${row.sailorCount}</td>
                  <td style="text-align:center;font-weight:bold;">${row.total}</td>
                  <td style="text-align:center;">${pct}%</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
        <tfoot>
          <tr style="border-top:2px solid #000;font-weight:bold;">
            <td colspan="2" style="text-align:right;">সর্বমোট প্রকাশিত সাধারণ তথ্য (বাঃ নৌঃ ২৩৮):</td>
            <td style="text-align:center;">${totalOfficers} টি</td>
            <td style="text-align:center;">${totalSailors} টি</td>
            <td style="text-align:center;">${consolidatedGenforms.length} টি</td>
            <td style="text-align:center;">100.0%</td>
          </tr>
        </tfoot>
      </table>
    `;

    const wordXml = isWordDoc
      ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->`
      : '';

    return `<!DOCTYPE html>
<html lang="bn" ${isWordDoc ? 'xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"' : ''}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(titleBn)}</title>
  ${wordXml}
  <style>
    @page { size: A4 landscape; margin: 9mm 10mm; }
    @page Section1 { size: 11.69in 8.27in; mso-page-orientation: landscape; margin: 0.35in 0.4in; }
    div.Section1 { page: Section1; }
    * { box-sizing: border-box; }
    body, table, th, td, p, div, span { font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif; mso-ascii-font-family: Calibri; mso-hansi-font-family: Calibri; mso-cs-font-family: Nikosh; mso-bidi-font-family: Nikosh; }
    body { color: #000; background: #fff; margin: 0; padding: 6px; font-size: 10.5px; }
    .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 6px; margin-bottom: 8px; }
    .title-box { display: inline-block; border: 2px solid #000; padding: 4px 18px; margin: 4px 0; }
    .meta { display: flex; justify-content: space-between; font-size: 10.5px; font-weight: bold; margin-top: 4px; flex-wrap: wrap; gap: 8px; }
    table { width: 100%; border-collapse: collapse; border: 2px solid #000; font-size: 10.5px; }
    th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; text-align: left; }
    th { background: #fff; font-weight: bold; }
    tr { page-break-inside: avoid; }
    .footer-sigs { display: flex; justify-content: space-between; margin-top: 34px; text-align: center; font-size: 10.5px; page-break-inside: avoid; }
    .sig-col { width: 30%; border-top: 1px solid #000; padding-top: 4px; }
  </style>
</head>
<body>
<div class="Section1">
  <div class="header">
    <div style="font-size:10.5px;font-weight:bold;">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · প্রতিরক্ষা মন্ত্রণালয়</div>
    <div style="font-size:15px;font-weight:bold;">বাংলাদেশ নৌবাহিনী (BANGLADESH NAVY)</div>
    <div style="font-size:12px;font-weight:bold;">বাঃ নৌঃ জাঃ নির্ভীক · সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) শাখা</div>
    <div class="title-box">
      <div style="font-size:14px;font-weight:bold;">${escapeHtml(titleBn)}</div>
      <div style="font-size:9.5px;font-weight:bold;">${escapeHtml(titleEn)}</div>
    </div>
    <div class="meta">
      <span>সদস্য/আওতা: ${escapeHtml(ownerScopeLabel)}</span>
      <span>কিসের স্টেট: <u>জেনফর্ম ২৩৮ স্টেট শীট (${sheetMode === 'shortcut' ? 'শর্টকাট সংখ্যা' : escapeHtml(catMeta.labelBn)})</u></span>
      <span>তারিখ ও সময়: ${escapeHtml(todayStr)} (${escapeHtml(nowTime)} ঘটিকা)</span>
      <span>মোট জেনফর্ম: ${sheetMode === 'shortcut' ? consolidatedGenforms.length : filteredGenforms.length} টি</span>
    </div>
  </div>
  ${sheetMode === 'shortcut' ? shortcutHtml : detailedHtml}
  <p style="font-size:9.5px;font-style:italic;margin-top:6px;">
    * বাঃ নৌঃ জাঃ নির্ভীক এর জারি ও সংরক্ষিত সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) রেকর্ড অনুযায়ী স্টেট শীট আকারে প্রস্তুত (A4 Landscape)।
  </p>
  <div class="footer-sigs">
    <div class="sig-col"><strong>সদস্য / আবেদনকারী</strong><br/>${escapeHtml(currentUser.rankBn || currentUser.rank)} ${escapeHtml(currentUser.nameBn)}<br/>তারিখ: ${escapeHtml(todayStr)}</div>
    <div class="sig-col"><strong>জেনফর্ম ইস্যু সেল / রেগুলেটিং</strong><br/>বাঃ নৌঃ জাঃ নির্ভীক<br/>তারিখ: ${escapeHtml(todayStr)}</div>
    <div class="sig-col"><strong>অধিনায়ক / নির্বাহী কর্মকর্তার পক্ষে</strong><br/>বাঃ নৌঃ জাঃ নির্ভীক<br/>তারিখ: ${escapeHtml(todayStr)}</div>
  </div>
</div>
</body>
</html>`;
  };

  const handlePrint = () => {
    try {
      const htmlContent = buildStandaloneHtml(false);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(htmlContent);
        doc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            window.print();
          }
          setTimeout(() => {
            if (document.body.contains(iframe)) document.body.removeChild(iframe);
          }, 1500);
        }, 250);
        return;
      }
    } catch {
      // fallback
    }
    window.print();
  };

  const handleDownloadWord = () => {
    const html = buildStandaloneHtml(true);
    const blob = new Blob(['\uFEFF' + html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Genform_State_Sheet_${sheetMode}_${todayStr.replace(/\//g, '-')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml(false);
    const blob = new Blob(['\uFEFF' + html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Genform_State_Sheet_${sheetMode}_${todayStr.replace(/\//g, '-')}_Print.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTable = () => {
    const headers =
      sheetMode === 'shortcut'
        ? ['ক্রঃ নং', 'ক্যাটাগরি', 'কর্মকর্তা', 'নাবিক', 'মোট']
        : ['ক্রঃ নং', 'জেনফর্ম নং', 'পি/ও নং', 'পদবি ও নাম', 'বিষয়', 'কার্যকর তারিখ', 'বিবরণ', 'স্বাক্ষরকারী'];
    const rows =
      sheetMode === 'shortcut'
        ? categoryBreakdown.map((r, i) => [i + 1, r.labelBn, r.officerCount, r.sailorCount, r.total].join('\t'))
        : filteredGenforms.map((g, i) => {
            const members = getGenformMembers(g);
            const pCell =
              members.length > 1
                ? members.map((m) => m.pNo).join(', ')
                : g.pNo;
            const nameCell =
              members.length > 1
                ? `যৌথ (${members.length} জন): ${members
                    .map((m) => `${m.nameBn || m.nameEn} (${m.rankBn || m.rankEn})`)
                    .join(', ')}`
                : `${g.nameBn || g.nameEn} (${g.rankWithDecorations})`;
            return [
              i + 1,
              g.genformSlNo,
              pCell,
              nameCell,
              g.categoryTitleBn,
              g.effectiveDateTime || g.signDate,
              g.paragraphs.join(' '),
              `${g.signatoryName} (${formatDateDMY(g.signDate)})`,
            ].join('\t');
          });

    const tsv = `সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) স্টেট শীট\nতারিখ: ${todayStr}\n\n${[headers.join('\t'), ...rows].join('\n')}`;
    navigator.clipboard.writeText(tsv).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleExportCSV = () => {
    const headers =
      sheetMode === 'shortcut'
        ? ['Sl No', 'Category', 'Officers', 'Sailors', 'Total']
        : ['Sl No', 'Genform No', 'P.No', 'Name & Rank', 'Category', 'Effective Date', 'Order Paragraphs', 'Signatory', 'Sign Date'];

    const rows =
      sheetMode === 'shortcut'
        ? categoryBreakdown.map((r, i) =>
            [i + 1, `"${r.labelBn}"`, r.officerCount, r.sailorCount, r.total].join(',')
          )
        : filteredGenforms.map((g, i) => {
            const members = getGenformMembers(g);
            const pCell =
              members.length > 1 ? members.map((m) => m.pNo).join(', ') : g.pNo;
            const nameCell =
              members.length > 1
                ? `যৌথ (${members.length} জন): ${members
                    .map((m) => `${m.nameBn || m.nameEn} (${m.rankBn || m.rankEn})`)
                    .join('; ')}`
                : g.nameBn || g.nameEn;
            return [
              i + 1,
              `"${g.genformSlNo}"`,
              `"${pCell}"`,
              `"${nameCell.replace(/"/g, '""')}"`,
              `"${g.categoryTitleBn}"`,
              `"${g.effectiveDateTime || g.signDate}"`,
              `"${g.paragraphs.join(' ').replace(/"/g, '""')}"`,
              `"${g.signatoryName}"`,
              `"${formatDateDMY(g.signDate)}"`,
            ].join(',');
          });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Genform_State_Sheet_${sheetMode}_${todayStr.replace(/\//g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modalContent = (
    <div
      id="state-sheet-portal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <div className="state-sheet-dialog bg-white text-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-300">
        {/* Top Interactive Control Toolbar - Hidden in Print */}
        <div className="no-print bg-slate-900 text-white p-4 border-b border-slate-800 flex flex-col gap-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-amber-400">
                জেনফর্ম (বাঃ নৌঃ ২৩৮) স্টেট শীট প্রস্তুত ও প্রিন্ট · A4 Landscape (গ্রাফিক্স ব্যতীত)
              </h2>
              <p className="text-xs text-slate-300">
                সকল আবেদনকারী ও ব্যবহারকারী নিজের/আওতাধীন প্রকাশিত জেনফর্মসমূহ স্টেট শীট আকারে A4 Landscape পেপারে প্রিন্ট বা এক্সপোর্ট করুন
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg shadow cursor-pointer"
              >
                প্রিন্ট করুন (A4 Landscape)
              </button>
              <button
                type="button"
                onClick={handleDownloadWord}
                className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg border border-blue-500 cursor-pointer"
              >
                Word (.doc)
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg border border-emerald-500 cursor-pointer"
              >
                প্রিন্ট ফাইল (.html)
              </button>
              <button
                type="button"
                onClick={handleCopyTable}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 cursor-pointer"
              >
                {copied ? 'কপি হয়েছে!' : 'টেবিল কপি'}
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 cursor-pointer"
              >
                Excel (CSV)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-rose-800 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-amber-300">শীট ধরন:</span>
              <button
                type="button"
                onClick={() => setSheetMode('detailed')}
                className={`px-3 py-1 rounded font-bold cursor-pointer ${
                  sheetMode === 'detailed'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                বিস্তারিত জেনফর্ম স্টেট
              </button>
              <button
                type="button"
                onClick={() => setSheetMode('shortcut')}
                className={`px-3 py-1 rounded font-bold cursor-pointer ${
                  sheetMode === 'shortcut'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                শর্টকাট সংখ্যাসারণী (১ পৃষ্ঠা)
              </button>
            </div>

            {sheetMode === 'detailed' && (
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="জেনফর্ম নং, পি/ও নং বা বিবরণ খুঁজুন..."
                className="px-3 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs w-64 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            )}
          </div>

          {sheetMode === 'detailed' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] text-slate-400 pr-1">ক্যাটাগরি:</span>
              {CATEGORY_META.map((cat) => {
                const count =
                  cat.key === 'all'
                    ? consolidatedGenforms.length
                    : consolidatedGenforms.filter((g) => g.category === cat.key).length;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      selectedCategory === cat.key
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cat.labelBn} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Pure Tabular Printable Content - Zero Graphics */}
        <div className="state-sheet-scroll flex-1 overflow-y-auto p-6 sm:p-8 bg-white text-black font-serif">
          <div className="text-center space-y-1 pb-3 mb-3 border-b-2 border-black">
            <div className="text-xs uppercase tracking-widest font-sans font-bold">
              গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · প্রতিরক্ষা মন্ত্রণালয়
            </div>
            <div className="text-base font-bold tracking-wide">
              বাংলাদেশ নৌবাহিনী (BANGLADESH NAVY)
            </div>
            <div className="text-xs font-semibold">
              বাঃ নৌঃ জাঃ নির্ভীক · সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) শাখা
            </div>

            <div className="pt-1">
              <div className="inline-block border-2 border-black px-6 py-1 my-1">
                <h1 className="text-sm sm:text-base font-extrabold font-sans uppercase">
                  {sheetMode === 'shortcut'
                    ? 'সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) শর্টকাট সংখ্যাসারণী স্টেট শীট (১ পৃষ্ঠা)'
                    : `সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) স্টেট শীট — ${catMeta.labelBn}`}
                </h1>
                <div className="text-[10px] font-bold font-mono">
                  {sheetMode === 'shortcut'
                    ? 'GENFORM (FORM BN-238) SHORTCUT NUMERIC SUMMARY SHEET (A4 LANDSCAPE)'
                    : `GENFORM (FORM BN-238) STATE SHEET — ${catMeta.labelEn.toUpperCase()}`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs font-sans font-semibold pt-1.5 px-1">
              <div>সদস্য/আওতা: {ownerScopeLabel}</div>
              <div>
                কিসের স্টেট:{' '}
                <span className="font-bold underline">
                  জেনফর্ম ২৩৮ স্টেট শীট ({sheetMode === 'shortcut' ? 'শর্টকাট সংখ্যা' : catMeta.labelBn})
                </span>
              </div>
              <div>
                তারিখ ও সময়: <span className="font-mono font-bold">{todayStr} ({nowTime})</span>
              </div>
              <div>
                মোট: <span className="font-mono font-bold">{sheetMode === 'shortcut' ? consolidatedGenforms.length : filteredGenforms.length} টি</span>
              </div>
            </div>
          </div>

          {sheetMode === 'shortcut' ? (
            <table className="w-full border-collapse border-2 border-black text-xs font-sans">
              <thead>
                <tr className="border-b-2 border-black">
                  <th className="border border-black p-2 text-center w-12 font-bold">ক্রঃ নং</th>
                  <th className="border border-black p-2 text-left font-bold">জেনফর্ম বিষয় / ক্যাটাগরি (Category)</th>
                  <th className="border border-black p-2 text-center w-28 font-bold">কর্মকর্তা (O/)</th>
                  <th className="border border-black p-2 text-center w-28 font-bold">নাবিক (নৌ/)</th>
                  <th className="border border-black p-2 text-center w-28 font-bold">সর্বমোট সংখ্যা (টি)</th>
                  <th className="border border-black p-2 text-center w-28 font-bold">শতকরা হার (%)</th>
                </tr>
              </thead>
              <tbody>
                {categoryBreakdown.map((row, idx) => {
                  const pct = consolidatedGenforms.length
                    ? ((row.total / consolidatedGenforms.length) * 100).toFixed(1)
                    : '0.0';
                  return (
                    <tr key={row.key}>
                      <td className="border border-black p-1.5 text-center font-mono">{idx + 1}</td>
                      <td className="border border-black p-1.5">
                        <strong>{row.labelBn}</strong>{' '}
                        <span className="text-[10.5px]">({row.labelEn})</span>
                      </td>
                      <td className="border border-black p-1.5 text-center font-mono">{row.officerCount}</td>
                      <td className="border border-black p-1.5 text-center font-mono">{row.sailorCount}</td>
                      <td className="border border-black p-1.5 text-center font-mono font-bold">{row.total}</td>
                      <td className="border border-black p-1.5 text-center font-mono">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-black font-bold">
                  <td colSpan={2} className="border border-black p-2 text-right">
                    সর্বমোট প্রকাশিত সাধারণ তথ্য (বাঃ নৌঃ ২৩৮):
                  </td>
                  <td className="border border-black p-2 text-center font-mono">
                    {categoryBreakdown.reduce((s, r) => s + r.officerCount, 0)} টি
                  </td>
                  <td className="border border-black p-2 text-center font-mono">
                    {categoryBreakdown.reduce((s, r) => s + r.sailorCount, 0)} টি
                  </td>
                  <td className="border border-black p-2 text-center font-mono">{consolidatedGenforms.length} টি</td>
                  <td className="border border-black p-2 text-center font-mono">100.0%</td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <table className="w-full border-collapse border-2 border-black text-xs font-sans">
              <thead>
                <tr className="border-b-2 border-black">
                  <th className="border border-black p-2 text-center w-10 font-bold">ক্রঃ নং</th>
                  <th className="border border-black p-2 text-left w-28 font-bold whitespace-nowrap">জেনফর্ম ক্রমিক</th>
                  <th className="border border-black p-2 text-left w-24 font-bold whitespace-nowrap">নৌ / পি.নং</th>
                  <th className="border border-black p-2 text-left w-48 font-bold">নাম ও পদবি</th>
                  <th className="border border-black p-2 text-left w-32 font-bold">বিষয় / ক্যাটাগরি</th>
                  <th className="border border-black p-2 text-center w-28 font-bold whitespace-nowrap">কার্যকর তারিখ</th>
                  <th className="border border-black p-2 text-left font-bold">জেনফর্ম আদেশ / বিস্তারিত বিবরণ</th>
                  <th className="border border-black p-2 text-left w-32 font-bold">স্বাক্ষরকারী ও তারিখ</th>
                </tr>
              </thead>
              <tbody>
                {filteredGenforms.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-black p-8 text-center font-semibold italic">
                      কোনো সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) রেকর্ড পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredGenforms.map((g, idx) => {
                    const members = getGenformMembers(g);
                    const isGroup = members.length > 1;
                    const pFormatted = isGroup
                      ? members
                          .map((m) => (g.prefixType === 'O/' ? `P.${m.pNo}` : `নৌ/${m.pNo}`))
                          .join(', ')
                      : g.prefixType === 'O/'
                      ? `P.No ${g.pNo}`
                      : `নৌ/ ${g.pNo}`;
                    return (
                      <tr key={g.id} className="border-b border-black">
                        <td className="border border-black p-1.5 text-center font-mono font-semibold">{idx + 1}</td>
                        <td className="border border-black p-1.5 font-mono font-bold whitespace-nowrap">{g.genformSlNo}</td>
                        <td className="border border-black p-1.5 font-mono">{pFormatted}</td>
                        <td className="border border-black p-1.5">
                          {isGroup ? (
                            <>
                              <div className="font-bold">
                                যৌথ ({toBengaliDigits(members.length)} জন)
                              </div>
                              <div className="text-[10px]">
                                {members.map((m) => `${m.nameBn || m.nameEn} (${m.rankBn || m.rankEn})`).join(', ')}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="font-bold">{g.nameBn || g.nameEn}</div>
                              <div className="text-[10px] font-mono">{g.rankWithDecorations}</div>
                            </>
                          )}
                        </td>
                        <td className="border border-black p-1.5 font-semibold">{g.categoryTitleBn}</td>
                        <td className="border border-black p-1.5 text-center font-mono whitespace-nowrap">
                          <div>{g.effectiveDateTime || g.signDate}</div>
                          <div className="text-[10px]">({g.timeType})</div>
                        </td>
                        <td className="border border-black p-1.5 text-[11px] leading-snug">
                          {g.paragraphs.join(' ')}
                        </td>
                        <td className="border border-black p-1.5 text-[11px] whitespace-nowrap">
                          <div className="font-bold">{g.signatoryName}</div>
                          <div className="text-[10px] font-mono">
                            {g.signatoryRank} · {formatDateDMY(g.signDate)}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-black font-bold">
                  <td colSpan={4} className="border border-black p-2 text-right">
                    সর্বমোট প্রকাশিত জেনফর্ম সংখ্যা:
                  </td>
                  <td colSpan={4} className="border border-black p-2 font-mono">
                    {filteredGenforms.length} টি ({catMeta.labelBn})
                  </td>
                </tr>
              </tfoot>
            </table>
          )}

          {/* Footer */}
          <div className="mt-4 pt-3 text-xs font-sans">
            <div className="mb-2 italic text-[11px]">
              * বাঃ নৌঃ জাঃ নির্ভীক এর প্রকাশিত ও সংরক্ষিত সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) রেকর্ড অনুযায়ী স্টেট শীট আকারে প্রস্তুত (A4 Landscape)।
            </div>
            <div className="grid grid-cols-3 gap-6 pt-10 text-center text-xs">
              <div>
                <div className="border-t border-black pt-1 mx-4">
                  <div className="font-bold">সদস্য / আবেদনকারী</div>
                  <div className="text-[10.5px]">
                    {currentUser.rankBn || currentUser.rank} {currentUser.nameBn}
                  </div>
                  <div className="text-[10px] font-mono">তারিখ: {todayStr}</div>
                </div>
              </div>
              <div>
                <div className="border-t border-black pt-1 mx-4">
                  <div className="font-bold">জেনফর্ম ইস্যু সেল / রেগুলেটিং</div>
                  <div className="text-[10.5px]">বাঃ নৌঃ জাঃ নির্ভীক</div>
                  <div className="text-[10px] font-mono">তারিখ: {todayStr}</div>
                </div>
              </div>
              <div>
                <div className="border-t border-black pt-1 mx-4">
                  <div className="font-bold">অধিনায়ক / নির্বাহী কর্মকর্তার পক্ষে</div>
                  <div className="text-[10.5px]">বাঃ নৌঃ জাঃ নির্ভীক</div>
                  <div className="text-[10px] font-mono">তারিখ: {todayStr}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
