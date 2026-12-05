import React from 'react';
import { GenformGroupMember, OfficialGenformDocument } from '../types/navy';
import { GenformSingleCopy } from './GenformSingleCopy';
import {
  getGenformMembers,
  toBengaliDigits,
  toEnglishDigits,
} from '../utils/genformGenerator';
import { formatDateDMY } from '../utils/dateHelper';

interface GenformDualCopySheetProps {
  genform: OfficialGenformDocument;
  isLastPage?: boolean;
}

export const GENFORM_ATTACHMENT_ROWS_PER_PAGE = 25;

/**
 * GenformDualCopySheet:
 * Renders 2 identical copies of the official Genform (বাঃ নৌঃ -২৩৮ / এফ(পিএ)-২৩)
 * on 1 portrait sheet (8.5in x 13.5in with 0.5in margins).
 * - 1 member: Direct header details on both copies.
 * - 2-5 members: Stacked list in center cell of both copies.
 * - >5 members: Displays "অপর পৃষ্ঠা দ্রষ্টব্য" on main sheet and appends continuation
 *   attachment sheet(s) in tabular format ("ক্রমিক / সঃ সংখ্যা বা P.No / নাম ও পদবি").
 */
export const GenformDualCopySheet: React.FC<GenformDualCopySheetProps> = ({
  genform,
  isLastPage = false,
}) => {
  const members = getGenformMembers(genform);
  const hasAttachment = members.length > 5;
  const isOfficer =
    genform.prefixType === 'O/' || genform.genformSlNo.startsWith('O/');
  const signDateFormatted = formatDateDMY(genform.signDate, !isOfficer);

  const memberChunks: GenformGroupMember[][] = [];
  if (hasAttachment) {
    for (let i = 0; i < members.length; i += GENFORM_ATTACHMENT_ROWS_PER_PAGE) {
      memberChunks.push(members.slice(i, i + GENFORM_ATTACHMENT_ROWS_PER_PAGE));
    }
  }

  const mainSheetIsLast = !hasAttachment && isLastPage;

  return (
    <div className="space-y-6 print:space-y-0">
      <div
        className={`genform-page-sheet bg-white text-black font-serif box-border mx-auto ${
          mainSheetIsLast
            ? 'genform-last-sheet print:break-after-avoid'
            : 'print:break-after-page'
        }`}
        style={{
          width: '7.5in',
          minHeight: '12.5in',
          maxHeight: '12.5in',
          padding: '0',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          pageBreakAfter: mainSheetIsLast ? 'auto' : 'always',
          breakAfter: mainSheetIsLast ? 'auto' : 'page',
        }}
      >
        {/* Top Copy (Copy 1) */}
        <div
          style={{ height: '5.8in', maxHeight: '5.8in', overflow: 'hidden' }}
          className="flex flex-col justify-start"
        >
          <GenformSingleCopy genform={genform} copyNumber={1} />
        </div>

        {/* Plain Divider / Cutting line between Copy 1 and Copy 2 */}
        <div
          className="w-full flex items-center gap-2 text-black/70 font-serif text-[8.5px] select-none my-0.5 shrink-0"
          style={{ height: '0.4in' }}
        >
          <div className="flex-1 border-b border-dashed border-black/50"></div>
          <span className="shrink-0 px-1">কাটার স্থান</span>
          <div className="flex-1 border-b border-dashed border-black/50"></div>
        </div>

        {/* Bottom Copy (Copy 2 - Identical) */}
        <div
          style={{ height: '5.8in', maxHeight: '5.8in', overflow: 'hidden' }}
          className="flex flex-col justify-start"
        >
          <GenformSingleCopy genform={genform} copyNumber={2} />
        </div>
      </div>

      {/* Continuation Sheet(s) for >5 Applicants Sharing Same Genform No */}
      {hasAttachment &&
        memberChunks.map((chunk, chunkIdx) => {
          const isFinalAttachmentPage =
            isLastPage && chunkIdx === memberChunks.length - 1;
          const startSerialIndex = chunkIdx * GENFORM_ATTACHMENT_ROWS_PER_PAGE;

          return (
            <div
              key={`attach_${genform.id}_${chunkIdx}`}
              className={`genform-page-sheet bg-white text-black font-serif box-border mx-auto ${
                isFinalAttachmentPage
                  ? 'genform-last-sheet print:break-after-avoid'
                  : 'print:break-after-page'
              }`}
              style={{
                width: '7.5in',
                minHeight: '12.5in',
                maxHeight: '12.5in',
                padding: '0.14in 0.12in',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                pageBreakAfter: isFinalAttachmentPage ? 'auto' : 'always',
                breakAfter: isFinalAttachmentPage ? 'auto' : 'page',
              }}
            >
              <div>
                <div className="text-center border-b-2 border-black pb-2 mb-3 space-y-0.5">
                  <div className="text-[11px] font-bold">
                    {isOfficer
                      ? '(GENERAL FORM — CONTINUATION / ATTACHED NOMINAL ROLL)'
                      : '(সাধারণ তথ্য — অপর পৃষ্ঠা / সংযুক্ত তালিকা)'}
                  </div>
                  <div className="text-[13px] font-bold">
                    বাঃ নৌঃ -২৩৮ · এফ(পিএ)-২৩
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold pt-1">
                    <span>
                      {isOfficer ? 'Genform Sl No: ' : 'সাধারণ তথ্যের ক্রমিক নং: '}
                      <strong className="tabular-nums">{genform.genformSlNo}</strong>
                    </span>
                    <span>
                      {isOfficer ? 'Ship / Base: ' : 'জাহাজ / ঘাঁটি: '}
                      <strong>{genform.shipOrBaseBn}</strong>
                    </span>
                    <span>
                      {isOfficer ? 'Date: ' : 'তারিখ: '}
                      <strong className="tabular-nums">{signDateFormatted}</strong>
                    </span>
                  </div>
                  <div className="text-[10.5px] font-medium pt-0.5">
                    {isOfficer
                      ? `Total Attached Officers: ${members.length}${
                          memberChunks.length > 1
                            ? ` (Page ${chunkIdx + 1} / ${memberChunks.length})`
                            : ''
                        }`
                      : `সর্বমোট অন্তর্ভুক্ত সদস্য: ${toBengaliDigits(members.length)} জন${
                          memberChunks.length > 1
                            ? ` (পৃষ্ঠা ${toBengaliDigits(chunkIdx + 1)} / ${toBengaliDigits(
                                memberChunks.length
                              )})`
                            : ''
                        }`}
                  </div>
                </div>

                <table className="w-full border-collapse border border-black text-[10.5px]">
                  <thead>
                    <tr className="border-b border-black bg-white font-bold">
                      <th className="border border-black px-2 py-1.5 text-center w-20">
                        {isOfficer ? 'Sl No' : 'ক্রমিক'}
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center w-36">
                        {isOfficer ? 'P.No' : 'সঃ সংখ্যা'}
                      </th>
                      <th className="border border-black px-3 py-1.5 text-left">
                        {isOfficer ? 'Name & Rank' : 'নাম ও পদবি'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((m, rIdx) => {
                      const rowNum = startSerialIndex + rIdx + 1;
                      const memberName = isOfficer
                        ? (m.nameEn || m.nameBn || '').trim().toUpperCase()
                        : (m.nameBn || m.nameEn || '').trim();
                      const memberRank = isOfficer
                        ? (m.rankEn || m.rankBn || '').trim()
                        : (m.rankBn || m.rankEn || '').trim();
                      const nameAndRank = memberRank
                        ? `${memberName}, ${memberRank}`
                        : memberName;
                      return (
                        <tr key={`${m.pNo}_${rowNum}`}>
                          <td className="border border-black px-2 py-1 text-center font-semibold">
                            {isOfficer ? rowNum : toBengaliDigits(rowNum)}
                          </td>
                          <td className="border border-black px-2 py-1 text-center font-bold tabular-nums">
                            {isOfficer ? toEnglishDigits(m.pNo) : toBengaliDigits(m.pNo)}
                          </td>
                          <td className="border border-black px-3 py-1 font-medium">
                            {nameAndRank}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Footer Signatory matching main Genform */}
              <div className="pt-3 flex items-end justify-between text-[10.5px]">
                <div className="text-[9.5px] max-w-[60%]">
                  {isOfficer
                    ? `* Continuation nominal roll attached to Genform Sl No. ${genform.genformSlNo} (Copies 1 & 2).`
                    : `* সাধারণ তথ্য নং ${genform.genformSlNo} এর সংযুক্ত সদস্য তালিকা (অপর পৃষ্ঠা — কপি ১ ও ২ এর সহিত সংযুক্ত)।`}
                </div>
                <div className="text-center min-w-[180px]">
                  <div className="h-8 flex items-center justify-center mb-0.5">
                    {genform.signatureImageUrl ? (
                      <img
                        src={genform.signatureImageUrl}
                        alt="Signature"
                        className="max-h-8 max-w-[110px] object-contain filter contrast-125"
                      />
                    ) : null}
                  </div>
                  <div className="font-bold uppercase tracking-wider leading-tight">
                    {genform.signatoryName}
                  </div>
                  <div className="font-semibold text-[10px] leading-tight">
                    {genform.signatoryRank}
                  </div>
                  <div className="text-[9.5px] leading-tight">
                    {genform.signatoryRole || 'for কমান্ডিং অফিসার'}
                  </div>
                  <div className="text-[9.5px] font-semibold leading-tight">
                    {genform.shipOrBaseBn} · {isOfficer ? 'Date' : 'তারিখ'} {signDateFormatted}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
};
