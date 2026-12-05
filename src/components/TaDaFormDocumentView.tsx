import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Application, TaDaJourneyLeg } from '../types/navy';
import {
  formatTakaBn,
  formatDdHhmmMonthYearBn,
  formatPayRateSlashBn,
  toBengaliDigits,
  getGradeInfo,
  getCategory2To4SlabRates,
  getPersonalEffectAllowance,
  formatPersonalEffectFormulaBn,
  numberToBengaliWords,
} from '../utils/taDaPolicyHelper';
import { formatDateDMY } from '../utils/dateHelper';

interface TaDaFormDocumentViewProps {
  application: Application;
  onClose: () => void;
}

interface ItemizedCalcRow {
  formulaText: string;
  amount: number;
}

export const TaDaFormDocumentView: React.FC<TaDaFormDocumentViewProps> = ({
  application,
  onClose,
}) => {
  const taDa = application.details.taDa;
  const applicant = application.applicant;
  const isOfficer = applicant.type === 'officer';

  useEffect(() => {
    document.body.classList.add('tada-sheet-modal-open');
    return () => {
      document.body.classList.remove('tada-sheet-modal-open');
    };
  }, []);

  if (!taDa) return null;

  const isPermanent = taDa.dutyType === 'স্থায়ী';
  const gradeInfo = getGradeInfo(taDa.payGradeNum || applicant.payGradeNum);
  const grossTotal = taDa.grossTotalAmount || 0;
  const advanceAmount = taDa.advanceTakenAmount || 0;
  const netPayable = taDa.netPayableAmount ?? Math.max(0, grossTotal - advanceAmount);
  const netWordsBn = taDa.netPayableWordsBn || numberToBengaliWords(Math.round(netPayable));
  const fiscalYear = toBengaliDigits(taDa.fiscalYear || '২০২৬-২০২৭');
  const budgetCode = toBengaliDigits(taDa.budgetCode || '৩২৪৪১০১');
  const budgetCategoryLabel = taDa.budgetCategoryLabel?.trim() || (isOfficer ? 'অফিসার' : 'নাবিক');
  const todayFormatted = toBengaliDigits(formatDateDMY(application.submissionDate));

  const modeLabels: Record<string, string> = {
    air: 'বিমানযোগে',
    road: 'সড়কপথে',
    rail: 'রেলযোগে',
    launch: 'লঞ্চ/স্টিমারযোগে',
  };

  const spouseDisplayBn = taDa.spouseNameText || applicant.spouseName || '';
  const spouseDisplayEn = taDa.spouseNameEnText || applicant.spouseNameEn || '';
  const spouseCombined =
    spouseDisplayBn && spouseDisplayEn
      ? `${spouseDisplayBn} (${spouseDisplayEn})`
      : spouseDisplayBn || spouseDisplayEn || '';

  const effectiveLegs: TaDaJourneyLeg[] = taDa.journeys || [];

  const firstLeg = effectiveLegs[0];
  const membersCount = isPermanent
    ? Math.max(1, taDa.familyMembersCount || taDa.travelersCount || 1)
    : Math.max(1, taDa.travelersCount || 1);
  const membersBn = toBengaliDigits(membersCount);

  const buildItemizedRows = (): ItemizedCalcRow[] => {
    if (taDa.isManualMode && Array.isArray(taDa.manualLineItems) && taDa.manualLineItems.length > 0) {
      return taDa.manualLineItems.map((item) => ({
        formulaText: item.formulaText,
        amount: Number(item.amount) || 0,
      }));
    }

    const rows: ItemizedCalcRow[] = [];
    const { first200Rate, beyond200Rate } = getCategory2To4SlabRates(gradeInfo.gradeNum);

    if (isPermanent) {
      effectiveLegs.forEach((leg) => {
        const modeBn = leg.modeLabel?.trim() || modeLabels[leg.mode] || 'সড়কপথে';
        const distBn = toBengaliDigits(leg.distanceKm);
        const rateBn = formatTakaBn(leg.ratePerKm);

        let formula = '';
        if (gradeInfo.category >= 2 && leg.distanceSlab === 'split') {
          const f200 = Math.min(200, Math.max(0, Number(leg.first200Km) || 0));
          const rem = Math.max(0, Number(leg.remainingKm) || 0);
          formula = `স্থায়ী বদলিজনিত ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${modeBn} গমন (১ম ${toBengaliDigits(f200)}×${toBengaliDigits(first200Rate)}.০০ + পরবর্তী ${toBengaliDigits(rem)}×${toBengaliDigits(beyond200Rate)}.০০ ×${membersBn})`;
        } else {
          formula = `স্থায়ী বদলিজনিত ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${modeBn} গমন প্রতি কিঃ মিঃ টাকা ${rateBn} হারে প্রাপ্য (${distBn}×${rateBn} ×${membersBn})`;
        }
        const ded = Number(leg.formEDeduction) || 0;
        if (ded > 0) {
          formula += ` (বাদ ফর্ম-ই ${formatTakaBn(ded)})`;
        }
        rows.push({
          formulaText: formula,
          amount: Math.max(0, (leg.taAmount || 0) - ded),
        });
      });

      const peFixed = taDa.personalEffectFixedAmount || 0;
      const peDistAmt = taDa.personalEffectDistanceAmount || 0;
      if (peFixed > 0 || peDistAmt > 0) {
        const peFrom = taDa.personalEffectFromPlace || firstLeg?.fromPlace || 'ময়মনসিংহ';
        const peTo =
          taDa.personalEffectToPlace ||
          effectiveLegs[effectiveLegs.length - 1]?.toPlace ||
          'ঢাকা';
        const peKm = taDa.personalEffectDistanceKm ?? firstLeg?.distanceKm ?? 0;
        const peRate =
          taDa.personalEffectRatePerKm ??
          getPersonalEffectAllowance(gradeInfo.gradeNum, taDa.isWithFamily ?? true, peKm).perKmRate;
        rows.push({
          formulaText: formatPersonalEffectFormulaBn({
            fromPlace: peFrom,
            toPlace: peTo,
            distanceKm: peKm,
            perKmRate: peRate,
            fixedAmount: peFixed,
            isWithFamily: taDa.isWithFamily ?? true,
          }),
          amount: peFixed + peDistAmt,
        });
      }
      return rows;
    }

    const usedIndices = new Set<number>();

    effectiveLegs.forEach((leg, idx) => {
      if (usedIndices.has(idx)) return;

      const legMode = leg.modeLabel?.trim() || modeLabels[leg.mode] || 'সড়কপথে';
      const pairIdx = effectiveLegs.findIndex((other, j) => {
        if (j <= idx || usedIndices.has(j)) return false;
        const otherMode = other.modeLabel?.trim() || modeLabels[other.mode] || 'সড়কপথে';
        const isReverseRoute =
          leg.fromPlace.trim() !== '' &&
          leg.toPlace.trim() !== '' &&
          leg.fromPlace.trim() === other.toPlace.trim() &&
          leg.toPlace.trim() === other.fromPlace.trim();
        const isSameSpec =
          legMode === otherMode &&
          Number(leg.distanceKm) === Number(other.distanceKm) &&
          (leg.distanceSlab || 'first_200') === (other.distanceSlab || 'first_200') &&
          Number(leg.ratePerKm) === Number(other.ratePerKm);
        return isReverseRoute && isSameSpec;
      });

      const distBn = toBengaliDigits(leg.distanceKm);
      const rateBn = formatTakaBn(leg.ratePerKm);

      if (pairIdx !== -1) {
        usedIndices.add(idx);
        usedIndices.add(pairIdx);
        const partner = effectiveLegs[pairIdx];

        const legDedApplies = leg.stayDays <= 0 && (leg.formEDeduction || 0) > 0;
        const legTaNet = legDedApplies
          ? Math.max(0, (leg.taAmount || 0) - (leg.formEDeduction || 0))
          : leg.taAmount || 0;

        const partnerDedApplies = partner.stayDays <= 0 && (partner.formEDeduction || 0) > 0;
        const partnerTaNet = partnerDedApplies
          ? Math.max(0, (partner.taAmount || 0) - (partner.formEDeduction || 0))
          : partner.taAmount || 0;

        const combinedTaNet = legTaNet + partnerTaNet;
        const totalDed =
          (legDedApplies ? Number(leg.formEDeduction) || 0 : 0) +
          (partnerDedApplies ? Number(partner.formEDeduction) || 0 : 0);

        const multLabel =
          membersCount > 1
            ? `${toBengaliDigits(2)}×${membersBn}`
            : toBengaliDigits(2);

        let formula = '';
        if (gradeInfo.category >= 2 && leg.distanceSlab === 'split') {
          const f200 = Math.min(200, Math.max(0, Number(leg.first200Km) || 0));
          const rem = Math.max(0, Number(leg.remainingKm) || 0);
          formula = `অস্থায়ী কর্তব্যে ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${legMode} যাওয়া ও আসায় (১ম ${toBengaliDigits(f200)}×${toBengaliDigits(first200Rate)}.০০ + পরবর্তী ${toBengaliDigits(rem)}×${toBengaliDigits(beyond200Rate)}.০০ ×${multLabel})`;
        } else {
          formula = `অস্থায়ী কর্তব্যে ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${legMode} যাওয়া ও আসায় প্রতি কিঃ মিঃ টাকা ${rateBn} হারে প্রাপ্য (${distBn}×${rateBn} ×${multLabel})`;
        }

        if (totalDed > 0) {
          formula += ` (বাদ ফর্ম-ই ${formatTakaBn(totalDed)})`;
        }

        if (leg.distanceKm > 0 || combinedTaNet > 0) {
          rows.push({
            formulaText: formula,
            amount: combinedTaNet,
          });
        }
        return;
      }

      usedIndices.add(idx);
      const verb =
        idx === 0
          ? 'যাওয়া'
          : idx === effectiveLegs.length - 1
          ? 'আসায়'
          : 'ভ্রমণ';

      let formula = '';
      if (gradeInfo.category >= 2 && leg.distanceSlab === 'split') {
        const f200 = Math.min(200, Math.max(0, Number(leg.first200Km) || 0));
        const rem = Math.max(0, Number(leg.remainingKm) || 0);
        formula = `অস্থায়ী কর্তব্যে ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${legMode} ${verb} (১ম ${toBengaliDigits(f200)}×${toBengaliDigits(first200Rate)}.০০ + পরবর্তী ${toBengaliDigits(rem)}×${toBengaliDigits(beyond200Rate)}.০০ ×${membersBn})`;
      } else {
        formula = `অস্থায়ী কর্তব্যে ${leg.fromPlace} হতে ${leg.toPlace} পর্যন্ত ${distBn} কিঃ মিঃ ${legMode} ${verb} প্রতি কিঃ মিঃ টাকা ${rateBn} হারে প্রাপ্য (${distBn}×${rateBn} ×${membersBn})`;
      }

      const dedAppliesToTa = leg.stayDays <= 0 && (leg.formEDeduction || 0) > 0;
      const taNet = dedAppliesToTa
        ? Math.max(0, (leg.taAmount || 0) - (leg.formEDeduction || 0))
        : leg.taAmount || 0;
      if (dedAppliesToTa) {
        formula += ` (বাদ ফর্ম-ই ${formatTakaBn(leg.formEDeduction)})`;
      }

      if (leg.distanceKm > 0 || taNet > 0) {
        rows.push({
          formulaText: formula,
          amount: taNet,
        });
      }
    });

    effectiveLegs.forEach((leg, idx) => {
      if ((leg.stayDays || 0) <= 0) return;
      const nextLeg = effectiveLegs[idx + 1];
      const startStr = nextLeg
        ? formatDdHhmmMonthYearBn(leg.toDate, leg.toTime)
        : formatDdHhmmMonthYearBn(leg.fromDate, leg.fromTime);
      const endStr = nextLeg
        ? formatDdHhmmMonthYearBn(nextLeg.fromDate, nextLeg.fromTime)
        : formatDdHhmmMonthYearBn(leg.toDate, leg.toTime);

      const freeTags: string[] = [];
      if (leg.freeMessing) freeTags.push('মেসিং -৪৫%');
      if (leg.freeAccommodation) freeTags.push('বাসস্থান -৩০%');
      if (leg.freeConveyance) freeTags.push('যানবাহন -২৫%');
      const freeNote = freeTags.length > 0 ? ` [${freeTags.join(', ')}]` : '';

      const daRateBn = formatTakaBn(leg.daRatePerDay);
      const daysBn = toBengaliDigits(leg.stayDays);
      const ded = Number(leg.formEDeduction) || 0;
      const daNet = Math.max(0, Number(((leg.daAmount || 0) - ded).toFixed(2)));
      const dedNote = ded > 0 ? ` (বাদ ফর্ম-ই ${formatTakaBn(ded)})` : '';

      rows.push({
        formulaText: `${startStr} হতে ${endStr} পর্যন্ত ${daysBn} দিন ${leg.toPlace} অবস্থানের জন্য দৈনিক ভাতা প্রাপ্য (${daRateBn}×${daysBn})${freeNote}${dedNote}`,
        amount: daNet,
      });
    });

    return rows;
  };

  const itemizedRows = buildItemizedRows();

  const escapeHtml = (str: string) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const displayPNo = taDa.customApplicantOverride?.pNo?.trim() || applicant.pNo;
  const displayRank =
    taDa.customApplicantOverride?.rankBn?.trim() || applicant.rankBn || applicant.rankEn;
  const displayName = taDa.customApplicantOverride?.nameBn?.trim() || applicant.nameBn;
  const displayAppointment =
    taDa.customApplicantOverride?.appointmentBn?.trim() || applicant.appointmentBn || 'অতিরিক্ত';
  const accountNumberClean = toBengaliDigits(
    applicant.bankAccountNo || taDa.bankAccountInfo || ''
  ).trim();
  const unitClean =
    taDa.customApplicantOverride?.unitBn?.trim() ||
    applicant.currentUnitBn?.split('(')[0]?.trim() ||
    'বানৌজা নির্ভীক';
  const advanceSourceUnit = taDa.advanceTakenFrom?.trim() || unitClean;

  // Estimate vertical height consumed in Page 1 table so spacer fills exact PDF height (379pt / 506px)
  const authCount = Math.max(1, taDa.authorityLetters?.length || 1);
  const legCount = isPermanent ? 0 : effectiveLegs.length;
  const estContentPt =
    62 + // thead 2 rows
    26 + // ভ্রমণের প্রাধিকার header
    authCount * 17 +
    (isPermanent ? 0 : 28 + legCount * 17) +
    itemizedRows.length * 36 +
    22; // gross total row
  const wordSpacerPt = Math.max(24, Math.round(384 - estContentPt));
  const previewSpacerPx = Math.max(28, Math.round(wordSpacerPt * 1.33));

  /**
   * Generates standalone Print/HTML (isWordDoc=false) OR MS Word .doc (isWordDoc=true)
   * Note: MS Word ignores CSS Flexbox, so isWordDoc=true uses native HTML <table> layouts + dotted border cells + VML diagonal line.
   */
  const buildTaDaStandaloneHtml = (isWordDoc: boolean) => {
    const authorityHtml =
      taDa.authorityLetters && taDa.authorityLetters.length > 0
        ? taDa.authorityLetters
            .map(
              (auth, idx) =>
                `<div style="padding-left:6pt;line-height:1.38;">${escapeHtml(toBengaliDigits(idx + 1))}। &nbsp; ${escapeHtml(toBengaliDigits(auth))}</div>`
            )
            .join('')
        : `<div style="padding-left:6pt;line-height:1.38;">১। &nbsp; আদেশ নং: ${escapeHtml(application.trackingNumber)}</div>`;

    const movementSectionHtml = isPermanent || effectiveLegs.length === 0
      ? ''
      : `<div style="font-weight:bold;text-decoration:underline;margin:8pt 0 4pt;">
           অস্থায়ী কর্তব্যে ${escapeHtml(firstLeg?.fromPlace || '')} হতে ${escapeHtml(firstLeg?.toPlace || '')} গমনাগমন
         </div>
         <div style="color:#000000;margin-bottom:6pt;line-height:1.38;">
           ${effectiveLegs
             .map(
               (leg) =>
                 `<div>${escapeHtml(leg.fromPlace)} ত্যাগ ${escapeHtml(
                   formatDdHhmmMonthYearBn(leg.fromDate, leg.fromTime)
                 )} ${escapeHtml(leg.toPlace)} উপস্থিত ${escapeHtml(
                   formatDdHhmmMonthYearBn(leg.toDate, leg.toTime)
                 )} (${escapeHtml(leg.modeLabel?.trim() || modeLabels[leg.mode] || 'সড়কপথে')})।</div>`
             )
             .join('')}
         </div>`;

    const sigHtml = applicant.signatureUrl
      ? `<img src="${applicant.signatureUrl}" alt="Signature" style="height:22pt;max-width:85pt;object-fit:contain;display:block;margin:0 auto 2pt;" />`
      : '';

    const col12AgeRowHtml = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin:2pt 0;">
           <tr>
             <td style="border:none;text-align:center;font-size:10.5pt;padding:1pt;">বয়স</td>
             <td style="border:none;text-align:center;font-size:10.5pt;padding:1pt;">জন</td>
             <td style="border:none;text-align:center;font-size:10.5pt;padding:1pt;">বয়স</td>
           </tr>
         </table>`
      : `<div style="display:flex;justify-content:space-around;padding:2pt 0;">
           <span>বয়স</span><span>জন</span><span>বয়স</span>
         </div>`;

    const col12SignRowHtml = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-top:16pt;">
           <tr>
             <td style="border:none;text-align:left;vertical-align:bottom;font-size:10.5pt;padding:0;">তারিখ -----------------</td>
             <td style="border:none;text-align:right;vertical-align:bottom;font-size:10.5pt;padding:0;">
               ${isPermanent ? sigHtml : ''}
               <span>দাবিদারের স্বাক্ষর --------------</span>
             </td>
           </tr>
         </table>`
      : `<div style="margin-top:20pt;display:flex;justify-content:space-between;align-items:flex-end;">
           <span>তারিখ -------------------</span>
           <span style="text-align:center;">
             ${isPermanent ? sigHtml : ''}
             <span>দাবিদারের স্বাক্ষর ---------------</span>
           </span>
         </div>`;

    const col12InnerHtml = `
      <div style="font-weight:bold;">(ক) পরিবারের বিস্তারিত সংবাদ</div>
      <div style="padding-left:5pt;">
        <div>স্ত্রী ${escapeHtml(spouseCombined || '-----------------------------------------')}</div>
        <div>ব্যক্তি বিশেষের সাথে সহ অবস্থানকারী এবং সম্পূর্ণভাবে নির্ভরশীল ছেলে মেয়ে।</div>
        ${col12AgeRowHtml}
        <div>ছেলে -------------- যাত্রা করেছে -------- বৈধ</div>
        <div>মেয়ে -------------- প্রাপ্য বৈধভাবে পোষ্য সন্তান</div>
        <div>হইতে -------------- পর্যন্ত --------------</div>
        <div>সৎ সন্তান -------------- কবে ------ তারিখ ------</div>
      </div>
      <div style="font-weight:bold;margin-top:5pt;">(খ) অনুমোদিত গাড়ী ব্যবহৃতঃ</div>
      <div style="padding-left:5pt;">(১) উপযুক্ত কর্তৃপক্ষের মঞ্জুরীপত্রের অনুলিপি সন্নিবিষ্ট হল</div>
      <div style="font-weight:bold;margin-top:5pt;">(গ) যাতায়াতের জন্য অর্থ প্রদত্তঃ-</div>
      <div style="padding-left:5pt;">
        <div>(১) মোটর গাড়ী -------------------------------</div>
        <div>রেলযোগে টাকা ------- রাজপথযোগে টাকাঃ -------</div>
        <div>(২) মালপত্রঃ- টাকা ------- ওজন -------</div>
        <div>মালগাড়ীতে / প্যাসেঞ্জার গাড়ীতে</div>
      </div>
      <div style="margin-top:5pt;">পেমেন্টের জন্য রিসিট ও ভাউচার সন্নিবিষ্ট হইল নিম্ন বর্ণিত ধারা বিবরণী অনুযায়ীঃ-</div>
      ${col12SignRowHtml}`;

    const col12CrossHtml = !isPermanent
      ? isWordDoc
        ? `<!--[if gte vml 1]>
           <v:line from="0,295pt" to="275pt,0" style="position:absolute;left:0;top:0;z-index:2;" strokecolor="#000000" strokeweight="1.25pt" />
           <![endif]-->`
        : `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
             <line x1="0" y1="100" x2="100" y2="0" stroke="#000" stroke-width="1.3" />
           </svg>`
      : '';

    const rowSpanCount = itemizedRows.length + 3;

    const itemizedRowsHtml = itemizedRows
      .map((row) => {
        const formulaCell = isWordDoc
          ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
               <tr>
                 <td style="border:none;padding:0;font-size:11.5pt;line-height:1.35;">
                   ${escapeHtml(row.formulaText)} ------------------------------------------------------------------------ =
                 </td>
               </tr>
             </table>`
          : `<div style="display:flex;align-items:flex-end;gap:4pt;">
               <span>${escapeHtml(row.formulaText)}</span>
               <span style="flex:1;min-width:14pt;border-bottom:1px dashed #000;margin-bottom:3pt;"></span>
               <span style="white-space:nowrap;">=</span>
             </div>`;

        return `
        <tr style="height:1px;">
          <td colspan="10" style="border-top:none;border-bottom:none;padding:4pt 7pt;vertical-align:top;font-size:11.8pt;">
            ${formulaCell}
          </td>
          <td style="border-top:none;border-bottom:none;padding:4pt 6pt;text-align:right;vertical-align:bottom;white-space:nowrap;font-size:12pt;font-weight:normal;">
            ${escapeHtml(formatTakaBn(row.amount))}
          </td>
        </tr>`;
      })
      .join('');

    const headerPersonalHtml = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-bottom:4pt;">
           <tr>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               নম্বর <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 8pt;">${escapeHtml(toBengaliDigits(displayPNo))}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               পদমর্যাদা <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 8pt;">${escapeHtml(displayRank)}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               নাম <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 8pt;">${escapeHtml(displayName)}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               পদে নিয়োগ <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 6pt;">${escapeHtml(displayAppointment)}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               ইউনিট <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 6pt;">${escapeHtml(unitClean)}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;text-align:right;white-space:nowrap;">
               ফর্মেশন <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 6pt;">${escapeHtml(taDa.formation || 'ঘাটি')}</span>
             </td>
           </tr>
         </table>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-bottom:5pt;">
           <tr>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               বেতনের হার <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 8pt;">${escapeHtml(formatPayRateSlashBn(taDa.basicPay))}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               একাউন্ট নং ${accountNumberClean ? `<span style="font-weight:bold;border-bottom:1px solid #000;padding:0 6pt;">${escapeHtml(accountNumberClean)}</span> ` : ''}(অঃ পূঃ দ্রঃ)
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;white-space:nowrap;">
               সুনিদিষ্ট কর্তব্য <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 10pt;">${escapeHtml(taDa.dutyType)}</span>
             </td>
             <td style="border:none;padding:1pt 0;font-size:13pt;text-align:right;white-space:nowrap;">
               পি.আর.পি রুল অনুসারে <span style="font-weight:bold;border-bottom:1px solid #000;padding:0 10pt;">${escapeHtml(toBengaliDigits(taDa.prpRule || '১২৫ (বি)'))}</span>
             </td>
           </tr>
         </table>`
      : `<div class="nowrap-row" style="margin-bottom:4pt;font-size:13pt;">
           <span>নম্বর <span class="val-span">${escapeHtml(toBengaliDigits(displayPNo))}</span></span>
           <span>পদমর্যাদা <span class="val-span">${escapeHtml(displayRank)}</span></span>
           <span>নাম <span class="val-span">${escapeHtml(displayName)}</span></span>
           <span>পদে নিয়োগ <span class="val-span">${escapeHtml(displayAppointment)}</span></span>
           <span>ইউনিট <span class="val-span">${escapeHtml(unitClean)}</span></span>
           <span>ফর্মেশন <span class="val-span">${escapeHtml(taDa.formation || 'ঘাটি')}</span></span>
         </div>
         <div class="nowrap-row" style="margin-bottom:6pt;font-size:13pt;">
           <span>বেতনের হার <span class="val-span">${escapeHtml(formatPayRateSlashBn(taDa.basicPay))}</span></span>
           <span>একাউন্ট নং ${accountNumberClean ? `<span class="val-span">${escapeHtml(accountNumberClean)}</span> ` : ''}(অঃ পূঃ দ্রঃ)</span>
           <span>সুনিদিষ্ট কর্তব্য <span class="val-span">${escapeHtml(taDa.dutyType)}</span></span>
           <span>পি.আর.পি রুল অনুসারে <span class="val-span">${escapeHtml(toBengaliDigits(taDa.prpRule || '১২৫ (বি)'))}</span></span>
         </div>`;

    const page2RightReceiptsHtml = isWordDoc
      ? `<div style="text-align:right;margin-bottom:22pt;font-size:11.5pt;">
           রাজস্ব টিকেট যদি<br/>প্রয়োজন হয়
         </div>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-bottom:24pt;font-size:12.5pt;">
           <tr>
             <td style="border:none;padding:0;white-space:nowrap;">তারিখ ....................</td>
             <td style="border:none;padding:0;text-align:center;white-space:nowrap;">প্রদত্ত অর্থ প্রাপ্তি স্বীকার</td>
             <td style="border:none;padding:0;text-align:right;white-space:nowrap;">স্বাক্ষর ................</td>
           </tr>
         </table>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:12.5pt;">
           <tr>
             <td style="border:none;padding:0;white-space:nowrap;">তারিখ ....................</td>
             <td style="border:none;padding:0;text-align:center;white-space:nowrap;">সঠিক দাবি হিসাবে প্রতিস্বাক্ষর</td>
             <td style="border:none;padding:0;text-align:right;white-space:nowrap;">স্বাক্ষর ................</td>
           </tr>
           <tr>
             <td colspan="3" style="border:none;padding:6pt 0 0;text-align:right;white-space:nowrap;">পদবী ................</td>
           </tr>
         </table>`
      : `<div style="text-align:right;margin-bottom:22pt;">
           <span style="display:inline-block;padding:2pt 8pt;text-align:center;font-size:11.5pt;">রাজস্ব টিকেট যদি<br/>প্রয়োজন হয়</span>
         </div>
         <div class="nowrap-row" style="margin-bottom:26pt;font-size:12.5pt;">
           <span>তারিখ ........................</span>
           <span>প্রদত্ত অর্থ প্রাপ্তি স্বীকার</span>
           <span>স্বাক্ষর ....................</span>
         </div>
         <div class="nowrap-row" style="font-size:12.5pt;">
           <span>তারিখ ........................</span>
           <span>সঠিক দাবি হিসাবে প্রতিস্বাক্ষর</span>
           <span>স্বাক্ষর ....................</span>
         </div>
         <div style="text-align:right;margin-top:6pt;font-size:12.5pt;">
           <span>পদবী ....................</span>
         </div>`;

    const page2PramanpatraSignHtml = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-top:16pt;font-size:12.5pt;">
           <tr>
             <td style="border:none;width:58%;"></td>
             <td style="border:none;text-align:left;vertical-align:bottom;">তারিখ .................................</td>
             <td style="border:none;text-align:center;vertical-align:bottom;">
               ${sigHtml}
               <span>স্বাক্ষর .................................</span>
             </td>
           </tr>
         </table>`
      : `<div style="display:flex;justify-content:flex-end;align-items:flex-end;gap:38pt;margin-top:18pt;padding-right:32pt;font-size:12.5pt;">
           <span>তারিখ ...................................</span>
           <span style="text-align:center;">
             ${sigHtml}
             <span>স্বাক্ষর ...................................</span>
           </span>
         </div>`;

    const page2CsOfficeLinesHtml = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:13pt;line-height:1.9;">
           <tr>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 3pt 2pt 0;">টিএ অডিট রেজিষ্টার পাতা</td>
             <td style="border:none;border-bottom:1px dotted #000;width:22%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">দাবী রেজিষ্টার পাতা</td>
             <td style="border:none;border-bottom:1px dotted #000;width:22%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">বিল ভাউচার নং</td>
             <td style="border:none;border-bottom:1px dotted #000;width:18%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">জন্য</td>
             <td style="border:none;border-bottom:1px dotted #000;width:12%;">&nbsp;</td>
           </tr>
         </table>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:13pt;line-height:1.9;">
           <tr>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt 2pt 0;">পাস হয়েছে টাকার জন্য</td>
             <td style="border:none;border-bottom:1px dotted #000;width:44%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">(টাকা</td>
             <td style="border:none;border-bottom:1px dotted #000;width:44%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 0 2pt 4pt;">)</td>
           </tr>
         </table>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:13pt;line-height:1.9;">
           <tr>
             <td style="border:none;border-bottom:1px dotted #000;width:30%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 6pt 2pt 4pt;">) পক্ষে</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">আদায় করা হয়েছে</td>
             <td style="border:none;border-bottom:1px dotted #000;width:32%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">দ্বারা নং</td>
             <td style="border:none;border-bottom:1px dotted #000;width:20%;">&nbsp;</td>
           </tr>
         </table>
         <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;font-size:13pt;line-height:1.9;">
           <tr>
             <td style="border:none;border-bottom:1px dotted #000;width:28%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 6pt 2pt 4pt;">তারিখ</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">ট্রেজারী/ ব্যাংক</td>
             <td style="border:none;border-bottom:1px dotted #000;width:28%;">&nbsp;</td>
             <td style="border:none;white-space:nowrap;width:1%;padding:2pt 4pt;">ট্রেজারীতে/ ব্যাংক</td>
             <td style="border:none;border-bottom:1px dotted #000;width:24%;">&nbsp;</td>
           </tr>
         </table>`
      : `<div style="font-size:13pt;line-height:1.95;">
           <div class="nowrap-row">
             <span>টিএ অডিট রেজিষ্টার পাতা</span><span class="dotted-flex"></span>
             <span>দাবী রেজিষ্টার পাতা</span><span class="dotted-flex"></span>
             <span>বিল ভাউচার নং</span><span class="dotted-flex"></span><span>জন্য</span><span class="dotted-flex" style="max-width:110pt;"></span>
           </div>
           <div class="nowrap-row">
             <span>পাস হয়েছে টাকার জন্য</span><span class="dotted-flex"></span>
             <span>(টাকা</span><span class="dotted-flex"></span><span>)</span>
           </div>
           <div class="nowrap-row">
             <span class="dotted-flex"></span><span>) পক্ষে</span>
             <span style="margin-left:8pt;">আদায় করা হয়েছে</span><span class="dotted-flex"></span><span>দ্বারা নং</span><span class="dotted-flex" style="max-width:130pt;"></span>
           </div>
           <div class="nowrap-row">
             <span class="dotted-flex"></span><span>তারিখ</span>
             <span style="margin-left:8pt;">ট্রেজারী/ ব্যাংক</span><span class="dotted-flex"></span><span>ট্রেজারীতে/ ব্যাংক</span><span class="dotted-flex"></span>
           </div>
         </div>`;

    const bgBarHtml = (marginTop: string) => `
      <table class="bg-bar" style="width:100%;border-collapse:collapse;margin-top:${marginTop};">
        <tbody>
          <tr>
            <td style="width:65pt;">বিজি</td>
            <td></td>
            <td style="width:108pt;text-align:center;">${escapeHtml(fiscalYear)}</td>
            <td style="width:112pt;text-align:center;">${escapeHtml(budgetCategoryLabel)}</td>
            <td style="width:102pt;text-align:center;">${escapeHtml(budgetCode)}</td>
            <td style="width:115pt;"></td>
            <td style="width:120pt;text-align:center;">তারিখ</td>
          </tr>
        </tbody>
      </table>`;

    const page1InnerHtml = `
      <div>
        <div style="text-align:center;position:relative;margin:0 0 8pt;">
          <span style="font-size:16pt;font-weight:bold;text-decoration:underline;">ভ্রমণ ভাতা/ দৈনিক ভাতা দাবি - স্থায়ী/ অস্থায়ী সামরিক কার্যের জন্য</span>
          <span style="position:absolute;right:0;top:2pt;font-size:12pt;font-weight:normal;">বা সে ফ গ - ১৭১৫</span>
        </div>
        ${headerPersonalHtml}
      </div>

      <div class="p1-table-wrap">
        <table class="p1-main-table" style="width:100%;${isWordDoc ? 'height:384pt;' : 'height:5.24in;'}border-collapse:collapse;table-layout:fixed;">
          <thead>
            <tr>
              <th colspan="3" style="text-align:center;font-weight:normal;font-size:11.5pt;padding:2pt;">হইতে</th>
              <th colspan="3" style="text-align:center;font-weight:normal;font-size:11.5pt;padding:2pt;">পর্যন্ত</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11pt;width:6.4%;line-height:1.2;">দুরুত্ব<br/>রাজপথ<br/>(কিঃ মিঃ)<br/>(ক)</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11pt;width:5.9%;line-height:1.2;">অবস্থানের<br/>দিন সংখ্যা<br/>(খ)</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11pt;width:6.9%;line-height:1.2;">ট্রেনভাড়া/<br/>রাজপথ ভাড়া<br/>টাকা</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11pt;width:7.9%;line-height:1.2;">ফর্ম ই ব্যবস্থা<br/>করার প্রেক্ষিতে<br/>বিয়োগ<br/>টাকা</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11pt;width:8.5%;line-height:1.2;">মোট আদায়ের<br/>জন্য<br/>টাকা</th>
              <th rowspan="2" style="text-align:center;font-weight:normal;font-size:11.5pt;width:31.9%;line-height:1.25;">অতিরিক্ত সংবাদ<br/>(শুধুমাত্র স্থায়ী কাজের জন্য)</th>
            </tr>
            <tr>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:4.5%;">স্থান</th>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:5.4%;">সময়</th>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:5.9%;">তারিখ</th>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:4.9%;">স্থান</th>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:5.9%;">সময়</th>
              <th style="text-align:center;font-weight:normal;font-size:11pt;width:5.9%;">তারিখ</th>
            </tr>
          </thead>
          <tbody>
            <tr style="height:1px;">
              <td colspan="10" style="border-bottom:none;padding:8pt 7pt 3pt;vertical-align:top;font-size:12pt;">
                <div style="font-weight:bold;text-decoration:underline;margin-bottom:3pt;">ভ্রমণের প্রাধিকার</div>
                <div style="margin-bottom:4pt;">${authorityHtml}</div>
                ${movementSectionHtml}
              </td>
              <td style="border-bottom:none;"></td>
              <td rowspan="${rowSpanCount}" style="position:relative;padding:6pt 7pt;vertical-align:top;font-size:10.4pt;line-height:1.33;">
                ${col12InnerHtml}
                ${col12CrossHtml}
              </td>
            </tr>
            ${itemizedRowsHtml}
            <tr style="${isWordDoc ? `height:${wordSpacerPt}pt;` : 'height:100%;'}">
              <td colspan="10" style="border-top:none;border-bottom:none;padding:0;">
                ${isWordDoc ? '&nbsp;' : `<div style="min-height:${wordSpacerPt}pt;">&nbsp;</div>`}
              </td>
              <td style="border-top:none;border-bottom:none;"></td>
            </tr>
            <tr style="height:1px;">
              <td colspan="10" style="border-top:none;padding:2pt;"></td>
              <td style="border-top:1px solid #000;text-align:right;font-weight:bold;font-size:12.5pt;padding:2pt 6pt;white-space:nowrap;">
                ${escapeHtml(formatTakaBn(grossTotal))}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <div style="margin-top:3pt;font-size:12pt;line-height:1.38;">
          <div>টীকাঃ</div>
          <div>(ক) &nbsp; বাসা থেকে রেল স্টেশনের দুরত্ব অথবা স্থায়ী/ অস্থায়ী ভ্রমণ অনুযায়ী নির্দিষ্ট স্থান এবং রেল স্টেশন দর্শাতে হবে।</div>
          <div>(খ) &nbsp; স্থায়ী কাজে দবরদস্তী দাড় করার কথাও এখানে উল্লেখ করতে হবে।</div>
        </div>
        ${bgBarHtml('6pt')}
      </div>`;

    const page2TopSectionHtml = `
      <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="border:none;width:32%;padding-right:10pt;vertical-align:top;font-size:12.5pt;line-height:1.42;">
            <div>ব্যাংকের ঠিকানা</div>
            <div>${escapeHtml(applicant.nameBn)}</div>
            <div>হিসাব নং- ${escapeHtml(accountNumberClean || '')}</div>
            <div>${escapeHtml(applicant.bankName || 'ট্রাষ্ট ব্যাংক পিএলসি, প্রিন্সিপাল শাখা, ঢাকা')}</div>
            <div style="margin-top:12pt;">কি কারণে বিয়োগ করা হলোঃ</div>
            <div>
              ${
                taDa.advanceTakenAmount && taDa.advanceTakenAmount > 0
                  ? `${escapeHtml(advanceSourceUnit)} হইতে অগ্রীম গ্রহণ ভাউচার নং-${escapeHtml(toBengaliDigits(taDa.advanceVoucherNo || '১৩৫'))}<br/>তারিখঃ ${escapeHtml(taDa.advanceVoucherDate ? toBengaliDigits(formatDateDMY(taDa.advanceVoucherDate)) : todayFormatted)}।`
                  : ''
              }
            </div>
            <div style="margin-top:14pt;">মোট পাওনার/ কর্তনের জন্য (কথায়)</div>
            <div>(টাকা <span style="font-weight:bold;border-bottom:1px dotted #000;padding:0 5pt;">${escapeHtml(netWordsBn)}</span> মাত্র)</div>
          </td>
          <td style="border:none;width:31%;padding:0 10pt;vertical-align:top;">
            <table style="width:100%;border-collapse:collapse;font-size:12.5pt;">
              <thead>
                <tr>
                  <th style="width:57%;"></th>
                  <th style="text-align:center;width:43%;font-weight:normal;">টাকা</th>
                </tr>
              </thead>
              <tbody>
                <tr><td style="padding:3pt 6pt;">মোট সামনে আনা হলো</td><td style="padding:3pt 6pt;text-align:right;font-weight:bold;">${escapeHtml(formatTakaBn(grossTotal))}</td></tr>
                <tr><td style="padding:3pt 6pt;">বাসস্থান</td><td style="padding:3pt 6pt;text-align:right;">${taDa.accommodationExpense && taDa.accommodationExpense > 0 ? escapeHtml(formatTakaBn(taDa.accommodationExpense)) : '-'}</td></tr>
                <tr><td style="padding:3pt 6pt;">আহার</td><td style="padding:3pt 6pt;text-align:right;">${taDa.foodOrDaExpense && taDa.foodOrDaExpense > 0 ? escapeHtml(formatTakaBn(taDa.foodOrDaExpense)) : '-'}</td></tr>
                <tr><td style="padding:3pt 6pt;">যানবাহন</td><td style="padding:3pt 6pt;text-align:right;">${taDa.transportExpense && taDa.transportExpense > 0 ? escapeHtml(formatTakaBn(taDa.transportExpense)) : '-'}</td></tr>
                <tr><td style="padding:3pt 6pt;">অগ্রিম</td><td style="padding:3pt 6pt;text-align:right;">${advanceAmount > 0 ? escapeHtml(formatTakaBn(advanceAmount)) : '-'}</td></tr>
                <tr style="font-weight:bold;"><td style="padding:3pt 6pt;">মোট টাকা</td><td style="padding:3pt 6pt;text-align:right;">${escapeHtml(formatTakaBn(netPayable))}</td></tr>
                <tr><td style="padding:8pt 6pt;text-align:center;">-</td><td style="padding:8pt 6pt;text-align:center;">-</td></tr>
              </tbody>
            </table>
          </td>
          <td style="border:none;width:37%;padding-left:12pt;vertical-align:top;font-size:12.5pt;">
            ${page2RightReceiptsHtml}
          </td>
        </tr>
      </table>`;

    const page2PramanpatraHtml = `
      <div>
        <div style="text-align:center;font-weight:bold;text-decoration:underline;font-size:14.5pt;margin-bottom:5pt;">প্রমানপত্র</div>
        <div style="margin-bottom:4pt;font-size:12.5pt;">আমি নিশ্চিতরূপে ঘোষণা করিতেছি যেঃ-</div>
        <div style="padding-left:20pt;font-size:12pt;line-height:1.5;">
          <div>১। &nbsp;&nbsp;&nbsp; আমি <strong style="text-decoration:underline;">${taDa.declarationMode === 'air' ? 'বিমানযোগে' : 'সড়ক/রেল/নৌপথে'}</strong> ভ্রমণ করেছি।</div>
          <div style="padding-left:56pt;">অথবা</div>
          <div>২। &nbsp;&nbsp;&nbsp; আমি পথ ভ্রমণ করি নাই/ করেছি যার জন্য উচ্চহারে মাইল প্রতি ভাড়া দাবী করা হয়েছে, এস, আর, ৪৬/ পি.আর.পি রুল ১৫৩ (আই) অনুযায়ী ট্যাক্সীযোগে, মোটর মিনিবাসে অথবা মোটর লরীযোগে ভাড়ায় চলে/ একটি পুরো ট্যাক্সী ভাড়া করতে হয়েছে, যেহেতু ভাড়ায় ট্যাক্সী যাতে একটি সিট ভাড়া করা যায় সেরূপ কোন ট্যাক্সী পাওয়া সম্ভব ছিলনা।</div>
          <div>৩। &nbsp;&nbsp;&nbsp; আমি শুধু শুধুই নয় সত্যিকারভাবে গঠনমূলক কাজে ক্যাম্পে ছিলাম তা সে রবিবারেরই হোক অথবা ছুটির দিনই হোক যার জন্য মাগগী ভাতা দাবী করা হয়েছে (শুধু) মাত্র অস্থায়ী কাজের জন্য।</div>
          <div>৪। &nbsp;&nbsp;&nbsp; আমাকে ${taDa.freeFacilityProvided ? '<strong>দেওয়া হয়েছিল</strong>' : 'দেওয়া হয় নাই'} সরকারী খরচে ফ্রী বাসস্থান খাবার এবং যানবাহন।</div>
        </div>
        ${page2PramanpatraSignHtml}
      </div>`;

    const page2CsOfficeHtml = `
      <div style="border-top:1.5px solid #000;padding-top:6pt;">
        <div style="text-align:center;font-weight:bold;text-decoration:underline;font-size:14.5pt;margin-bottom:6pt;">সি এস এর অফিসে ব্যবহারের জন্য</div>
        ${page2CsOfficeLinesHtml}
        <table border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin-top:16pt;font-size:12.5pt;">
          <tr>
            <td style="border:1px solid #000;text-align:center;width:14%;padding:4pt;vertical-align:middle;">অডিটর</td>
            <td style="border:none;width:3%;"></td>
            <td style="border:1px solid #000;text-align:center;width:16%;padding:4pt;vertical-align:middle;">সুপারিনটেনডেন্ট</td>
            <td style="border:none;width:3%;"></td>
            <td style="border:1px solid #000;text-align:center;width:16%;padding:4pt;vertical-align:middle;line-height:1.25;">ডি, সি, এম, এ<br/>............ অডিটর<br/>এ, সি, এম এ</td>
            <td style="border:none;width:3%;"></td>
            <td style="border:1px solid #000;text-align:center;width:15%;padding:4pt;vertical-align:middle;line-height:1.25;">চক<br/><span style="border-top:1px solid #000;display:block;margin-top:2pt;padding-top:2pt;">আর, টি ,আর</span></td>
            <td style="border:none;width:3%;"></td>
            <td style="border:1px solid #000;text-align:center;width:14%;padding:4pt;vertical-align:middle;">সুপারিনটেনডেন্ট</td>
            <td style="border:none;width:2%;"></td>
            <td style="border:1px solid #000;text-align:center;width:11%;padding:4pt;vertical-align:middle;">ডিসিএম এ</td>
          </tr>
        </table>
      </div>`;

    // For Word .doc, wrap Page 2 in a full-height outer table so the bottom BG bar sits at the bottom of Page 2 (zero blank bottom half!)
    const page2Html = isWordDoc
      ? `<table border="0" cellspacing="0" cellpadding="0" style="width:100%;height:552pt;border-collapse:collapse;">
           <tr style="height:176pt;">
             <td style="border:none;vertical-align:top;padding:0;">${page2TopSectionHtml}</td>
           </tr>
           <tr style="height:152pt;">
             <td style="border:none;vertical-align:middle;padding:8pt 0;">${page2PramanpatraHtml}</td>
           </tr>
           <tr style="height:192pt;">
             <td style="border:none;vertical-align:middle;padding:4pt 0;">${page2CsOfficeHtml}</td>
           </tr>
           <tr style="height:26pt;">
             <td style="border:none;vertical-align:bottom;padding:0;">${bgBarHtml('4pt')}</td>
           </tr>
         </table>`
      : `<div class="page-2">
           ${page2TopSectionHtml}
           ${page2PramanpatraHtml}
           ${page2CsOfficeHtml}
           ${bgBarHtml('8pt')}
         </div>`;

    const wordXmlHeader = isWordDoc
      ? `<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
  </w:WordDocument>
</xml>
<![endif]-->`
      : '';

    const webFontLink = isWordDoc
      ? ''
      : `<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@400;600;700&display=swap" rel="stylesheet" />`;

    return `<!DOCTYPE html>
<html lang="bn" ${isWordDoc ? 'xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"' : ''}>
<head>
  <meta charset="utf-8" />
  <title>বা সে ফ গ - ১৭১৫ (${escapeHtml(application.trackingNumber)})</title>
  ${webFontLink}
  ${wordXmlHeader}
  <style>
    ${
      isWordDoc
        ? `@page Section1 { size: 13.5in 8.5in; mso-page-orientation: landscape; margin: 0.36in 0.35in 0.28in 0.52in; }`
        : `@page { size: 13.5in 8.5in; margin: 9mm 9mm 7mm 13mm; }`
    }
    div.Section1 { page: Section1; width: 100%; }
    * { box-sizing: border-box; }
    html, body {
      font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Serif Bengali', 'Noto Sans Bengali', serif;
      mso-ascii-font-family: Calibri;
      mso-hansi-font-family: Calibri;
      mso-cs-font-family: Nikosh;
      mso-bidi-font-family: Nikosh;
      color: #000;
      background: #fff;
      margin: 0;
      padding: 0;
      font-size: 12pt;
      line-height: 1.38;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    table, th, td, p, div, span {
      font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Serif Bengali', 'Noto Sans Bengali', serif;
      mso-ascii-font-family: Calibri;
      mso-hansi-font-family: Calibri;
      mso-cs-font-family: Nikosh;
      mso-bidi-font-family: Nikosh;
    }
    ${
      !isWordDoc
        ? `@media screen {
      body {
        background: #cbd5e1;
        padding: 18px;
      }
      .page-1, .page-2 {
        width: 13.5in;
        height: 8.5in;
        padding: 9mm 9mm 7mm 13mm;
        margin: 0 auto 20px;
        background: #fff;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.22);
      }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .page-1, .page-2 {
        width: 100%;
        height: 7.78in;
        min-height: 7.78in;
        max-height: 7.78in;
        overflow: hidden;
      }
    }`
        : ''
    }
    .page-1 {
      ${
        isWordDoc
          ? 'display:block;width:100%;'
          : 'display:flex;flex-direction:column;justify-content:space-between;'
      }
      ${isWordDoc ? '' : 'page-break-after: always; break-after: page;'}
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .page-2 {
      display:flex;
      flex-direction:column;
      justify-content:space-between;
      page-break-inside: avoid;
      break-inside: avoid;
      page-break-after: auto;
      break-after: auto;
    }
    .p1-table-wrap {
      flex: 1;
      display: flex;
      flex-direction: column;
      margin-top: 2pt;
      margin-bottom: 2pt;
    }
    .nowrap-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8pt;
      white-space: nowrap;
      width: 100%;
    }
    .val-span {
      font-weight: bold;
      padding: 0 7pt;
      border-bottom: 1px solid #000;
      display: inline-block;
    }
    .dotted-flex {
      flex: 1;
      border-bottom: 1px dotted #000;
      margin: 0 4pt;
      height: 0.9em;
      min-width: 16pt;
    }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #000; padding: 2pt 4pt; vertical-align: top; }
    .bg-bar td { border: 1px solid #000; padding: 3pt 8pt; font-size: 12pt; }
  </style>
</head>
<body>
<div class="Section1">
  <div class="page-1">
    ${page1InnerHtml}
  </div>
  ${isWordDoc ? '<br clear="all" style="page-break-before:always;" />' : ''}
  ${page2Html}
</div>
</body>
</html>`;
  };

  const handlePrintLegalLandscape = () => {
    const html = buildTaDaStandaloneHtml(false);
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
        }, 350);
        return;
      }
    } catch {
      // Fallback to native window.print
    }
    window.print();
  };

  const handleExportWord = () => {
    const html = buildTaDaStandaloneHtml(true);
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TA_DA_Form_BN1715_${application.trackingNumber}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportHtml = () => {
    const html = buildTaDaStandaloneHtml(false);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TA_DA_Form_BN1715_${application.trackingNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const content = (
    <div
      id="tada-sheet-portal"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs overflow-y-auto p-2 sm:p-5 block"
    >
      {/* Interactive Top Toolbar - Hidden in Print */}
      <div className="no-print w-full max-w-[1280px] mx-auto bg-slate-900 text-white px-5 py-3 rounded-t-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 shadow-lg">
        <div>
          <h2 className="text-sm font-bold text-amber-400">
            ভ্রমণ ভাতা / দৈনিক ভাতা দাবি ফরম (বা সে ফ গ - ১৭১৫) · Landscape (13.5" × 8.5")
          </h2>
          <p className="text-[11px] text-slate-300">
            নিকষ (Nikosh) ফন্ট ও নমুনা পিডিএফ-এর হুবহু মাপে (১৩.৫" × ৮.৫") পূর্ণ ২ পৃষ্ঠায় প্রিন্ট, HTML ও Word এক্সপোর্টযোগ্য
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintLegalLandscape}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow cursor-pointer"
          >
            প্রিন্ট / PDF সেভ করুন (13.5"×8.5")
          </button>
          <button
            type="button"
            onClick={handleExportWord}
            className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
          >
            Word (.doc) এক্সপোর্ট
          </button>
          <button
            type="button"
            onClick={handleExportHtml}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
          >
            প্রিন্ট ফাইল (.html)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-rose-800 hover:bg-rose-700 text-white font-bold text-xs rounded-lg cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>

      {/* Horizontal Scroll Wrapper matching exact 13.5" x 8.5" printable canvas (1212px x 754px) */}
      <div className="tada-scroll-outer w-full max-w-[1280px] mx-auto overflow-x-auto bg-slate-200 sm:p-4 print:bg-white print:p-0 print:overflow-visible">
        <div className="tada-scroll-inner w-[1212px] mx-auto space-y-6 print:w-full print:space-y-0">
          {/* Page 1 Label (Screen Only) */}
          <div className="no-print flex items-center justify-between bg-blue-950 text-amber-300 px-3 py-1 rounded text-[11px] font-bold">
            <span>পৃষ্ঠা ১ / ২ — সম্মুখ অংশ (Page 1: Front of বা সে ফ গ - ১৭১৫)</span>
            <span className="font-mono text-white">Landscape · 13.5" × 8.5" (972pt × 612pt)</span>
          </div>

          {/* ================= PAGE 1: FRONT OF বা সে ফ গ - ১৭১৫ ================= */}
          <div className="tada-form-page tada-form-page-1 font-nikosh bg-white text-black px-6 py-4 min-h-[754px] flex flex-col justify-between border border-slate-300 shadow print:border-none print:shadow-none print:p-0 text-[12pt] leading-[1.38]">
            {/* Top Title & Personal Lines */}
            <div className="shrink-0">
              <div className="relative text-center mb-2.5">
                <h1 className="text-[16pt] font-bold underline underline-offset-4 tracking-wide inline-block">
                  ভ্রমণ ভাতা/ দৈনিক ভাতা দাবি - স্থায়ী/ অস্থায়ী সামরিক কার্যের জন্য
                </h1>
                <span className="absolute right-0 top-1 text-[12pt]">বা সে ফ গ - ১৭১৫</span>
              </div>

              <div className="space-y-1.5 mb-2 text-[13pt]">
                <div className="flex flex-nowrap items-baseline justify-between gap-2 whitespace-nowrap">
                  <div className="flex items-baseline gap-1.5">
                    <span>নম্বর</span>
                    <span className="font-bold px-2.5 border-b border-black">
                      {toBengaliDigits(displayPNo)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>পদমর্যাদা</span>
                    <span className="font-bold px-2.5 border-b border-black">
                      {displayRank}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>নাম</span>
                    <span className="font-bold px-2.5 border-b border-black">
                      {displayName}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>পদে নিয়োগ</span>
                    <span className="font-bold px-2 border-b border-black">
                      {displayAppointment}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>ইউনিট</span>
                    <span className="font-bold px-2 border-b border-black">{unitClean}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>ফর্মেশন</span>
                    <span className="font-bold px-2 border-b border-black">
                      {taDa.formation || 'ঘাটি'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-nowrap items-baseline justify-between gap-2 whitespace-nowrap">
                  <div className="flex items-baseline gap-1.5">
                    <span>বেতনের হার</span>
                    <span className="font-bold px-2.5 border-b border-black">
                      {formatPayRateSlashBn(taDa.basicPay)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>একাউন্ট নং</span>
                    {accountNumberClean && (
                      <span className="font-bold px-2 border-b border-black">
                        {accountNumberClean}
                      </span>
                    )}
                    <span>(অঃ পূঃ দ্রঃ)</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>সুনিদিষ্ট কর্তব্য</span>
                    <span className="font-bold px-3 border-b border-black">
                      {taDa.dutyType}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span>পি.আর.পি রুল অনুসারে</span>
                    <span className="font-bold px-3 border-b border-black">
                      {toBengaliDigits(taDa.prpRule || '১২৫ (বি)')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Height Stretching Middle Table Area matching exact 5.24in PDF table */}
            <div className="flex-1 flex flex-col my-1">
              <table className="w-full h-[504px] print:h-[5.24in] table-fixed border-collapse border border-black text-[12pt]">
                <thead>
                  <tr>
                    <th colSpan={3} className="border border-black p-1 text-center font-normal text-[11.5pt]">
                      হইতে
                    </th>
                    <th colSpan={3} className="border border-black p-1 text-center font-normal text-[11.5pt]">
                      পর্যন্ত
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11pt] leading-tight w-[6.4%]"
                    >
                      দুরুত্ব
                      <br />
                      রাজপথ
                      <br />
                      (কিঃ মিঃ)
                      <br />
                      (ক)
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11pt] leading-tight w-[5.9%]"
                    >
                      অবস্থানের
                      <br />
                      দিন সংখ্যা
                      <br />
                      (খ)
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11pt] leading-tight w-[6.9%]"
                    >
                      ট্রেনভাড়া/
                      <br />
                      রাজপথ ভাড়া
                      <br />
                      টাকা
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11pt] leading-tight w-[7.9%]"
                    >
                      ফর্ম ই ব্যবস্থা
                      <br />
                      করার প্রেক্ষিতে
                      <br />
                      বিয়োগ
                      <br />
                      টাকা
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11pt] leading-tight w-[8.5%]"
                    >
                      মোট আদায়ের
                      <br />
                      জন্য
                      <br />
                      টাকা
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-black p-1 text-center font-normal text-[11.5pt] leading-snug w-[31.9%]"
                    >
                      অতিরিক্ত সংবাদ
                      <br />
                      (শুধুমাত্র স্থায়ী কাজের জন্য)
                    </th>
                  </tr>
                  <tr>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[4.5%]">
                      স্থান
                    </th>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[5.4%]">
                      সময়
                    </th>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[5.9%]">
                      তারিখ
                    </th>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[4.9%]">
                      স্থান
                    </th>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[5.9%]">
                      সময়
                    </th>
                    <th className="border border-black p-0.5 text-center font-normal text-[11pt] w-[5.9%]">
                      তারিখ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Row 1: Authority + Red Movement Lines (Hidden in Permanent Transfer) + Column 12 */}
                  <tr className="h-px">
                    <td
                      colSpan={10}
                      className="border border-b-0 border-black px-2.5 pt-2.5 pb-1 align-top text-[12pt]"
                    >
                      <div className="mb-1.5">
                        <div className="font-bold underline mb-1">ভ্রমণের প্রাধিকার</div>
                        {taDa.authorityLetters && taDa.authorityLetters.length > 0 ? (
                          taDa.authorityLetters.map((auth, idx) => (
                            <div key={idx} className="pl-1.5 leading-snug">
                              {toBengaliDigits(idx + 1)}। &nbsp; {toBengaliDigits(auth)}
                            </div>
                          ))
                        ) : (
                          <div className="pl-1.5">১। &nbsp; আদেশ নং: {application.trackingNumber}</div>
                        )}
                      </div>

                      {!isPermanent && effectiveLegs.length > 0 && (
                        <>
                          <div className="font-bold underline mb-1 mt-2">
                            অস্থায়ী কর্তব্যে {firstLeg?.fromPlace || ''} হতে {firstLeg?.toPlace || ''} গমনাগমন
                          </div>
                          <div className="space-y-0.5 mb-1.5 text-[12pt] text-black">
                            {effectiveLegs.map((leg, idx) => (
                              <div key={leg.id || idx} className="leading-snug">
                                {leg.fromPlace} ত্যাগ {formatDdHhmmMonthYearBn(leg.fromDate, leg.fromTime)}{' '}
                                {leg.toPlace} উপস্থিত {formatDdHhmmMonthYearBn(leg.toDate, leg.toTime)} (
                                {leg.modeLabel?.trim() || modeLabels[leg.mode] || 'সড়কপথে'})।
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </td>

                    <td className="border border-b-0 border-black p-1 align-bottom"></td>

                    {/* Column 12: অতিরিক্ত সংবাদ (Diagonal Slash on অস্থায়ী) */}
                    <td
                      rowSpan={itemizedRows.length + 3}
                      className="relative border border-black p-2 align-top text-[10.4pt] space-y-1.5 leading-[1.33]"
                    >
                      <div>
                        <div className="font-bold">(ক) পরিবারের বিস্তারিত সংবাদ</div>
                        <div className="pl-1.5 space-y-0.5">
                          <div>
                            স্ত্রী {spouseCombined || '-----------------------------------------'}
                          </div>
                          <div>
                            ব্যক্তি বিশেষের সাথে সহ অবস্থানকারী এবং সম্পূর্ণভাবে নির্ভরশীল ছেলে মেয়ে।
                          </div>
                          <div className="grid grid-cols-3 text-center py-0.5">
                            <span>বয়স</span>
                            <span>জন</span>
                            <span>বয়স</span>
                          </div>
                          <div>ছেলে -------------- যাত্রা করেছে -------- বৈধ</div>
                          <div>মেয়ে -------------- প্রাপ্য বৈধভাবে পোষ্য সন্তান</div>
                          <div>হইতে -------------- পর্যন্ত --------------</div>
                          <div>সৎ সন্তান -------------- কবে ------ তারিখ ------</div>
                        </div>
                      </div>

                      <div>
                        <div className="font-bold">(খ) অনুমোদিত গাড়ী ব্যবহৃতঃ</div>
                        <div className="pl-1.5">(১) উপযুক্ত কর্তৃপক্ষের মঞ্জুরীপত্রের অনুলিপি সন্নিবিষ্ট হল</div>
                      </div>

                      <div>
                        <div className="font-bold">(গ) যাতায়াতের জন্য অর্থ প্রদত্তঃ-</div>
                        <div className="pl-1.5 space-y-0.5">
                          <div>(১) মোটর গাড়ী -------------------------------</div>
                          <div>রেলযোগে টাকা ------- রাজপথযোগে টাকাঃ -------</div>
                          <div>(২) মালপত্রঃ- টাকা ------- ওজন -------</div>
                          <div>মালগাড়ীতে / প্যাসেঞ্জার গাড়ীতে</div>
                        </div>
                      </div>

                      <div className="pt-0.5">
                        পেমেন্টের জন্য রিসিট ও ভাউচার সন্নিবিষ্ট হইল নিম্ন বর্ণিত ধারা বিবরণী অনুযায়ীঃ-
                      </div>

                      <div className="pt-5 flex items-end justify-between gap-2">
                        <span>তারিখ -------------------</span>
                        <div className="text-center">
                          {isPermanent && applicant.signatureUrl && (
                            <img
                              src={applicant.signatureUrl}
                              alt="Signature"
                              className="h-7 mx-auto object-contain mb-0.5"
                            />
                          )}
                          <div>দাবিদারের স্বাক্ষর ---------------</div>
                        </div>
                      </div>

                      {/* Diagonal slash across Column 12 when অস্থায়ী */}
                      {!isPermanent && (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-0 w-full h-full"
                        >
                          <line x1="0" y1="100" x2="100" y2="0" stroke="#000000" strokeWidth="1.3" />
                        </svg>
                      )}
                    </td>
                  </tr>

                  {/* Itemized Calculation Rows aligned with Column 11 */}
                  {itemizedRows.map((row, idx) => (
                    <tr key={idx} className="h-px">
                      <td
                        colSpan={10}
                        className="border-x border-black border-t-0 border-b-0 px-2.5 py-1.5 align-top text-[11.8pt]"
                      >
                        <div className="flex items-end gap-1">
                          <span>{row.formulaText}</span>
                          <span className="flex-1 min-w-[16px] border-b border-dashed border-black mb-1" />
                          <span className="whitespace-nowrap">=</span>
                        </div>
                      </td>
                      <td className="border-x border-black border-t-0 border-b-0 px-2 py-1.5 text-right align-bottom whitespace-nowrap text-[12pt]">
                        {formatTakaBn(row.amount)}
                      </td>
                    </tr>
                  ))}

                  {/* Full-Height Spacer Row fills remaining table height cleanly */}
                  <tr className="h-full">
                    <td colSpan={10} className="border-x border-black border-t-0 border-b-0 p-0">
                      <div style={{ minHeight: `${previewSpacerPx}px` }}>&nbsp;</div>
                    </td>
                    <td className="border-x border-black border-t-0 border-b-0"></td>
                  </tr>

                  {/* Bottom Gross Total Row inside Column 11 */}
                  <tr className="h-px">
                    <td colSpan={10} className="border border-t-0 border-black p-1"></td>
                    <td className="border border-black px-2 py-1 text-right font-bold text-[12.5pt] whitespace-nowrap">
                      {formatTakaBn(grossTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom টীকা & BG Bar pinned at bottom edge */}
            <div className="shrink-0">
              <div className="mt-1 text-[12pt] space-y-0.5 leading-snug">
                <div>টীকাঃ</div>
                <div>
                  (ক) &nbsp; বাসা থেকে রেল স্টেশনের দুরত্ব অথবা স্থায়ী/ অস্থায়ী ভ্রমণ অনুযায়ী নির্দিষ্ট স্থান এবং রেল স্টেশন দর্শাতে হবে।
                </div>
                <div>
                  (খ) &nbsp; স্থায়ী কাজে দবরদস্তী দাড় করার কথাও এখানে উল্লেখ করতে হবে।
                </div>
              </div>

              <table className="w-full border-collapse border border-black mt-2 text-[12pt]">
                <tbody>
                  <tr>
                    <td className="border border-black px-3 py-1 w-20">বিজি</td>
                    <td className="border border-black px-3 py-1"></td>
                    <td className="border border-black px-3 py-1 text-center w-32">{fiscalYear}</td>
                    <td className="border border-black px-3 py-1 text-center w-32">
                      {budgetCategoryLabel}
                    </td>
                    <td className="border border-black px-3 py-1 text-center w-32">{budgetCode}</td>
                    <td className="border border-black px-3 py-1 w-32"></td>
                    <td className="border border-black px-3 py-1 text-center w-36">তারিখ</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Page 2 Label (Screen Only) */}
          <div className="no-print flex items-center justify-between bg-blue-950 text-amber-300 px-3 py-1 rounded text-[11px] font-bold">
            <span>পৃষ্ঠা ২ / ২ — পশ্চাৎ অংশ (Page 2: Back of বা সে ফ গ - ১৭১৫)</span>
            <span className="font-mono text-white">Landscape · 13.5" × 8.5" (972pt × 612pt)</span>
          </div>

          {/* ================= PAGE 2: BACK OF বা সে ফ গ - ১৭১৫ ================= */}
          <div className="tada-form-page tada-form-page-2 font-nikosh bg-white text-black px-6 py-4 min-h-[754px] flex flex-col justify-between border border-slate-300 shadow print:border-none print:shadow-none print:p-0 text-[12.5pt] leading-[1.42]">
            {/* Top 3 Columns Section */}
            <div className="grid grid-cols-12 gap-4 items-start">
              {/* Left: Bank Address, Deduction Reason, Net Words */}
              <div className="col-span-4 space-y-3 text-[12.5pt]">
                <div>
                  <div>ব্যাংকের ঠিকানা</div>
                  <div>{applicant.nameBn}</div>
                  <div>হিসাব নং- {accountNumberClean || ''}</div>
                  <div>{applicant.bankName || 'ট্রাষ্ট ব্যাংক পিএলসি, প্রিন্সিপাল শাখা, ঢাকা'}</div>
                </div>

                <div>
                  <div>কি কারণে বিয়োগ করা হলোঃ</div>
                  {taDa.advanceTakenAmount && taDa.advanceTakenAmount > 0 ? (
                    <div>
                      {advanceSourceUnit} হইতে অগ্রীম গ্রহণ ভাউচার নং-{toBengaliDigits(taDa.advanceVoucherNo || '১৩৫')}
                      <br />
                      তারিখঃ {taDa.advanceVoucherDate ? toBengaliDigits(formatDateDMY(taDa.advanceVoucherDate)) : todayFormatted}।
                    </div>
                  ) : null}
                </div>

                <div className="pt-1">
                  <div>মোট পাওনার/ কর্তনের জন্য (কথায়)</div>
                  <div className="mt-0.5">
                    (টাকা{' '}
                    <span className="font-bold border-b border-dotted border-black px-1.5">
                      {netWordsBn}
                    </span>{' '}
                    মাত্র)
                  </div>
                </div>
              </div>

              {/* Center: Summary Calculation Table */}
              <div className="col-span-4">
                <table className="w-full border-collapse border border-black text-[12.5pt]">
                  <thead>
                    <tr>
                      <th className="border border-black p-1 w-[57%]"></th>
                      <th className="border border-black p-1 text-center font-normal w-[43%]">টাকা</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-black px-2 py-1">মোট সামনে আনা হলো</td>
                      <td className="border border-black px-2 py-1 text-right font-bold">
                        {formatTakaBn(grossTotal)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-1">বাসস্থান</td>
                      <td className="border border-black px-2 py-1 text-right">
                        {taDa.accommodationExpense && taDa.accommodationExpense > 0
                          ? formatTakaBn(taDa.accommodationExpense)
                          : '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-1">আহার</td>
                      <td className="border border-black px-2 py-1 text-right">
                        {taDa.foodOrDaExpense && taDa.foodOrDaExpense > 0
                          ? formatTakaBn(taDa.foodOrDaExpense)
                          : '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-1">যানবাহন</td>
                      <td className="border border-black px-2 py-1 text-right">
                        {taDa.transportExpense && taDa.transportExpense > 0
                          ? formatTakaBn(taDa.transportExpense)
                          : '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-1">অগ্রিম</td>
                      <td className="border border-black px-2 py-1 text-right">
                        {advanceAmount > 0 ? formatTakaBn(advanceAmount) : '-'}
                      </td>
                    </tr>
                    <tr className="font-bold">
                      <td className="border border-black px-2 py-1">মোট টাকা</td>
                      <td className="border border-black px-2 py-1 text-right">
                        {formatTakaBn(netPayable)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-3 text-center">-</td>
                      <td className="border border-black px-2 py-3 text-center">-</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Right: Receipt Stamp & Single-Line Receipt / Countersign */}
              <div className="col-span-4 space-y-6 text-[12.5pt]">
                <div className="flex justify-end">
                  <div className="px-3 py-1 text-center text-[11.5pt]">
                    রাজস্ব টিকেট যদি
                    <br />
                    প্রয়োজন হয়
                  </div>
                </div>

                <div className="flex flex-nowrap items-end justify-between gap-2 pt-1 whitespace-nowrap">
                  <span>তারিখ ........................</span>
                  <span>প্রদত্ত অর্থ প্রাপ্তি স্বীকার</span>
                  <span>স্বাক্ষর ....................</span>
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="flex flex-nowrap items-end justify-between gap-2 whitespace-nowrap">
                    <span>তারিখ ........................</span>
                    <span>সঠিক দাবি হিসাবে প্রতিস্বাক্ষর</span>
                    <span>স্বাক্ষর ....................</span>
                  </div>
                  <div className="flex justify-end">
                    <span>পদবী ....................</span>
                  </div>
                </div>
              </div>
            </div>

            {/* প্রমানপত্র */}
            <div>
              <div className="text-center font-bold underline text-[14.5pt] mb-1.5">প্রমানপত্র</div>
              <div className="mb-1 text-[12.5pt]">আমি নিশ্চিতরূপে ঘোষণা করিতেছি যেঃ-</div>
              <div className="pl-6 space-y-1 text-[12pt] leading-[1.48]">
                <div>
                  ১। &nbsp;&nbsp;&nbsp; আমি <strong className="underline">{taDa.declarationMode === 'air' ? 'বিমানযোগে' : 'সড়ক/রেল/নৌপথে'}</strong> ভ্রমণ করেছি।
                  <div className="pl-14">অথবা</div>
                </div>
                <div>
                  ২। &nbsp;&nbsp;&nbsp; আমি পথ ভ্রমণ করি নাই/ করেছি যার জন্য উচ্চহারে মাইল প্রতি ভাড়া দাবী করা হয়েছে, এস, আর, ৪৬/ পি.আর.পি রুল ১৫৩ (আই) অনুযায়ী ট্যাক্সীযোগে, মোটর মিনিবাসে অথবা মোটর লরীযোগে ভাড়ায় চলে/ একটি পুরো ট্যাক্সী ভাড়া করতে হয়েছে, যেহেতু ভাড়ায় ট্যাক্সী যাতে একটি সিট ভাড়া করা যায় সেরূপ কোন ট্যাক্সী পাওয়া সম্ভব ছিলনা।
                </div>
                <div>
                  ৩। &nbsp;&nbsp;&nbsp; আমি শুধু শুধুই নয় সত্যিকারভাবে গঠনমূলক কাজে ক্যাম্পে ছিলাম তা সে রবিবারেরই হোক অথবা ছুটির দিনই হোক যার জন্য মাগগী ভাতা দাবী করা হয়েছে (শুধু) মাত্র অস্থায়ী কাজের জন্য।
                </div>
                <div>
                  ৪। &nbsp;&nbsp;&nbsp; আমাকে {taDa.freeFacilityProvided ? <strong>দেওয়া হয়েছিল</strong> : 'দেওয়া হয় নাই'} সরকারী খরচে ফ্রী বাসস্থান খাবার এবং যানবাহন।
                </div>
              </div>

              <div className="flex justify-end items-end gap-12 mt-4 pr-10 text-[12.5pt]">
                <div>তারিখ ...................................</div>
                <div className="text-center">
                  {applicant.signatureUrl && (
                    <img
                      src={applicant.signatureUrl}
                      alt="Applicant Signature"
                      className="h-7 mx-auto object-contain mb-0.5"
                    />
                  )}
                  <div>স্বাক্ষর ...................................</div>
                </div>
              </div>
            </div>

            {/* সি এস এর অফিসে ব্যবহারের জন্য */}
            <div className="border-t-2 border-black pt-2">
              <div className="text-center font-bold underline text-[14.5pt] mb-1.5">
                সি এস এর অফিসে ব্যবহারের জন্য
              </div>

              <div className="space-y-1.5 text-[13pt]">
                <div className="flex flex-nowrap items-baseline gap-1 whitespace-nowrap">
                  <span>টিএ অডিট রেজিষ্টার পাতা</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>দাবী রেজিষ্টার পাতা</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>বিল ভাউচার নং</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>জন্য</span>
                  <span className="w-28 border-b border-dotted border-black ml-1" />
                </div>
                <div className="flex flex-nowrap items-baseline gap-1 whitespace-nowrap">
                  <span>পাস হয়েছে টাকার জন্য</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>(টাকা</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>)</span>
                </div>
                <div className="flex flex-nowrap items-baseline gap-1 whitespace-nowrap">
                  <span className="flex-1 border-b border-dotted border-black mr-1" />
                  <span>) পক্ষে</span>
                  <span className="ml-2">আদায় করা হয়েছে</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>দ্বারা নং</span>
                  <span className="w-36 border-b border-dotted border-black ml-1" />
                </div>
                <div className="flex flex-nowrap items-baseline gap-1 whitespace-nowrap">
                  <span className="flex-1 border-b border-dotted border-black mr-1" />
                  <span>তারিখ</span>
                  <span className="ml-2">ট্রেজারী/ ব্যাংক</span>
                  <span className="flex-1 border-b border-dotted border-black mx-1" />
                  <span>ট্রেজারীতে/ ব্যাংক</span>
                  <span className="flex-1 border-b border-dotted border-black ml-1" />
                </div>
              </div>

              {/* 6 Audit / Office Stamp Boxes */}
              <div className="grid grid-cols-6 gap-4 mt-4 items-center text-center text-[12pt]">
                <div className="border border-black py-1.5 px-2">অডিটর</div>
                <div className="border border-black py-1.5 px-2">সুপারিনটেনডেন্ট</div>
                <div className="border border-black py-1 px-2 leading-tight">
                  ডি, সি, এম, এ
                  <br />
                  ............ অডিটর
                  <br />
                  এ, সি, এম এ
                </div>
                <div className="border border-black py-1 px-2 leading-tight">
                  চক
                  <br />
                  <span className="border-t border-black inline-block w-full mt-0.5 pt-0.5">
                    আর, টি ,আর
                  </span>
                </div>
                <div className="border border-black py-1.5 px-2">সুপারিনটেনডেন্ট</div>
                <div className="border border-black py-1.5 px-2">ডিসিএম এ</div>
              </div>
            </div>

            {/* Bottom BG Bar Page 2 */}
            <table className="w-full border-collapse border border-black mt-2 text-[12pt]">
              <tbody>
                <tr>
                  <td className="border border-black px-3 py-1 w-20">বিজি</td>
                  <td className="border border-black px-3 py-1"></td>
                  <td className="border border-black px-3 py-1 text-center w-32">{fiscalYear}</td>
                  <td className="border border-black px-3 py-1 text-center w-32">
                    {budgetCategoryLabel}
                  </td>
                  <td className="border border-black px-3 py-1 text-center w-32">{budgetCode}</td>
                  <td className="border border-black px-3 py-1 w-32"></td>
                  <td className="border border-black px-3 py-1 text-center w-36">তারিখ</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
