import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Application } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';
import { toBengaliDigits } from '../utils/genformGenerator';
import { Printer, Download, X, Package, CheckCircle2, Lock } from 'lucide-react';

interface ClothingApplicationPrintModalProps {
  application: Application;
  onClose: () => void;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const ClothingApplicationPrintModal: React.FC<ClothingApplicationPrintModalProps> = ({
  application,
  onClose,
}) => {
  useEffect(() => {
    document.body.classList.add('biodata-sheet-modal-open');
    return () => {
      document.body.classList.remove('biodata-sheet-modal-open');
    };
  }, []);

  const items = application.details.clothingItems || [];
  const supplyStep = (application.approvalChain || []).find(
    (s) =>
      s.status === 'approved' &&
      (s.actorRole === 'supply_officer' || s.stage === 'Supply Officer Approval')
  );
  const adoStep = (application.approvalChain || []).find(
    (s) => s.status === 'forwarded' && s.actorRole === 'additional_divisional_officer'
  );
  const doStep = (application.approvalChain || []).find(
    (s) => s.status === 'forwarded' && s.actorRole === 'divisional_officer_sailors'
  );
  const todayStr = formatDateDMY(new Date());

  const buildStandaloneHtml = () => {
    const itemRows =
      items.length > 0
        ? items
            .map(
              (item, idx) => `
          <tr>
            <td style="text-align:center;">${escapeHtml(toBengaliDigits(idx + 1))}</td>
            <td style="font-weight:bold;">${escapeHtml(item.itemNameBn)}</td>
            <td style="text-align:center;">${escapeHtml(item.currentSize || '-')}</td>
            <td style="text-align:center;font-weight:bold;">${escapeHtml(item.requestedSize || '-')}</td>
            <td style="text-align:center;">${escapeHtml(toBengaliDigits(item.quantity))} টি</td>
            <td>${escapeHtml(item.reasonBn || '-')}</td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="6" style="text-align:center;color:#555;">কোনো আইটেম তালিকাভুক্ত নেই</td></tr>`;

    const approvalStatusHtml =
      application.status === 'approved'
        ? `<div style="border:1.5px solid #065f46;background:#ecfdf5;padding:8px 10px;margin:10px 0;">
            <div style="font-weight:bold;color:#065f46;font-size:12px;">
              ✓ সরবরাহ কর্মকর্তা কর্তৃক আবেদনটি অনুমোদিত হয়েছে (ক্লোথিং অফিসে প্রেরিত)
            </div>
            ${
              supplyStep
                ? `<div style="font-size:10.5px;margin-top:3px;color:#064e3b;">
                    অনুমোদনকারী: ${escapeHtml(supplyStep.officerRankBn)} ${escapeHtml(supplyStep.officerNameBn)} · তারিখ: ${escapeHtml(
                    supplyStep.timestamp ? formatDateDMY(supplyStep.timestamp) : '-'
                  )}<br/>
                    মন্তব্য: ${escapeHtml(supplyStep.comments || 'অনুমোদিত হলো।')}
                  </div>`
                : ''
            }
          </div>`
        : `<div style="border:1px solid #b45309;background:#fffbeb;padding:8px 10px;margin:10px 0;font-weight:bold;color:#92400e;">
            অবস্থা: প্রক্রিয়াধীন (${escapeHtml(application.status)})
          </div>`;

    const issuanceStatusHtml = application.clothingIssued
      ? `<div style="border:1.5px solid #0f766e;background:#f0fdfa;padding:8px 10px;margin:10px 0;">
          <div style="font-weight:bold;color:#115e59;font-size:12px;">
            ✓ ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন (ISSUED — পুনরায় ইস্যু নিষিদ্ধ)
          </div>
          <div style="font-size:10.5px;margin-top:3px;color:#134e4a;">
            ইস্যুকারী: ${escapeHtml(application.clothingIssuedByRank || '')} ${escapeHtml(
          application.clothingIssuedByName || 'ক্লোথিং অফিস'
        )} (${escapeHtml(application.clothingIssuedByPNo || '')}) · তারিখ: ${escapeHtml(
          application.clothingIssuedAt ? formatDateDMY(application.clothingIssuedAt) : todayStr
        )}<br/>
            ${
              application.clothingIssueRemarks
                ? `মন্তব্য: ${escapeHtml(application.clothingIssueRemarks)}`
                : ''
            }
          </div>
        </div>`
      : `<div style="border:1px dashed #334155;background:#f8fafc;padding:8px 10px;margin:10px 0;font-size:10.5px;">
          <strong>ক্লোথিং অফিস নোট:</strong> সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত এই আবেদনটি ক্লোথিং অফিস হতে মালামাল ইস্যু করার জন্য প্রস্তুত রয়েছে।
        </div>`;

    const applicantSig = application.applicant.signatureUrl
      ? `<img src="${application.applicant.signatureUrl}" alt="Signature" style="height:34px;max-width:130px;object-fit:contain;display:block;margin:0 auto 2px;" />`
      : `<div style="height:34px;"></div>`;

    return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>Clothing Approval - ${escapeHtml(application.trackingNumber)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm; }
    * { box-sizing: border-box; }
    body, table, th, td, p, div, span {
      font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif;
    }
    body {
      color: #000;
      background: #fff;
      margin: 0;
      padding: 0;
      font-size: 11.5px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #000;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .header h1 { font-size: 16px; margin: 0; font-weight: bold; }
    .header h2 { font-size: 12.5px; margin: 3px 0 0; font-weight: bold; text-decoration: underline; }
    .header p { font-size: 10.5px; margin: 3px 0 0; }
    .section-title {
      font-size: 11.5px;
      font-weight: bold;
      background: #f1f5f9;
      border: 1px solid #000;
      padding: 4px 8px;
      margin: 10px 0 0;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    th, td { border: 1px solid #000; padding: 5px 7px; vertical-align: middle; font-size: 11px; }
    th { background: #f8fafc; font-weight: bold; text-align: left; }
    .label { width: 23%; font-weight: bold; background: #f8fafc; }
    .val { width: 27%; }
  </style>
</head>
<body>
  <div class="header">
    <h1>বাংলাদেশ নৌবাহিনী — সরকারি ক্লোথিং আইটেম পরিবর্তন ও ইস্যু অনুমোদনপত্র</h1>
    <h2>BANGLADESH NAVY · APPROVED GOVT. CLOTHING EXCHANGE &amp; ISSUE FORM</h2>
    <p>ইউনিট: ${escapeHtml(application.applicant.currentUnitBn)} · ট্র্যাকিং নং: ${escapeHtml(
      application.trackingNumber
    )} · প্রিন্ট তারিখ: ${escapeHtml(todayStr)}</p>
  </div>

  ${approvalStatusHtml}

  <div class="section-title">১। আবেদনকারীর পরিচিতি (Applicant Particulars)</div>
  <table>
    <tbody>
      <tr>
        <td class="label">অফিসিয়াল / পি.নং</td>
        <td class="val" style="font-weight:bold;">${
          application.applicant.type === 'officer' ? 'P.' : 'O.'
        }${escapeHtml(application.applicant.pNo)}</td>
        <td class="label">আবেদনের তারিখ</td>
        <td class="val">${escapeHtml(formatDateDMY(application.submissionDate))}</td>
      </tr>
      <tr>
        <td class="label">নাম</td>
        <td class="val" style="font-weight:bold;">${escapeHtml(application.applicant.nameBn)}</td>
        <td class="label">পদবি ও শাখা</td>
        <td class="val">${escapeHtml(application.applicant.rankBn)} · ${escapeHtml(
      application.applicant.branchBn
    )}</td>
      </tr>
      <tr>
        <td class="label">বর্তমান ইউনিট / ঘাঁটি</td>
        <td class="val">${escapeHtml(application.applicant.currentUnitBn)}</td>
        <td class="label">যোগাযোগ নম্বর</td>
        <td class="val">${escapeHtml(application.applicant.phone || '-')}</td>
      </tr>
    </tbody>
  </table>

  <div class="section-title">২। পরিবর্তনযোগ্য সরকারি ক্লোথিং আইটেম তালিকা (Clothing Items List)</div>
  <table>
    <thead>
      <tr>
        <th style="width:42px;text-align:center;">ক্রঃ</th>
        <th>আইটেমের নাম</th>
        <th style="width:95px;text-align:center;">বর্তমান সাইজ</th>
        <th style="width:95px;text-align:center;">প্রার্থিত সাইজ</th>
        <th style="width:70px;text-align:center;">পরিমাণ</th>
        <th>পরিবর্তনের কারণ</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  ${
    application.details.justificationBn
      ? `<div style="border:1px solid #000;padding:6px 8px;margin-top:6px;font-size:11px;">
          <strong>আবেদনের যৌক্তিকতা:</strong> ${escapeHtml(application.details.justificationBn)}
        </div>`
      : ''
  }

  <div class="section-title">৩। বিভাগীয় সুপারিশ ও সরবরাহ কর্মকর্তা অনুমোদন বিবরণী</div>
  <table>
    <thead>
      <tr>
        <th style="width:28%;">পর্যায়</th>
        <th style="width:26%;">কর্মকর্তা / পদবি</th>
        <th style="width:14%;text-align:center;">তারিখ</th>
        <th>মন্তব্য / আদেশ</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>সহকারী বিভাগীয় কর্মকর্তা (Addl DO)</td>
        <td>${adoStep ? `${escapeHtml(adoStep.officerRankBn)} ${escapeHtml(adoStep.officerNameBn)}` : '-'}</td>
        <td style="text-align:center;">${adoStep?.timestamp ? escapeHtml(formatDateDMY(adoStep.timestamp)) : '-'}</td>
        <td>${escapeHtml(adoStep?.comments || '-')}</td>
      </tr>
      <tr>
        <td>বিভাগীয় কর্মকর্তা - নাবিক (DO Sailors)</td>
        <td>${doStep ? `${escapeHtml(doStep.officerRankBn)} ${escapeHtml(doStep.officerNameBn)}` : '-'}</td>
        <td style="text-align:center;">${doStep?.timestamp ? escapeHtml(formatDateDMY(doStep.timestamp)) : '-'}</td>
        <td>${escapeHtml(doStep?.comments || '-')}</td>
      </tr>
      <tr>
        <td style="font-weight:bold;">সরবরাহ কর্মকর্তা (চূড়ান্ত অনুমোদন)</td>
        <td style="font-weight:bold;">${
          supplyStep ? `${escapeHtml(supplyStep.officerRankBn)} ${escapeHtml(supplyStep.officerNameBn)}` : '-'
        }</td>
        <td style="text-align:center;">${
          supplyStep?.timestamp ? escapeHtml(formatDateDMY(supplyStep.timestamp)) : '-'
        }</td>
        <td style="font-weight:bold;">${escapeHtml(supplyStep?.comments || 'অনুমোদিত')}</td>
      </tr>
    </tbody>
  </table>

  ${issuanceStatusHtml}

  <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:28px;padding-top:8px;">
    <div style="text-align:center;min-width:170px;">
      ${applicantSig}
      <div style="border-top:1px solid #000;padding-top:3px;font-weight:bold;">আবেদনকারীর স্বাক্ষর (${escapeHtml(
        application.applicant.pNo
      )})</div>
    </div>
    <div style="text-align:center;min-width:180px;">
      <div style="height:34px;"></div>
      <div style="border-top:1px solid #000;padding-top:3px;font-weight:bold;">সরবরাহ কর্মকর্তা (Supply Officer)</div>
    </div>
    <div style="text-align:center;min-width:180px;">
      <div style="height:34px;"></div>
      <div style="border-top:1px solid #000;padding-top:3px;font-weight:bold;">ক্লোথিং অফিস (Clothing Office)</div>
    </div>
  </div>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    const html = buildStandaloneHtml();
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
            try {
              document.body.removeChild(iframe);
            } catch {
              // ignore cleanup errors
            }
          }, 1500);
        }, 350);
      }
    } catch {
      window.print();
    }
  };

  const content = (
    <div className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Controls */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm">
                ক্লোথিং আবেদন অনুমোদনপত্র ও ইস্যু ভাউচার (PDF প্রিন্ট)
              </h3>
              <p className="text-[11px] text-slate-300 font-mono">
                {application.trackingNumber} · {application.applicant.rankBn}{' '}
                {application.applicant.nameBn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <Printer className="w-3.5 h-3.5" />
              PDF ডাউনলোড / প্রিন্ট করুন
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Visual A4 Preview */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-slate-100">
          <div className="max-w-3xl mx-auto bg-white border border-slate-300 shadow-sm p-6 sm:p-8 space-y-4 text-xs text-slate-900">
            <div className="text-center border-b-2 border-black pb-3">
              <h1 className="text-base font-extrabold">
                বাংলাদেশ নৌবাহিনী — সরকারি ক্লোথিং আইটেম পরিবর্তন ও ইস্যু অনুমোদনপত্র
              </h1>
              <h2 className="text-xs font-bold underline mt-0.5">
                BANGLADESH NAVY · APPROVED GOVT. CLOTHING EXCHANGE &amp; ISSUE FORM
              </h2>
              <p className="text-[11px] text-slate-700 mt-1">
                ইউনিট: {application.applicant.currentUnitBn} · ট্র্যাকিং নং:{' '}
                <span className="font-mono font-bold">{application.trackingNumber}</span> · তারিখ:{' '}
                {todayStr}
              </p>
            </div>

            {application.status === 'approved' && (
              <div className="p-3 rounded border-2 border-emerald-700 bg-emerald-50 text-emerald-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  সরবরাহ কর্মকর্তা কর্তৃক আবেদনটি অনুমোদিত হয়েছে (ক্লোথিং অফিসে প্রেরিত)
                </div>
                {supplyStep && (
                  <div className="text-[11px] text-emerald-900">
                    অনুমোদনকারী: {supplyStep.officerRankBn} {supplyStep.officerNameBn} · তারিখ:{' '}
                    {supplyStep.timestamp ? formatDateDMY(supplyStep.timestamp) : '-'}
                    {supplyStep.comments ? ` · মন্তব্য: "${supplyStep.comments}"` : ''}
                  </div>
                )}
              </div>
            )}

            {application.clothingIssued && (
              <div className="p-3 rounded border-2 border-teal-700 bg-teal-50 text-teal-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-xs">
                  <Lock className="w-4 h-4 text-teal-700 shrink-0" />
                  মালামাল ইস্যু হয়েছে (ISSUED — এই আবেদনের প্রেক্ষিতে পুনরায় ইস্যু করা যাবে না)
                </div>
                <div className="text-[11px] text-teal-900">
                  ইস্যুকারী: {application.clothingIssuedByRank} {application.clothingIssuedByName}{' '}
                  ({application.clothingIssuedByPNo}) · তারিখ:{' '}
                  {application.clothingIssuedAt
                    ? formatDateDMY(application.clothingIssuedAt)
                    : todayStr}
                  {application.clothingIssueRemarks
                    ? ` · মন্তব্য: ${application.clothingIssueRemarks}`
                    : ''}
                </div>
              </div>
            )}

            <div>
              <div className="font-bold bg-slate-100 border border-b-0 border-black px-2.5 py-1">
                ১। আবেদনকারীর পরিচিতি
              </div>
              <table className="w-full border-collapse border border-black text-[11px]">
                <tbody>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/4">
                      অফিসিয়াল / পি.নং
                    </td>
                    <td className="border border-black p-1.5 font-mono font-bold w-1/4">
                      {application.applicant.type === 'officer' ? 'P.' : 'O.'}
                      {application.applicant.pNo}
                    </td>
                    <td className="border border-black p-1.5 font-bold bg-slate-50 w-1/4">
                      আবেদনের তারিখ
                    </td>
                    <td className="border border-black p-1.5 font-mono w-1/4">
                      {formatDateDMY(application.submissionDate)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">নাম</td>
                    <td className="border border-black p-1.5 font-bold">
                      {application.applicant.nameBn}
                    </td>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">পদবি ও শাখা</td>
                    <td className="border border-black p-1.5">
                      {application.applicant.rankBn} · {application.applicant.branchBn}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">
                      বর্তমান ইউনিট
                    </td>
                    <td className="border border-black p-1.5">
                      {application.applicant.currentUnitBn}
                    </td>
                    <td className="border border-black p-1.5 font-bold bg-slate-50">যোগাযোগ</td>
                    <td className="border border-black p-1.5 font-mono">
                      {application.applicant.phone || '-'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <div className="font-bold bg-slate-100 border border-b-0 border-black px-2.5 py-1">
                ২। পরিবর্তনযোগ্য সরকারি ক্লোথিং আইটেম তালিকা
              </div>
              <table className="w-full border-collapse border border-black text-[11px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-black p-1.5 text-center w-10">ক্রঃ</th>
                    <th className="border border-black p-1.5 text-left">আইটেমের নাম</th>
                    <th className="border border-black p-1.5 text-center w-24">বর্তমান সাইজ</th>
                    <th className="border border-black p-1.5 text-center w-24">প্রার্থিত সাইজ</th>
                    <th className="border border-black p-1.5 text-center w-16">পরিমাণ</th>
                    <th className="border border-black p-1.5 text-left">কারণ</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {toBengaliDigits(idx + 1)}
                      </td>
                      <td className="border border-black p-1.5 font-semibold">
                        {item.itemNameBn}
                      </td>
                      <td className="border border-black p-1.5 text-center">
                        {item.currentSize || '-'}
                      </td>
                      <td className="border border-black p-1.5 text-center font-bold text-blue-900">
                        {item.requestedSize}
                      </td>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {toBengaliDigits(item.quantity)} টি
                      </td>
                      <td className="border border-black p-1.5">{item.reasonBn || '-'}</td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={6} className="border border-black p-2 text-center text-slate-500">
                        কোনো আইটেম তালিকাভুক্ত নেই
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {application.details.justificationBn && (
              <div className="border border-black p-2.5 text-[11px]">
                <strong>আবেদনের যৌক্তিকতা:</strong> {application.details.justificationBn}
              </div>
            )}

            <div className="flex justify-between items-end pt-8 text-[11px]">
              <div className="text-center min-w-[150px]">
                {application.applicant.signatureUrl ? (
                  <img
                    src={application.applicant.signatureUrl}
                    alt="Applicant Signature"
                    className="h-8 max-w-[120px] object-contain mx-auto mb-1"
                  />
                ) : (
                  <div className="h-8" />
                )}
                <div className="border-t border-black pt-1 font-bold">
                  আবেদনকারীর স্বাক্ষর ({application.applicant.pNo})
                </div>
              </div>
              <div className="text-center min-w-[160px]">
                <div className="h-8" />
                <div className="border-t border-black pt-1 font-bold">
                  সরবরাহ কর্মকর্তা (Supply Officer)
                </div>
              </div>
              <div className="text-center min-w-[160px]">
                <div className="h-8" />
                <div className="border-t border-black pt-1 font-bold">
                  ক্লোথিং অফিস (Clothing Office)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
