import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { OfficialGenformDocument } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';
import {
  formatGroupMemberLine,
  getGenformMembers,
  toBengaliDigits,
} from '../utils/genformGenerator';
import { buildGenformVerificationUrl } from '../utils/genformVerification';

interface GenformSingleCopyProps {
  genform: OfficialGenformDocument;
  copyNumber?: 1 | 2;
}

/**
 * GenformSingleCopy:
 * Matches the official Bangladesh Navy Genform (বাঃ নৌঃ -২৩৮ / এফ(পিএ)-২৩)
 * exact specimen from Genform_d944d7db.pdf.
 * - 1 member: P.No / Name / Rank directly in header cells
 * - 2 to 5 members on same Genform No: stacks all lines cleanly inside center box
 * - More than 5 members (>5): displays "অপর পৃষ্ঠা দ্রষ্টব্য" and continues on attachment sheet(s).
 */
export const GenformSingleCopy: React.FC<GenformSingleCopyProps> = ({
  genform,
}) => {
  const isOfficer =
    genform.prefixType === 'O/' || genform.genformSlNo.startsWith('O/');

  const members = getGenformMembers(genform);
  const isGroup = members.length > 1;
  const isMoreThanFive = members.length > 5;
  const leadMember = members[0];

  const rawNameEn =
    genform.nameEn && genform.nameEn !== 'অপর পৃষ্ঠা দ্রষ্টব্য'
      ? genform.nameEn
      : leadMember?.nameEn || leadMember?.nameBn || '';
  const rawNameBn =
    genform.nameBn && genform.nameBn !== 'অপর পৃষ্ঠা দ্রষ্টব্য'
      ? genform.nameBn
      : leadMember?.nameBn || leadMember?.nameEn || '';
  const rawRank =
    genform.rankWithDecorations && genform.rankWithDecorations !== 'অপর পৃষ্ঠা দ্রষ্টব্য'
      ? genform.rankWithDecorations
      : isOfficer
      ? leadMember?.rankEn || leadMember?.rankBn || ''
      : leadMember?.rankBn || leadMember?.rankEn || '';

  // Determine single display name
  const displayName = isOfficer
    ? rawNameEn.toUpperCase()
    : rawNameBn.toUpperCase();

  // Determine single display rank (never fall back to person's name)
  const displayRank = rawRank;

  // Format sign date as DD/MM/YYYY
  const signDateFormatted = formatDateDMY(genform.signDate, !isOfficer);

  // Synchronous QR SVG path encoding the Genform authenticity verification link
  const verificationUrl = useMemo(() => buildGenformVerificationUrl(genform), [genform]);

  const qrSvgData = useMemo(() => {
    const sl = (genform.genformSlNo || '').trim();
    if (!sl) return null;
    try {
      const qr = QRCode.create(verificationUrl, { errorCorrectionLevel: 'M' });
      const size = qr.modules.size;
      let path = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (qr.modules.get(r, c)) {
            path += `M${c},${r}h1v1h-1z`;
          }
        }
      }
      return { size, path };
    } catch {
      return null;
    }
  }, [genform.genformSlNo, verificationUrl]);

  return (
    <div className="genform-single-copy w-full bg-white text-black font-serif text-[10.5px] leading-tight flex flex-col justify-between box-border select-text h-full px-1 py-1">
      {/* 1. Header Section: Exact match to PDF */}
      <div className="w-full text-center font-bold text-[11px] tracking-wide mb-0.5">
        (সাধারণ তথ্য)
      </div>

      <div className="w-full flex items-center justify-between text-[11px] font-bold pb-1 font-serif">
        <span className="shrink-0 tracking-tight">বাঃ নৌঃ -২৩৮</span>
        <span className="flex-1 mx-2 border-b border-dashed border-black/80 h-0"></span>
        <span className="shrink-0 tracking-tight">এফ(পিএ)-২৩</span>
      </div>

      {/* 2. Main Boxed Table: Exact 1-to-1 Grid Structure */}
      <div className="border border-black flex-1 flex flex-col bg-white">
        {/* Top Metadata Row: 3 columns (Left: P.No/Official No, Center: Name, Right: Sl No & Rank) */}
        <div className="grid grid-cols-12 border-b border-black">
          {/* Left Column (col-span-3): ব্যক্তিগত নং / * P.No / সরকারি সংখ্যা */}
          <div className="col-span-3 border-r border-black flex flex-col justify-between text-[10px]">
            <div className="p-1 leading-tight">
              <div className="font-semibold text-[10px]">ব্যক্তিগত নং</div>
              <div className="font-bold text-[10.5px] tabular-nums tracking-tight mt-0.5 leading-tight break-words">
                {isMoreThanFive
                  ? '* অপর পৃষ্ঠা দ্রষ্টব্য'
                  : isGroup
                  ? isOfficer
                    ? `* Joint (${members.length})`
                    : `* যৌথ (${toBengaliDigits(members.length)} জন)`
                  : `* ${genform.pNo}`}
              </div>
            </div>
            <div className="border-t border-black px-1 py-0.5 text-[9.5px] font-semibold text-black">
              সরকারি সংখ্যা
            </div>
          </div>

          {/* Center Column (col-span-6): NAME (Single / 2-5 Stacked / >5 Continuation Note) */}
          <div
            className={`col-span-6 border-r border-black px-1.5 py-1 flex ${
              isGroup && !isMoreThanFive
                ? 'items-center justify-start text-left'
                : 'items-center justify-center text-center'
            }`}
          >
            {isMoreThanFive ? (
              <div className="text-center leading-tight">
                <div className="font-bold text-xs sm:text-[13px] text-black font-serif">
                  অপর পৃষ্ঠা দ্রষ্টব্য
                </div>
                <div className="text-[9px] font-semibold text-black/80 mt-0.5">
                  {isOfficer
                    ? `(Total ${members.length} Officers — See Attached List)`
                    : `(সর্বমোট ${toBengaliDigits(members.length)} জন — সংযুক্ত তালিকা দ্রষ্টব্য)`}
                </div>
              </div>
            ) : isGroup ? (
              <div
                className={`w-full font-bold text-black font-serif ${
                  members.length >= 4
                    ? 'space-y-[1.5px] text-[9px] leading-[1.14]'
                    : 'space-y-0.5 text-[9.5px] leading-[1.18]'
                }`}
              >
                {members.slice(0, 5).map((member, mIdx) => (
                  <div key={`${member.pNo}_${mIdx}`} className="break-words">
                    {formatGroupMemberLine(member, isOfficer)}
                  </div>
                ))}
              </div>
            ) : (
              <span className="font-bold text-xs sm:text-[13px] tracking-wider uppercase text-black font-serif leading-tight">
                {displayName}
              </span>
            )}
          </div>

          {/* Right Column (col-span-3): Serial No and Rank */}
          <div className="col-span-3 flex flex-col justify-between text-[10px]">
            {/* Upper half: সাধারণ তথ্যের ক্রমিক নং & Sl No */}
            <div className="p-1 border-b border-black flex flex-col justify-between min-h-[26px]">
              <span className="text-[9.5px] font-semibold leading-none">
                সাধারণ তথ্যের ক্রমিক নং
              </span>
              <span className="font-bold tabular-nums text-[11px] text-black tracking-tight mt-0.5">
                {genform.genformSlNo}
              </span>
            </div>
            {/* Lower half: পদবী & Rank */}
            <div className="p-1 min-h-[26px] flex flex-col justify-between">
              <span className="text-[9.5px] font-semibold leading-none">পদবী</span>
              <span className="font-bold text-[9.5px] text-black leading-tight break-words mt-0.5">
                {isMoreThanFive
                  ? '* অপর পৃষ্ঠা দ্রষ্টব্য'
                  : isGroup
                  ? isOfficer
                    ? `* Respective Ranks (${members.length})`
                    : `* সংশ্লিষ্ট পদবি (${toBengaliDigits(members.length)} জন)`
                  : `* ${displayRank}`}
              </span>
            </div>
          </div>
        </div>

        {/* Body Row: Left Column (Paragraphs + Ruled lines) & Right Column (Time + Signatory) */}
        <div className="grid grid-cols-12 flex-1">
          {/* Left Column (col-span-9): Numbered Paragraphs */}
          <div className="col-span-9 border-r border-black p-2 flex flex-col justify-start font-serif min-h-[110px]">
            {/* Numbered Paragraphs */}
            <div className="space-y-1 text-[10px] sm:text-[10.5px] leading-snug">
              {genform.paragraphs.map((para, idx) => (
                <div key={idx} className="flex items-start">
                  <span className="font-bold mr-1.5 shrink-0">{idx + 1}.</span>
                  <span className="text-black font-normal">{para}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (col-span-3): Time/Date + Signatory Details */}
          <div className="col-span-3 p-1.5 flex flex-col justify-between text-[10px] font-serif bg-white min-h-[145px]">
            {/* Effective Time / Date */}
            <div>
              <div className="font-semibold text-[9.5px] text-black">*সকাল/বিকাল</div>
              <div className="font-bold tabular-nums text-[10.5px] text-black mt-0.5 tracking-tight">
                {genform.effectiveDateTime}
              </div>
            </div>

            {/* Signature Area + Signatory Particulars */}
            <div className="flex flex-col items-center text-center mt-auto pt-2">
              {/* Uploaded Official Signature (blank clean space when none uploaded) */}
              <div className="h-8 flex items-center justify-center mb-0.5">
                {genform.signatureImageUrl ? (
                  <img
                    src={genform.signatureImageUrl}
                    alt="Signature"
                    className="max-h-8 max-w-[100px] object-contain filter contrast-125"
                  />
                ) : null}
              </div>

              <div className="font-bold text-[10px] uppercase tracking-wider text-black leading-tight">
                {genform.signatoryName}
              </div>
              <div className="text-[9.5px] font-semibold text-black leading-tight">
                {genform.signatoryRank}
              </div>
              <div className="text-[9px] text-black leading-tight">
                {genform.signatoryRole || 'for কমান্ডিং অফিসার'}
              </div>
              <div className="text-[9px] font-semibold text-black mt-0.5 leading-tight">
                {genform.shipOrBaseBn || 'বাঃ নৌঃ জাঃ HAJI MOHSIN'}
              </div>
              <div className="text-[9px] tabular-nums mt-0.5 text-black leading-tight">
                তারিখ {signDateFormatted}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Under-table Right-aligned "কপি" (Exact match to PDF) */}
      <div className="w-full text-right font-serif text-[10px] font-semibold pr-1 pt-0.5">
        কপি
      </div>

      {/* 4. Footer Section: Instructions & 2-Column Distribution List */}
      <div className="w-full text-[8.5px] leading-tight font-serif text-black space-y-0.5 pt-0.5">
        {/* Footnote notes */}
        <div className="space-y-0.2">
          <div>* অপ্রয়োজনীয় অংশ কাটিতে হইবে।</div>
          <div>
            অফিসারের জন্য "অ" উপসর্গ এবং নাবিকের জন্য "নৌ" উপসর্গ ব্যবহার করিতে হইবে।
          </div>
        </div>

        {/* 2-Column Distribution List + Compact Verification QR Code */}
        <div className="flex items-end justify-between gap-2 pt-0.5 text-[8px] leading-[1.15]">
          <div className="grid grid-cols-2 gap-x-2 flex-1">
            {/* Left Column: 1st copy and 2nd copy (ক & খ) */}
            <div className="space-y-0.2">
              <div>১ম কপি সামরিক হিসাব নিয়ন্ত্রকের নিকট পাঠাইতে হইবে।</div>
              <div>২য় কপি (ক) অফিসারের জন্য নৌ সদর দপ্তরে পাঠাইতে হইবে।</div>
              <div className="pl-4">
                (খ) নাবিকের জন্য নৌ বদলী কর্তৃপক্ষের নিকট পাঠাইতে হইবে।
              </div>
            </div>

            {/* Right Column: 3rd, 4th, 5th, 6th copies */}
            <div className="space-y-0.2">
              <div>৩য় কপি একক হিসাব রক্ষকের নিকট পাঠাইতে হইবে।</div>
              <div>৪র্থ কপি সংশ্লিষ্ট ব্যক্তিকে প্রদান করিতে হইবে।</div>
              <div>৫ম কপি খাদ্যদ্রব্য হিসাবের অনুকূলে যাইবে।</div>
              <div>৬ষ্ঠ কপি জাহাজের কপি হিসাবে রাখিতে হইবে।</div>
            </div>
          </div>

          {qrSvgData && (
            <div
              className="shrink-0 flex flex-col items-center border border-black/40 p-[3px] bg-white"
              title={`QR Verification Link: ${verificationUrl}`}
            >
              <svg
                width="42"
                height="42"
                viewBox={`0 0 ${qrSvgData.size} ${qrSvgData.size}`}
                shapeRendering="crispEdges"
                aria-label={`QR ${genform.genformSlNo}`}
              >
                <rect width={qrSvgData.size} height={qrSvgData.size} fill="#ffffff" />
                <path d={qrSvgData.path} fill="#000000" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
