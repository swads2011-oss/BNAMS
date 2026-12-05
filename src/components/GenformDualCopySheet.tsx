import React from 'react';
import { GenformGroupMember, OfficialGenformDocument } from '../types/navy';
import { GenformSingleCopy } from './GenformSingleCopy';
import { getGenformMembers, toBengaliDigits } from '../utils/genformGenerator';
import { formatDateDMY } from '../utils/dateHelper';

interface GenformDualCopySheetProps {
  genform: OfficialGenformDocument;
  isLastPage?: boolean;
}

const ROWS_PER_ATTACHMENT_PAGE = 26;

/**
 * GenformDualCopySheet:
 * Renders 2 identical copies of the official Genform (বাঃ নৌঃ -২৩৮ / এফ(পিএ)-২৩)
 * on 1 portrait sheet (8.5in x 13.5in with 0.5in margins).
 * When >5 applicants are included on the same Genform, appends separate continuation page(s)
 * listing all applicants in tabular format: "ক্রমিক / সঃ সংখ্যা / নাম ও পদবি".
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
    for (let i = 0; i < members.length; i += ROWS_PER_ATTACHMENT_PAGE) {
      memberChunks.push(members.slice(i, i + ROWS_PER_ATTACHMENT_PAGE));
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
          const startSerialIndex = chunkIdx * ROWS_PER_ATTACHMENT_PAGE;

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
                padding: '0.12in 0.1in',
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
                    (সাধারণ তথ্য — অপর পৃষ্ঠা / সংযুক্ত তালিকা)
                  </div>
                  <div className="text-[13px] font-bold">
                    বাঃ নৌঃ -২৩৮ · এফ(পিএ)-২৩
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold pt-1">
                    <span>
                      সাধারণ তথ্যের ক্রমিক নং:{' '}
                      <strong className="tabular-nums">{genform.genformSlNo}</strong>
                    </span>
                    <span>
                      জাহাজ / ঘাঁটি: <strong>{genform.shipOrBaseBn}</strong>
                    </span>
                    <span>
                      তারিখ: <strong className="tabular-nums">{signDateFormatted}</strong>
                    </span>
                  </div>
                  <div className="text-[10.5px] font-medium pt-0.5">
                    সর্বমোট অন্তর্ভুক্ত সদস্য: {toBengaliDigits(members.length)} জন
                    {memberChunks.length > 1
                      ? ` (পৃষ্ঠা ${toBengaliDigits(chunkIdx + 1)} / ${toBengaliDigits(memberChunks.length)})`
                      : ''}
                  </div>
                </div>

                <table className="w-full border-collapse border border-black text-[11px]">
                  <thead>
                    <tr className="border-b border-black bg-white font-bold">
                      <th className="border border-black px-2 py-1.5 text-center w-20">
                        ক্রমিক
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center w-36">
                        সঃ সংখ্যা
                      </th>
                      <th className="border border-black px-3 py-1.5 text-left">
                        নাম ও পদবি
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((m, rIdx) => {
                      const rowNum = startSerialIndex + rIdx + 1;
                      const memberName = (m.nameBn || m.nameEn || '').trim();
                      const memberRank = (m.rankBn || m.rankEn || '').trim();
                      const nameAndRank = memberRank
                        ? `${memberName}, ${memberRank}`
                        : memberName;
                      return (
                        <tr key={`${m.pNo}_${rowNum}`}>
                          <td className="border border-black px-2 py-1.5 text-center font-semibold">
                            {toBengaliDigits(rowNum)}
                          </td>
                          <td className="border border-black px-2 py-1.5 text-center font-bold">
                            {toBengaliDigits(m.pNo)}
                          </td>
                          <td className="border border-black px-3 py-1.5 font-medium">
                            {nameAndRank}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Footer Signatory matching main Genform */}
              <div className="pt-4 flex items-end justify-between text-[10.5px]">
                <div className="text-[9.5px]">
                  * সাধারণ তথ্য নং {genform.genformSlNo} এর সংযুক্ত সদস্য তালিকা (অপর পৃষ্ঠা)।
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
                    {genform.shipOrBaseBn} · তারিখ {signDateFormatted}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
};
