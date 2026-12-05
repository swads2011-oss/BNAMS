import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserRoleProfile } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';
import {
  evaluateMlrEligibility,
  getDutyPostingLabelBn,
  getResidenceLabelBn,
} from '../utils/mlrHelper';
import { toBengaliDigits } from '../utils/taDaPolicyHelper';
import { Printer, Download, X, FileText } from 'lucide-react';

interface BiodataSheetModalProps {
  person: UserRoleProfile;
  onClose: () => void;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const BiodataSheetModal: React.FC<BiodataSheetModalProps> = ({
  person,
  onClose,
}) => {
  useEffect(() => {
    document.body.classList.add('biodata-sheet-modal-open');
    return () => {
      document.body.classList.remove('biodata-sheet-modal-open');
    };
  }, []);

  const isOfficer = person.type === 'officer';
  const mlrEval = evaluateMlrEligibility(person);
  const residenceLabel = getResidenceLabelBn(person.residenceType);
  const postingLabel = getDutyPostingLabelBn(person.dutyPostingType, person.baseUnitBn);
  const todayStr = formatDateDMY(new Date());

  const childrenList = Array.isArray(person.childrenList) ? person.childrenList : [];
  const educationRecords = Array.isArray(person.educationRecords) ? person.educationRecords : [];
  const courseRecords = Array.isArray(person.courseRecords) ? person.courseRecords : [];

  const buildStandaloneBiodataHtml = () => {
    const photoTag = person.photoUrl
      ? `<img src="${person.photoUrl}" alt="${escapeHtml(person.nameBn)}" style="width:95px;height:112px;object-fit:cover;border:1px solid #000;" />`
      : `<div style="width:95px;height:112px;border:1px solid #000;display:flex;align-items:center;justify-content:center;font-size:11px;color:#555;text-align:center;">ফটো<br/>${escapeHtml(person.pNo)}</div>`;

    const sigTag = person.signatureUrl
      ? `<img src="${person.signatureUrl}" alt="Signature" style="height:36px;max-width:140px;object-fit:contain;display:block;margin:0 auto 2px;" />`
      : `<div style="height:30px;"></div>`;

    const childrenRows =
      childrenList.length > 0
        ? childrenList
            .map(
              (c, idx) => `
          <tr>
            <td style="text-align:center;">${escapeHtml(toBengaliDigits(idx + 1))}</td>
            <td>${escapeHtml(c.name || '-')}${c.nameEn ? ` (${escapeHtml(c.nameEn)})` : ''}</td>
            <td style="text-align:center;">${escapeHtml(c.gender || '-')}</td>
            <td style="text-align:center;">${c.dob ? escapeHtml(formatDateDMY(c.dob)) : '-'}</td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="4" style="text-align:center;color:#555;">${escapeHtml(person.childrenNames || 'তথ্য সংযুক্ত নেই')}</td></tr>`;

    const eduRows =
      educationRecords.length > 0
        ? educationRecords
            .map(
              (ed, idx) => `
          <tr>
            <td style="text-align:center;">${escapeHtml(toBengaliDigits(idx + 1))}</td>
            <td>${escapeHtml(ed.examName || '-')}</td>
            <td>${escapeHtml(ed.institution || '-')}</td>
            <td style="text-align:center;">${escapeHtml(ed.passingYear || '-')}</td>
            <td style="text-align:center;">${escapeHtml(ed.gpaOrResult || '-')}</td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="5" style="text-align:center;color:#555;">${escapeHtml(person.educationalQualifications || 'তথ্য সংযুক্ত নেই')}</td></tr>`;

    const courseRows =
      courseRecords.length > 0
        ? courseRecords
            .map(
              (cr, idx) => `
          <tr>
            <td style="text-align:center;">${escapeHtml(toBengaliDigits(idx + 1))}</td>
            <td>${escapeHtml(cr.courseName || '-')}</td>
            <td>${escapeHtml(cr.institute || '-')}</td>
            <td style="text-align:center;">${escapeHtml(cr.year || '-')}</td>
            <td style="text-align:center;">${escapeHtml(cr.result || '-')}</td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="5" style="text-align:center;color:#555;">${escapeHtml(person.militaryCourses || 'তথ্য সংযুক্ত নেই')}</td></tr>`;

    return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>Service Biodata - ${escapeHtml(person.pNo)} (${escapeHtml(person.nameEn)})</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 12mm; }
    * { box-sizing: border-box; }
    body, table, th, td, p, div, span {
      font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif;
    }
    body {
      color: #000;
      background: #fff;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #000;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .header h1 { font-size: 15px; margin: 0; font-weight: bold; }
    .header h2 { font-size: 12px; margin: 2px 0 0; font-weight: bold; text-decoration: underline; }
    .header p { font-size: 10px; margin: 2px 0 0; }
    .section-title {
      font-size: 11.5px;
      font-weight: bold;
      background: #f1f5f9;
      border: 1px solid #000;
      padding: 4px 8px;
      margin: 10px 0 0;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: middle; font-size: 10.5px; }
    th { background: #f8fafc; font-weight: bold; text-align: left; }
    .label { width: 22%; font-weight: bold; background: #f8fafc; }
    .val { width: 28%; }
  </style>
</head>
<body>
  <div class="header">
    <h1>বাংলাদেশ নৌবাহিনী — অফিসিয়াল পার্সোনেল সার্ভিস বায়োডাটা</h1>
    <h2>BANGLADESH NAVY · PERSONNEL SERVICE BIODATA &amp; RECORD SHEET</h2>
    <p>ইউনিট / ঘাঁটি: ${escapeHtml(person.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক')} · প্রস্তুত তারিখ: ${escapeHtml(todayStr)}</p>
  </div>

  <table style="margin-bottom:8px;">
    <tbody>
      <tr>
        <td class="label">${isOfficer ? 'ব্যক্তিগত নং (P.No)' : 'অফিসিয়াল নং (O.No)'}</td>
        <td style="font-weight:bold;font-size:12px;">${escapeHtml(person.pNo)} (${isOfficer ? 'কর্মকর্তা / Officer' : 'নাবিক / Sailor'})</td>
        <td class="label">পদবি ও শাখা</td>
        <td>${escapeHtml(person.rankBn)} (${escapeHtml(person.rankEn)}) · ${escapeHtml(person.branchBn)}</td>
        <td rowspan="4" style="width:108px;text-align:center;vertical-align:middle;">${photoTag}</td>
      </tr>
      <tr>
        <td class="label">পূর্ণ নাম (বাংলা)</td>
        <td style="font-weight:bold;">${escapeHtml(person.nameBn)}</td>
        <td class="label">পূর্ণ নাম (ইংরেজি)</td>
        <td style="font-weight:bold;">${escapeHtml(person.nameEn)}</td>
      </tr>
      <tr>
        <td class="label">বর্তমান ইউনিট</td>
        <td>${escapeHtml(person.baseUnitBn)}</td>
        <td class="label">নিযুক্তি (Appt)</td>
        <td>${escapeHtml(person.appointmentBn || '-')}</td>
      </tr>
      <tr>
        <td class="label">বসবাসের ধরন</td>
        <td style="font-weight:bold;">${escapeHtml(residenceLabel)}</td>
        <td class="label">কর্মস্থল ও MLR অবস্থা</td>
        <td><strong>${escapeHtml(postingLabel)}</strong><br/><span>${escapeHtml(mlrEval.reasonBn)}</span></td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">১। ব্যক্তিগত ও পারিবারিক তথ্যাবলি (Personal &amp; Family Particulars)</div>
  <table>
    <tbody>
      <tr>
        <td class="label">পিতার নাম</td>
        <td class="val">${escapeHtml(person.fatherName || '-')}</td>
        <td class="label">মাতার নাম</td>
        <td class="val">${escapeHtml(person.motherName || '-')}</td>
      </tr>
      <tr>
        <td class="label">জন্ম তারিখ ও বয়স</td>
        <td class="val">${person.dob ? escapeHtml(formatDateDMY(person.dob)) : '-'} ${person.age ? `(${escapeHtml(String(person.age))} বছর)` : ''}</td>
        <td class="label">ধর্ম ও জাতি</td>
        <td class="val">${escapeHtml(person.religion || '-')} / ${escapeHtml(person.ethnicity || '-')}</td>
      </tr>
      <tr>
        <td class="label">রক্তের গ্রুপ ও উচ্চতা</td>
        <td class="val">${escapeHtml(person.bloodGroup || '-')} · ${escapeHtml(String(person.heightFeet || '-'))} ফুট ${escapeHtml(String(person.heightInches || '0'))} ইঞ্চি</td>
        <td class="label">মেডিকেল ক্যাটাগরি</td>
        <td class="val">${escapeHtml(person.medicalCategory || 'A1')}</td>
      </tr>
      <tr>
        <td class="label">জাতীয় পরিচয়পত্র (NID)</td>
        <td class="val">${escapeHtml(person.nidNumber || '-')}</td>
        <td class="label">মোবাইল ও জরুরি নম্বর</td>
        <td class="val">${escapeHtml(person.phone || '-')} / ${escapeHtml(person.emergencyContact || '-')}</td>
      </tr>
      <tr>
        <td class="label">অফিসিয়াল ইমেইল</td>
        <td class="val">${escapeHtml(person.email || '-')}</td>
        <td class="label">চাকুরিতে যোগদান</td>
        <td class="val">${person.joinedDate ? escapeHtml(formatDateDMY(person.joinedDate)) : '-'}</td>
      </tr>
      <tr>
        <td class="label">স্ত্রীর/স্বামীর নাম</td>
        <td colspan="3">${escapeHtml(person.spouseName || '-')}${person.spouseNameEn ? ` (${escapeHtml(person.spouseNameEn)})` : ''}</td>
      </tr>
      <tr>
        <td class="label">বর্তমান ঠিকানা</td>
        <td colspan="3">${escapeHtml(person.presentAddress || '-')}</td>
      </tr>
      <tr>
        <td class="label">স্থায়ী ঠিকানা</td>
        <td colspan="3">${escapeHtml(person.permanentAddress || '-')}</td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">২। সন্তানদের বিবরণ (Children Particulars)</div>
  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">ক্রঃ</th>
        <th>সন্তানের নাম (বাংলা ও ইংরেজি)</th>
        <th style="width:120px;text-align:center;">লিঙ্গ</th>
        <th style="width:120px;text-align:center;">জন্ম তারিখ</th>
      </tr>
    </thead>
    <tbody>${childrenRows}</tbody>
  </table>

  <div class="section-title">৩। বেতন গ্রেড, মূল বেতন ও ব্যাংক হিসাব (Pay Grade &amp; Bank Info)</div>
  <table>
    <tbody>
      <tr>
        <td class="label">সাবস্টেন্টিভ গ্রেড</td>
        <td class="val">${escapeHtml(person.payGrade || (person.payGradeNum ? `গ্রেড-${person.payGradeNum}` : '-'))}</td>
        <td class="label">মূল বেতন ও স্কেল</td>
        <td class="val">${person.basicPay ? `${escapeHtml(String(person.basicPay))}/-` : '-'} (${escapeHtml(person.payScale || '-')})</td>
      </tr>
      <tr>
        <td class="label">ব্যাংকের নাম ও শাখা</td>
        <td class="val">${escapeHtml(person.bankName || '-')}</td>
        <td class="label">ব্যাংক হিসাব নং</td>
        <td class="val">${escapeHtml(person.bankAccountNo || '-')}</td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">৪। শিক্ষাগত যোগ্যতা (Educational Qualifications)</div>
  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">ক্রঃ</th>
        <th>পরীক্ষার নাম</th>
        <th>প্রতিষ্ঠানের নাম</th>
        <th style="width:85px;text-align:center;">পাশের সন</th>
        <th style="width:95px;text-align:center;">জিপিএ / ফলাফল</th>
      </tr>
    </thead>
    <tbody>${eduRows}</tbody>
  </table>

  <div class="section-title">৫। সামরিক ও পেশাগত কোর্সসমূহ (Military &amp; Professional Courses)</div>
  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">ক্রঃ</th>
        <th>কোর্সের নাম</th>
        <th>ইন্সটিটিউট</th>
        <th style="width:85px;text-align:center;">সাল</th>
        <th style="width:95px;text-align:center;">ফলাফল</th>
      </tr>
    </thead>
    <tbody>${courseRows}</tbody>
  </table>

  <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:24px;padding-top:8px;">
    <div style="text-align:center;min-width:170px;">
      ${sigTag}
      <div style="border-top:1px solid #000;padding-top:3px;font-weight:bold;">সদস্যের স্বাক্ষর (${escapeHtml(person.pNo)})</div>
    </div>
    <div style="text-align:center;min-width:200px;">
      <div style="height:38px;"></div>
      <div style="border-top:1px solid #000;padding-top:3px;font-weight:bold;">বিভাগীয় / অনুমোদনকারী কর্মকর্তার প্রতিস্বাক্ষর</div>
    </div>
  </div>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    const html = buildStandaloneBiodataHtml();
    try {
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
        doc.write(html);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 1500);
        }, 250);
        return;
      }
    } catch {
      // Fallback
    }
    window.print();
  };

  const handleDownloadHtml = () => {
    const html = buildStandaloneBiodataHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Navy_Biodata_${person.pNo}_${person.nameEn.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const content = (
    <div
      id="biodata-sheet-portal"
      className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6 flex items-center justify-center print:p-0 print:bg-white print:block"
    >
      <div className="biodata-sheet-dialog bg-white rounded-xl shadow-2xl border border-slate-300 max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:rounded-none print:max-w-none print:max-h-none">
        {/* Top Toolbar (Hidden in print) */}
        <div className="no-print shrink-0 px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-amber-300">
                অফিসিয়াল সার্ভিস বায়োডাটা PDF এক্সপোর্ট (A4 Portrait)
              </h3>
              <p className="text-[11px] text-slate-300">
                {person.rankBn} {person.nameBn} ({isOfficer ? 'P.No' : 'O.No'}: {person.pNo})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF সেভ / প্রিন্ট করুন
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              HTML ডাউনলোড
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-rose-800 hover:bg-rose-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              বন্ধ করুন
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet Content */}
        <div className="biodata-sheet-scroll flex-1 min-h-0 overflow-y-auto p-6 sm:p-8 bg-white text-black text-[11px] leading-snug space-y-3 print:p-0 print:overflow-visible">
          <div className="text-center border-b-2 border-black pb-2.5">
            <h1 className="text-base font-extrabold">
              বাংলাদেশ নৌবাহিনী — অফিসিয়াল পার্সোনেল সার্ভিস বায়োডাটা
            </h1>
            <h2 className="text-xs font-bold underline mt-0.5">
              BANGLADESH NAVY · PERSONNEL SERVICE BIODATA &amp; RECORD SHEET
            </h2>
            <p className="text-[10.5px] mt-1">
              ইউনিট / ঘাঁটি: <strong>{person.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক'}</strong> · প্রস্তুত তারিখ: {todayStr}
            </p>
          </div>

          {/* Identity & Photo Table */}
          <table className="w-full border-collapse border border-black">
            <tbody>
              <tr>
                <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">
                  {isOfficer ? 'ব্যক্তিগত নং (P.No)' : 'অফিসিয়াল নং (O.No)'}
                </td>
                <td className="border border-black p-1.5 font-bold font-mono text-xs w-[30%]">
                  {person.pNo} ({isOfficer ? 'কর্মকর্তা / Officer' : 'নাবিক / Sailor'})
                </td>
                <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">পদবি ও শাখা</td>
                <td className="border border-black p-1.5">
                  {person.rankBn} ({person.rankEn}) · {person.branchBn}
                </td>
                <td rowSpan={4} className="border border-black p-1.5 text-center align-middle w-28">
                  {person.photoUrl ? (
                    <img
                      src={person.photoUrl}
                      alt={person.nameBn}
                      className="w-24 h-28 object-cover border border-black mx-auto"
                    />
                  ) : (
                    <div className="w-24 h-28 border border-black mx-auto flex flex-col items-center justify-center text-[10px] text-slate-600">
                      <span>পাসপোর্ট ছবি</span>
                      <span className="font-mono font-bold">{person.pNo}</span>
                    </div>
                  )}
                </td>
              </tr>
              <tr>
                <td className="border border-black p-1.5 font-bold bg-slate-50">পূর্ণ নাম (বাংলা)</td>
                <td className="border border-black p-1.5 font-bold">{person.nameBn}</td>
                <td className="border border-black p-1.5 font-bold bg-slate-50">পূর্ণ নাম (ইংরেজি)</td>
                <td className="border border-black p-1.5 font-bold font-mono">{person.nameEn}</td>
              </tr>
              <tr>
                <td className="border border-black p-1.5 font-bold bg-slate-50">বর্তমান ইউনিট</td>
                <td className="border border-black p-1.5">{person.baseUnitBn}</td>
                <td className="border border-black p-1.5 font-bold bg-slate-50">নিযুক্তি (Appt)</td>
                <td className="border border-black p-1.5">{person.appointmentBn || '-'}</td>
              </tr>
              <tr>
                <td className="border border-black p-1.5 font-bold bg-slate-50">বসবাসের ধরন</td>
                <td className="border border-black p-1.5 font-bold">{residenceLabel}</td>
                <td className="border border-black p-1.5 font-bold bg-slate-50">কর্মস্থল ও MLR</td>
                <td className="border border-black p-1.5">
                  <div className="font-bold">{postingLabel}</div>
                  <div className={`text-[10px] font-semibold ${mlrEval.eligible ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {mlrEval.reasonBn}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Section 1: Personal & Family */}
          <div>
            <div className="font-bold bg-slate-100 border border-b-0 border-black px-2 py-1 text-xs">
              ১। ব্যক্তিগত ও পারিবারিক তথ্যাবলি (Personal &amp; Family Particulars)
            </div>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">পিতার নাম</td>
                  <td className="border border-black p-1.5 w-[30%]">{person.fatherName || '-'}</td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">মাতার নাম</td>
                  <td className="border border-black p-1.5">{person.motherName || '-'}</td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">জন্ম তারিখ ও বয়স</td>
                  <td className="border border-black p-1.5">
                    {person.dob ? formatDateDMY(person.dob) : '-'}{' '}
                    {person.age ? `(${person.age} বছর)` : ''}
                  </td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">ধর্ম ও জাতি</td>
                  <td className="border border-black p-1.5">
                    {person.religion || '-'} / {person.ethnicity || '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">রক্তের গ্রুপ ও উচ্চতা</td>
                  <td className="border border-black p-1.5">
                    {person.bloodGroup || '-'} · {person.heightFeet || '-'} ফুট {person.heightInches || '0'} ইঞ্চি
                  </td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">মেডিকেল ক্যাটাগরি</td>
                  <td className="border border-black p-1.5 font-mono font-bold">{person.medicalCategory || 'A1'}</td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">জাতীয় পরিচয়পত্র (NID)</td>
                  <td className="border border-black p-1.5 font-mono">{person.nidNumber || '-'}</td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">মোবাইল ও জরুরি নম্বর</td>
                  <td className="border border-black p-1.5 font-mono">
                    {person.phone || '-'} / {person.emergencyContact || '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">অফিসিয়াল ইমেইল</td>
                  <td className="border border-black p-1.5 font-mono">{person.email || '-'}</td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">চাকুরিতে যোগদান</td>
                  <td className="border border-black p-1.5 font-mono">
                    {person.joinedDate ? formatDateDMY(person.joinedDate) : '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">স্ত্রীর/স্বামীর নাম</td>
                  <td colSpan={3} className="border border-black p-1.5">
                    {person.spouseName || '-'}
                    {person.spouseNameEn ? ` (${person.spouseNameEn})` : ''}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">বর্তমান ঠিকানা</td>
                  <td colSpan={3} className="border border-black p-1.5">{person.presentAddress || '-'}</td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">স্থায়ী ঠিকানা</td>
                  <td colSpan={3} className="border border-black p-1.5">{person.permanentAddress || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Children */}
          <div>
            <div className="font-bold bg-slate-100 border border-b-0 border-black px-2 py-1 text-xs">
              ২। সন্তানদের বিবরণ (Children Particulars)
            </div>
            <table className="w-full border-collapse border border-black">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-black p-1.5 w-12 text-center">ক্রঃ</th>
                  <th className="border border-black p-1.5 text-left">সন্তানের নাম (বাংলা ও ইংরেজি)</th>
                  <th className="border border-black p-1.5 w-32 text-center">লিঙ্গ</th>
                  <th className="border border-black p-1.5 w-32 text-center">জন্ম তারিখ</th>
                </tr>
              </thead>
              <tbody>
                {childrenList.length > 0 ? (
                  childrenList.map((c, idx) => (
                    <tr key={c.id}>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {toBengaliDigits(idx + 1)}
                      </td>
                      <td className="border border-black p-1.5">
                        {c.name || '-'}
                        {c.nameEn ? ` (${c.nameEn})` : ''}
                      </td>
                      <td className="border border-black p-1.5 text-center">{c.gender || '-'}</td>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {c.dob ? formatDateDMY(c.dob) : '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="border border-black p-2 text-center text-slate-600">
                      {person.childrenNames || 'কোনো সন্তানের তথ্য সংযুক্ত নেই'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Section 3: Pay & Bank */}
          <div>
            <div className="font-bold bg-slate-100 border border-b-0 border-black px-2 py-1 text-xs">
              ৩। বেতন গ্রেড, মূল বেতন ও ব্যাংক হিসাব (Pay Grade &amp; Bank Details)
            </div>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">সাবস্টেন্টিভ গ্রেড</td>
                  <td className="border border-black p-1.5 w-[30%]">
                    {person.payGrade || (person.payGradeNum ? `গ্রেড-${person.payGradeNum}` : '-')}
                  </td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/5">মূল বেতন ও স্কেল</td>
                  <td className="border border-black p-1.5 font-mono">
                    {person.basicPay ? `${person.basicPay}/-` : '-'} ({person.payScale || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">ব্যাংকের নাম ও শাখা</td>
                  <td className="border border-black p-1.5">{person.bankName || '-'}</td>
                  <td className="border border-black p-1.5 font-bold bg-slate-50">ব্যাংক হিসাব নং</td>
                  <td className="border border-black p-1.5 font-mono">{person.bankAccountNo || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 4: Education */}
          <div>
            <div className="font-bold bg-slate-100 border border-b-0 border-black px-2 py-1 text-xs">
              ৪। শিক্ষাগত যোগ্যতা (Educational Qualifications)
            </div>
            <table className="w-full border-collapse border border-black">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-black p-1.5 w-12 text-center">ক্রঃ</th>
                  <th className="border border-black p-1.5 text-left">পরীক্ষার নাম</th>
                  <th className="border border-black p-1.5 text-left">প্রতিষ্ঠানের নাম</th>
                  <th className="border border-black p-1.5 w-24 text-center">পাশের সন</th>
                  <th className="border border-black p-1.5 w-28 text-center">জিপিএ / ফলাফল</th>
                </tr>
              </thead>
              <tbody>
                {educationRecords.length > 0 ? (
                  educationRecords.map((ed, idx) => (
                    <tr key={ed.id}>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {toBengaliDigits(idx + 1)}
                      </td>
                      <td className="border border-black p-1.5">{ed.examName || '-'}</td>
                      <td className="border border-black p-1.5">{ed.institution || '-'}</td>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {ed.passingYear || '-'}
                      </td>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {ed.gpaOrResult || '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="border border-black p-2 text-center text-slate-600">
                      {person.educationalQualifications || 'শিক্ষাগত যোগ্যতার তথ্য সংযুক্ত নেই'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Section 5: Courses */}
          <div>
            <div className="font-bold bg-slate-100 border border-b-0 border-black px-2 py-1 text-xs">
              ৫। সামরিক ও পেশাগত কোর্সসমূহ (Military &amp; Professional Courses)
            </div>
            <table className="w-full border-collapse border border-black">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-black p-1.5 w-12 text-center">ক্রঃ</th>
                  <th className="border border-black p-1.5 text-left">কোর্সের নাম</th>
                  <th className="border border-black p-1.5 text-left">ইন্সটিটিউট</th>
                  <th className="border border-black p-1.5 w-24 text-center">সাল</th>
                  <th className="border border-black p-1.5 w-28 text-center">ফলাফল</th>
                </tr>
              </thead>
              <tbody>
                {courseRecords.length > 0 ? (
                  courseRecords.map((cr, idx) => (
                    <tr key={cr.id}>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {toBengaliDigits(idx + 1)}
                      </td>
                      <td className="border border-black p-1.5">{cr.courseName || '-'}</td>
                      <td className="border border-black p-1.5">{cr.institute || '-'}</td>
                      <td className="border border-black p-1.5 text-center font-mono">{cr.year || '-'}</td>
                      <td className="border border-black p-1.5 text-center font-mono">{cr.result || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="border border-black p-2 text-center text-slate-600">
                      {person.militaryCourses || 'সামরিক কোর্সের তথ্য সংযুক্ত নেই'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Signature Footer */}
          <div className="flex justify-between items-end pt-6">
            <div className="text-center min-w-[180px]">
              {person.signatureUrl ? (
                <img
                  src={person.signatureUrl}
                  alt="Signature"
                  className="h-9 max-w-[140px] object-contain mx-auto mb-1"
                />
              ) : (
                <div className="h-9" />
              )}
              <div className="border-t border-black pt-1 font-bold">
                সদস্যের স্বাক্ষর ({person.pNo})
              </div>
            </div>
            <div className="text-center min-w-[210px]">
              <div className="h-9" />
              <div className="border-t border-black pt-1 font-bold">
                বিভাগীয় / অনুমোদনকারী কর্মকর্তার প্রতিস্বাক্ষর
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
