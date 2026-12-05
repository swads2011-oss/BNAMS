import { Application, GenformGroupMember, OfficialGenformDocument } from '../types/navy';
import { formatDateDMY } from './dateHelper';

/**
 * Annual Cycle for Genform Issuance:
 * 01 January to 31 December (০১ জানুয়ারি হতে ৩১ ডিসেম্বর পর্যন্ত)
 */
export function getAnnualCycle(year: number = new Date().getFullYear()): {
  year: number;
  startDate: string;
  endDate: string;
  cycleBn: string;
  cycleEn: string;
} {
  return {
    year,
    startDate: `01/01/${year}`,
    endDate: `31/12/${year}`,
    cycleBn: `০১ জানুয়ারি ${toBengaliDigits(year)} হতে ৩১ ডিসেম্বর ${toBengaliDigits(year)} পর্যন্ত`,
    cycleEn: `01 January ${year} to 31 December ${year}`,
  };
}

/**
 * Helper to convert English digits to Bengali digits
 */
export function toBengaliDigits(input: string | number): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/[0-9]/g, (w) => bnDigits[parseInt(w, 10)]);
}

/**
 * Helper to convert Bengali digits to English digits
 */
export function toEnglishDigits(input: string): string {
  const bnMap: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return input.replace(/[০-৯]/g, (w) => bnMap[w] || w);
}

/**
 * Normalize a Genform serial + annual cycle year to detect shared/joint Genforms.
 */
export function extractGenformCycleYear(g: Partial<OfficialGenformDocument>): number | undefined {
  if (typeof g.annualCycleYear === 'number' && !Number.isNaN(g.annualCycleYear)) {
    return g.annualCycleYear;
  }
  const raw = toEnglishDigits(String(g.signDate || g.publishedAt || ''));
  const m = raw.match(/(20\d{2}|19\d{2})/);
  return m ? parseInt(m[1], 10) : undefined;
}

export function normalizeGenformSerialKey(slNo?: string, cycleYear?: number): string {
  const cleanSl = toEnglishDigits(String(slNo || ''))
    .replace(/\s+/g, '')
    .toLowerCase();
  if (!cleanSl) return '';
  return cycleYear ? `${cleanSl}::${cycleYear}` : cleanSl;
}

/**
 * Extract ordered deduplicated member list from an OfficialGenformDocument.
 */
export function getGenformMembers(g: OfficialGenformDocument): GenformGroupMember[] {
  const baseMember: GenformGroupMember = {
    pNo: g.pNo,
    nameBn: g.nameBn || g.nameEn || '',
    nameEn: g.nameEn || g.nameBn || '',
    rankBn: g.rankWithDecorations || '',
    rankEn: g.rankWithDecorations || '',
    applicationId: g.applicationId,
  };

  const rawList =
    g.groupMembers && g.groupMembers.length > 0 ? g.groupMembers : [baseMember];

  const seen = new Set<string>();
  const unique: GenformGroupMember[] = [];
  for (const m of rawList) {
    const key = (m.pNo || '').trim().toLowerCase() || `${m.nameBn}_${m.nameEn}`.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(m);
  }
  return unique.length > 0 ? unique : [baseMember];
}

/**
 * Format each member line inside a joint Genform (up to 5 members):
 * - Sailor (বাংলা): "সঃ সংখ্যা ২০১৫০৮৯৮ মোঃ হাবিবুর রহমান, এলরাইটার"
 * - Officer (English): "P.No 4083 NAYEEM MOHAMMAD MASHFIQ, Lt (Edn) BN"
 */
export function formatGroupMemberLineBn(m: GenformGroupMember): string {
  const pNoBn = toBengaliDigits((m.pNo || '').trim());
  const name = (m.nameBn || m.nameEn || '').trim();
  const rank = (m.rankBn || m.rankEn || '').trim();
  return rank ? `সঃ সংখ্যা ${pNoBn} ${name}, ${rank}` : `সঃ সংখ্যা ${pNoBn} ${name}`;
}

export function formatGroupMemberLine(
  m: GenformGroupMember,
  isOfficer: boolean
): string {
  if (!isOfficer) {
    return formatGroupMemberLineBn(m);
  }
  const pNo = toEnglishDigits((m.pNo || '').trim());
  const name = (m.nameEn || m.nameBn || '').trim().toUpperCase();
  const rank = (m.rankEn || m.rankBn || '').trim();
  return rank ? `P.No ${pNo} ${name}, ${rank}` : `P.No ${pNo} ${name}`;
}

/**
 * Check whether an OfficialGenformDocument applies to a specific applicant (single or group member).
 */
export function matchesGenformApplicant(
  g: OfficialGenformDocument,
  pNo?: string,
  nameBn?: string,
  nameEn?: string
): boolean {
  const targetPNo = (pNo || '').trim().toLowerCase();
  const targetNameBn = (nameBn || '').trim();
  const targetNameEn = (nameEn || '').trim().toLowerCase();

  const members = getGenformMembers(g);
  return members.some((m) => {
    const mPNo = (m.pNo || '').trim().toLowerCase();
    if (targetPNo && mPNo) {
      return mPNo === targetPNo;
    }
    const mNameBn = (m.nameBn || '').trim();
    const mNameEn = (m.nameEn || '').trim().toLowerCase();
    return (
      (Boolean(targetNameBn) && mNameBn === targetNameBn) ||
      (Boolean(targetNameEn) && mNameEn === targetNameEn)
    );
  });
}

/**
 * Merge two Genform documents sharing the same serial number into a single combined Genform.
 */
export function mergeGenformDocuments(
  base: OfficialGenformDocument,
  incoming: OfficialGenformDocument
): OfficialGenformDocument {
  const combinedMembersRaw = [...getGenformMembers(base), ...getGenformMembers(incoming)];
  const seen = new Set<string>();
  const mergedMembers: GenformGroupMember[] = [];
  for (const m of combinedMembersRaw) {
    const key = (m.pNo || '').trim().toLowerCase() || `${m.nameBn}_${m.nameEn}`.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    mergedMembers.push(m);
  }

  const pickNonPlaceholder = (a?: string, b?: string, fallback?: string): string => {
    const cleanA = (a || '').trim();
    const cleanB = (b || '').trim();
    if (cleanA && cleanA !== 'অপর পৃষ্ঠা দ্রষ্টব্য') return cleanA;
    if (cleanB && cleanB !== 'অপর পৃষ্ঠা দ্রষ্টব্য') return cleanB;
    return fallback || cleanA || cleanB || '';
  };

  const isOfficer =
    base.prefixType === 'O/' || base.genformSlNo.startsWith('O/');
  const leadMember = mergedMembers[0];

  const linkedIds = Array.from(
    new Set(
      [
        ...(base.linkedApplicationIds || []),
        ...(base.applicationId ? [base.applicationId] : []),
        ...(incoming.linkedApplicationIds || []),
        ...(incoming.applicationId ? [incoming.applicationId] : []),
      ].filter(Boolean)
    )
  );

  const mergedParagraphs = Array.from(
    new Set([...(base.paragraphs || []), ...(incoming.paragraphs || [])].filter((p) => p.trim()))
  );

  return {
    ...base,
    nameEn: pickNonPlaceholder(
      base.nameEn,
      incoming.nameEn,
      leadMember?.nameEn || leadMember?.nameBn
    ),
    nameBn: pickNonPlaceholder(
      base.nameBn,
      incoming.nameBn,
      leadMember?.nameBn || leadMember?.nameEn
    ),
    rankWithDecorations: pickNonPlaceholder(
      base.rankWithDecorations,
      incoming.rankWithDecorations,
      isOfficer
        ? leadMember?.rankEn || leadMember?.rankBn
        : leadMember?.rankBn || leadMember?.rankEn
    ),
    groupMembers: mergedMembers.length > 1 ? mergedMembers : base.groupMembers,
    linkedApplicationIds: linkedIds.length > 0 ? linkedIds : base.linkedApplicationIds,
    paragraphs: mergedParagraphs,
    mlrStatus:
      incoming.mlrStatus && incoming.mlrStatus !== 'none'
        ? incoming.mlrStatus
        : base.mlrStatus,
    mlrEffectiveDate: incoming.mlrEffectiveDate || base.mlrEffectiveDate,
  };
}

/**
 * Consolidate a list of Genform documents so multiple entries with the same Genform No (same year)
 * become a single combined Genform document containing all members in groupMembers.
 */
export function consolidateGenformsBySerial(
  genforms: OfficialGenformDocument[]
): OfficialGenformDocument[] {
  const result: OfficialGenformDocument[] = [];
  const keyToIndex = new Map<string, number>();

  for (const g of genforms) {
    const yr = extractGenformCycleYear(g);
    const key = normalizeGenformSerialKey(g.genformSlNo, yr);
    if (!key) {
      result.push(g);
      continue;
    }
    const existingIdx = keyToIndex.get(key);
    if (existingIdx !== undefined) {
      result[existingIdx] = mergeGenformDocuments(result[existingIdx], g);
    } else {
      keyToIndex.set(key, result.length);
      result.push(g);
    }
  }
  return result;
}

/**
 * Calculate the next automated serial number based on annual cycle (01 Jan - 31 Dec):
 * - Officer: Prefix 'O/' (e.g., O/563, O/564)
 * - Sailor: Prefix 'নৌ/' (e.g., নৌ/৫৪১, নৌ/৫৪২)
 */
export function calculateNextGenformSerial(
  type: 'officer' | 'sailor',
  existingGenforms: OfficialGenformDocument[] = [],
  targetYear: number = new Date().getFullYear()
): { serial: string; prefix: 'O/' | 'নৌ/'; number: number } {
  const extractYearFromString = (raw?: string): number | null => {
    if (!raw) return null;
    const norm = toEnglishDigits(raw).trim();
    const isoMatch = norm.match(/^(\d{4})[-/.]/);
    if (isoMatch) return parseInt(isoMatch[1], 10);
    const dmyMatch = norm.match(/^\d{1,2}[-/.]\d{1,2}[-/.](\d{4})/);
    if (dmyMatch) return parseInt(dmyMatch[1], 10);
    const anyYear = norm.match(/(20\d{2}|19\d{2})/);
    if (anyYear) return parseInt(anyYear[1], 10);
    return null;
  };

  // Strictly filter genforms issued within the same annual cycle year (01 Jan - 31 Dec)
  const currentYearGenforms = existingGenforms.filter((g) => {
    if (typeof g.annualCycleYear === 'number' && !Number.isNaN(g.annualCycleYear)) {
      return g.annualCycleYear === targetYear;
    }
    const signYr = extractYearFromString(g.signDate);
    if (signYr !== null) return signYr === targetYear;
    const pubYr = extractYearFromString(g.publishedAt);
    if (pubYr !== null) return pubYr === targetYear;
    return false;
  });

  if (type === 'officer') {
    // Officer prefix O/ starting at O/1 every 01 January
    const officerForms = currentYearGenforms.filter(
      (g) => g.prefixType === 'O/' || g.genformSlNo.startsWith('O/')
    );

    let maxNum = 0; // Fresh annual baseline so first auto is O/1
    for (const form of officerForms) {
      const match = toEnglishDigits(form.genformSlNo).match(/O\/\s*(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    const nextNum = maxNum + 1;
    return {
      serial: `O/${nextNum}`,
      prefix: 'O/',
      number: nextNum,
    };
  } else {
    // Sailor prefix 'নৌ/' starting at নৌ/১ every 01 January
    const sailorForms = currentYearGenforms.filter(
      (g) =>
        g.prefixType === 'নৌ/' ||
        g.prefixType === 'অ/' ||
        g.genformSlNo.startsWith('নৌ/') ||
        g.genformSlNo.startsWith('অ/')
    );

    let maxNum = 0; // Fresh annual baseline so first auto is নৌ/১
    for (const form of sailorForms) {
      const rawNum = toEnglishDigits(form.genformSlNo);
      const match = rawNum.match(/(?:নৌ|অ)\/\s*(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    const nextNum = maxNum + 1;
    return {
      serial: `নৌ/${toBengaliDigits(nextNum)}`,
      prefix: 'নৌ/',
      number: nextNum,
    };
  }
}

/**
 * Generates an official Genform (বাঃ নৌঃ ২৩৮) document.
 * Language Rule:
 * - Sailor: Bengali (বাংলা)
 * - Officer: English (ইংরেজি)
 */
export function generateGenformFromApplication(
  app: Application,
  customSerial?: string,
  signatoryOverride?: {
    name: string;
    rank: string;
    role: string;
    shipOrBase: string;
    date: string;
    timeType: 'সকাল' | 'বিকাল';
    effectiveDateTime: string;
  },
  existingGenforms: OfficialGenformDocument[] = []
): OfficialGenformDocument {
  const isOfficer = app.applicant.type === 'officer';
  const currentYear = new Date().getFullYear();
  const cycleInfo = getAnnualCycle(currentYear);

  const autoCalculated = calculateNextGenformSerial(
    isOfficer ? 'officer' : 'sailor',
    existingGenforms,
    currentYear
  );

  const slNumber = customSerial || autoCalculated.serial;
  const prefix = isOfficer ? 'O/' : 'নৌ/';

  const paragraphs: string[] = [];
  const todayFormatted = formatDateDMY(new Date(), !isOfficer);

  // BILINGUAL RULE:
  // "নাবিকদের জেনফর্মের ভাষা হবে বাংলা এবং কর্মকর্তাদের ভাষা হবে ইংরেজি।"
  if (!isOfficer) {
    // ==========================================
    // SAILOR GENFORM: STRICTLY BENGALI (বাংলা)
    // ==========================================
    if (app.category === 'transfer') {
      paragraphs.push(
        `নৌসদর পত্র/সিগন্যাল স্মারক নং ${toBengaliDigits(app.details.nhqLetterRef || '২৩.০২.২৬২৬.১০১.২৬.১০৫')} অনুযায়ী ${app.details.targetUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক'}-এ যোগদানের নিমিত্তে গমন করিলেন।`
      );
      if (app.details.familyAccompanying) {
        paragraphs.push(`পরিবারে ${app.details.familyAccompanying} অন্তর্ভুক্ত হইয়া গমন করিলেন।`);
      } else {
        paragraphs.push('পরিবারে স্ত্রী-০১ ও সন্তানসহ গমন করিলেন।');
      }
      paragraphs.push('নিজ ও পরিবারের জন্য অগ্রিম নগদ ভ্রমণভাতা (TA/DA) পরিশোধিত হইল এবং ফরম "ই" জারি করা হইল।');
      paragraphs.push('বর্তমান পদে চার্জ পে ও মেসিং ভাতা বন্ধ করা হইল।');
      paragraphs.push(
        app.details.accommodationStatus
          ? `${app.details.accommodationStatus}।`
          : 'গন্তব্য ঘাঁটিতে সরকারি পারিবারিক বাসস্থান পরবর্তীতে সমর্পণ করা হইবে।'
      );
    } else if (app.category === 'temporary_transfer') {
      paragraphs.push(
        `নৌসদর পত্র/সিগন্যাল স্মারক নং ${toBengaliDigits(app.details.nhqLetterRef || '২৩.০২.২৬২৬.১০১.২৬.১০৫')} মোতাবেক ${toBengaliDigits(app.details.tadDurationDays || 30)} দিনের জন্য ${app.details.targetUnitBn || 'বাঃ নৌঃ জাঃ সমুদ্র জয়'}-এ অস্থায়ী কর্তব্যে (TAD) গমন করিলেন।`
      );
      paragraphs.push('যাতায়াত ব্যয় বাবদ অগ্রিম নগদ ভ্রমণ ও দৈনিক ভাতা পরিশোধিত হইল এবং ফরম "ই" জারি করা হইল।');
      paragraphs.push('অস্থায়ী কর্তব্যের মেয়াদকালীন মেসিং ভাতা প্রযোজ্য বিধি অনুযায়ী নির্ধারিত হইবে।');
      paragraphs.push(`কর্তব্যের উদ্দেশ্য: ${app.details.transferReason || 'অপারেশনাল ও নৌ মহড়া দায়িত্ব পালন'}।`);
    } else if (app.category === 'leave') {
      const days = app.details.leaveDays || 15;
      const leaveType = app.details.leaveTypeBn || 'সুবিধাজনক ছুটি (PL)';
      paragraphs.push(
        `${formatDateDMY(app.details.startDate, true)} হতে ${formatDateDMY(app.details.endDate, true)} তারিখ পর্যন্ত মোট ${toBengaliDigits(days)} দিনের ${leaveType} ও স্টেশন ত্যাগের অনুমতি মঞ্জুর করা হইল।`
      );
      if (app.details.leaveAddress) {
        paragraphs.push(`ছুটিকালীন অবস্থান ঠিকানা: ${app.details.leaveAddress}।`);
      }
      if (app.details.relievingOfficer) {
        paragraphs.push(`অনুপস্থিতিকালীন দায়িত্ব পালন করিবেন: ${app.details.relievingOfficer}।`);
      }
      paragraphs.push('ছুটির মেয়াদকালীন মেসিং ভাতা বন্ধ থাকিবে।');
      paragraphs.push('নৌসদর/প্রশাসনিক কর্তৃপক্ষ স্মারক নং ২৩.০২.১২৬৭.০৪২.২৬.৮৯ অনুযায়ী অনুমোদিত।');
    } else if (app.category === 'marriage') {
      const spouse = app.details.spouseNameBn || 'তাহমিনা আক্তার';
      paragraphs.push(
        `নৌসদর দপ্তরের অনুমোদনক্রমে মিস ${spouse}, পিতা: ${app.details.spouseFatherName || 'মো. রফিকুল ইসলাম'}, বাংলাদেশী নাগরিক-এর সাথে বিবাহ বন্ধনে আবদ্ধ হইয়াছেন।`
      );
      paragraphs.push(`বিবাহের তারিখ: ${formatDateDMY(app.details.marriageDate, true)}। বিবাহোত্তর নাম সার্ভিস রেকর্ডে বেগম ${spouse} হিসেবে নথিভুক্ত করা হইল।`);
      paragraphs.push('বিবাহ ভাতা মঞ্জুর করা হইল এবং পারিবারিক বাসস্থান ও রেশন সুবিধার জন্য যোগ্য বিবেচিত হইলেন।');
      paragraphs.push('সার্ভিস রেকর্ড বুক ও বাঃ নৌঃ ১২ ফরম যথাযথভাবে হালনাগাদ করা হইল।');
    } else if (app.category === 'education') {
      const genderLabel = app.details.childGender ? ` (${app.details.childGender})` : '';
      const childBilingual = app.details.childName
        ? `${app.details.childName}${app.details.childNameEn ? ` (${app.details.childNameEn})` : ''}`
        : app.details.childNameEn || 'তাহসিন';
      paragraphs.push(
        `সন্তান ${childBilingual}${genderLabel}, জন্ম তারিখ: ${formatDateDMY(app.details.childDob, true)}, শ্রেণী: ${app.details.classOrGrade || 'চতুর্থ শ্রেণী'}, শিক্ষা প্রতিষ্ঠান: ${app.details.institutionName || 'বিএন স্কুল অ্যান্ড কলেজ'}-এর অনুকূলে শিক্ষা সহায়ক ভাতা (CEA) মঞ্জুর করা হইল।`
      );
      paragraphs.push('অনুমোদিত সরকারি হারে মাসিক শিক্ষা ভাতা সিএমএ (নৌ) কর্তৃক সংশ্লিষ্ট বেতন হিসাবে সমন্বয় করা হইবে।');
    } else if (app.category === 'retirement') {
      paragraphs.push(
        `${formatDateDMY(app.details.lprStartDate, true)} হতে ${formatDateDMY(app.details.finalRetirementDate, true)} তারিখ পর্যন্ত মোট ৩৬৫ দিনের অবসর প্রস্তুতিমূলক ছুটি (LPR) মঞ্জুর করা হইল।`
      );
      paragraphs.push(`মোট চাকুরিকাল: ${toBengaliDigits(app.details.serviceLengthYears || 28)} বছর। ছুটি সমাপনান্তে পেনশন এস্টাব্লিশমেন্টে স্থানান্তর করা হইবে।`);
      paragraphs.push('নিজ ও পরিবারের জন্য চূড়ান্ত অবসর ভ্রমণভাতা (Retirement TA) প্রাপ্য হইবেন।');
      paragraphs.push('সরকারি সকল দেনা-পাওনা ও বাসস্থান সংক্রান্ত অনাপত্তি সম্পন্ন করা হইল।');
    } else if (app.category === 'ta_da') {
      const td = app.details.taDa;
      paragraphs.push(
        `বা সে ফ গ - ১৭১৫ অনুযায়ী ${td?.dutyType || 'অস্থায়ী'} সামরিক কার্যে ভ্রমণ ও দৈনিক ভাতা (TA/DA) দাবি বাবদ মোট ${toBengaliDigits(td?.grossTotalAmount || 0)} টাকা (নিট প্রদেয় ${toBengaliDigits(td?.netPayableAmount || 0)} টাকা) মঞ্জুর ও নিরীক্ষার নিমিত্তে প্রেরিত হইল।`
      );
      paragraphs.push(
        `যৌথ বাহিনী বেতন নির্দেশিকা ০১/২০২৬ (জেএসআই ০১/২০২৬) গ্রেড-${toBengaliDigits(td?.payGradeNum || app.applicant.payGradeNum || 14)} অনুযায়ী প্রযোজ্য সরকারি হারে ভাতা পরিশোধযোগ্য।`
      );
    } else if (app.details.otherCategoryType?.includes('সন্তানের নাম') && (app.details.childName || app.details.childNameEn)) {
      const relationBn = app.details.childGender?.includes('মেয়ে') ? 'কন্যা' : 'পুত্র';
      const childBilingual = app.details.childName
        ? `${app.details.childName}${app.details.childNameEn ? ` (${app.details.childNameEn})` : ''}`
        : app.details.childNameEn || '';
      paragraphs.push(
        `${relationBn} সন্তান ${childBilingual} (লিঙ্গ: ${app.details.childGender || 'ছেলে (Son)'}, জন্ম তারিখ: ${formatDateDMY(app.details.childDob, true)})-এর নাম সার্ভিস রেকর্ডে ও বাঃ নৌঃ ১২ ফরমে যথাযথভাবে অন্তর্ভুক্ত করা হইল।`
      );
      paragraphs.push('সক্ষম নৌ কর্তৃপক্ষ কর্তৃক যথাযথভাবে অনুমোদিত ও নথিভুক্তির নির্দেশ প্রদান করা হইল।');
    } else {
      // Other applications
      paragraphs.push(`প্রশাসনিক ও কল্যাণমূলক আবেদন মঞ্জুরি: ${app.details.otherSubjectBn || app.titleBn}।`);
      paragraphs.push(`আবেদনের ধরন: ${app.details.otherCategoryType || 'সাধারণ প্রশাসনিক'}।`);
      paragraphs.push('সক্ষম নৌ কর্তৃপক্ষ কর্তৃক যথাযথভাবে অনুমোদিত ও বাস্তবায়নের নির্দেশ প্রদান করা হইল।');
    }
  } else {
    // ==========================================
    // OFFICER GENFORM: STRICTLY ENGLISH (ইংরেজি)
    // ==========================================
    if (app.category === 'transfer') {
      paragraphs.push(
        `Proceeded to join ${app.details.targetUnitEn || app.details.targetUnitBn || 'BNS NIRBHIK'} vide NHQ Letter/Signal ${app.details.nhqLetterRef || '23.02.2626.101.26.105'}.`
      );
      if (app.details.familyAccompanying) {
        paragraphs.push(`Family consisting of ${app.details.familyAccompanying} accompanied.`);
      } else {
        paragraphs.push('Family consisting of wife-01, children O/12 years-01 & below 12 years-01 accompanied.');
      }
      paragraphs.push('Advance Cash TA for self & family paid and form "E" Issued.');
      paragraphs.push('Ceased to draw Charge/Command pay.');
      paragraphs.push('Continue to draw Entertainment/Instructional allowance (as applicable).');
      paragraphs.push(
        app.details.accommodationStatus
          ? `${app.details.accommodationStatus}.`
          : 'Govt. married accommodation at duty station will be vacated later on.'
      );
      paragraphs.push(`NHQ Ltr No.${app.details.nhqLetterRef || '23.02.2626.101.11.003.26.1102'} dt. ${todayFormatted} refers(.)`);
    } else if (app.category === 'temporary_transfer') {
      paragraphs.push(
        `Proceeded on Temporary Duty (TAD) to ${app.details.targetUnitEn || app.details.targetUnitBn || 'BNS SOMUDRA JOY'} for ${app.details.tadDurationDays || 30} days vide NHQ Letter/Signal ${app.details.nhqLetterRef || '23.02.2626.101.26.105'}.`
      );
      paragraphs.push('Advance Cash TA/DA paid and form "E" Issued.');
      paragraphs.push('Ceased to draw MLR/Messing Allowance (as applicable).');
      paragraphs.push(`Purpose of temporary duty: ${app.details.transferReason || 'Operational Exercise / Training Assignment'}.`);
    } else if (app.category === 'leave') {
      const days = app.details.leaveDays || 15;
      const leaveType = app.details.leaveTypeBn?.includes('Privilege')
        ? 'Privilege Leave (PL)'
        : 'Leave';
      paragraphs.push(
        `Granted ${days} days ${leaveType} with permission to leave station from ${formatDateDMY(app.details.startDate)} to ${formatDateDMY(app.details.endDate)}.`
      );
      if (app.details.leaveAddress) {
        paragraphs.push(`Proceeded to: ${app.details.leaveAddress}.`);
      }
      if (app.details.relievingOfficer) {
        paragraphs.push(`${app.details.relievingOfficer} will perform duties during absence.`);
      }
      paragraphs.push('Ceased to draw MLR/Messing allowance for the period of leave.');
      paragraphs.push(`NHQ/Admin Authority Sanction Letter No. 23.02.1267.042.26.89 refers(.)`);
    } else if (app.category === 'marriage') {
      const spouse = app.details.spouseNameEn || 'MST. TAHMINA AKTER';
      paragraphs.push(
        `Granted Naval Headquarters permission to marry Miss ${spouse}, D/O ${app.details.spouseFatherName || 'Md. Rafiqul Islam'}, a Bangladeshi National.`
      );
      paragraphs.push(`Marriage solemnized on ${formatDateDMY(app.details.marriageDate)}.`);
      paragraphs.push(`The Name after Marriage duly recorded as Mrs. ${spouse}.`);
      paragraphs.push('Completed required age and qualifying naval service.');
      paragraphs.push('Entitled to draw married rates of pay and allowance and eligible for married accommodation.');
      paragraphs.push('Service record sheet and Form BN-12 updated accordingly.');
    } else if (app.category === 'education') {
      const genderEn = app.details.childGender?.includes('মেয়ে') ? 'Daughter' : app.details.childGender ? 'Son' : '';
      const childEnDisplay = app.details.childNameEn || app.details.childName || 'Master Tahsin';
      paragraphs.push(
        `Sanctioned Children Education Allowance (CEA) in respect of child ${childEnDisplay}${genderEn ? ` (${genderEn})` : ''}, Date of Birth: ${formatDateDMY(app.details.childDob)}.`
      );
      paragraphs.push(
        `Student of ${app.details.classOrGrade || 'Class-VI'}, ${app.details.institutionName || 'BNS Shaheen College'}, Academic Session 2026.`
      );
      paragraphs.push('Monthly allowance authorized at approved government rate with effect from 01/01/2026.');
      paragraphs.push('Controller of Military Accounts (Navy) CMA(N) to audit and credit to individual pay account.');
    } else if (app.category === 'retirement') {
      paragraphs.push(
        `Proceeded on 365 days Leave Preparatory to Retirement (LPR) from ${formatDateDMY(app.details.lprStartDate)} to ${formatDateDMY(app.details.finalRetirementDate)}.`
      );
      paragraphs.push(`Total qualifying naval service rendered: ${app.details.serviceLengthYears || 28} years.`);
      paragraphs.push('On expiry of leave will be struck off strength & transferred to pension establishment.');
      paragraphs.push('Entitled to draw final retirement TA for Self and family to home district.');
      paragraphs.push('All government stores, accommodation and non-effective clearances completed.');
    } else if (app.category === 'ta_da') {
      const td = app.details.taDa;
      paragraphs.push(
        `Submitted Travelling & Daily Allowance (TA/DA) Claim Form BN-1715 (${td?.dutyType === 'স্থায়ী' ? 'Permanent Transfer' : 'Temporary Duty'}) amounting to Gross BDT ${td?.grossTotalAmount || 0} (Net Payable BDT ${td?.netPayableAmount || 0}).`
      );
      paragraphs.push(
        `Sanctioned as per JSI 01/2026 & Ministry of Finance TA/DA Rules (Pay Grade-${td?.payGradeNum || app.applicant.payGradeNum || 9}) for audit and disbursement.`
      );
    } else if (app.details.otherCategoryType?.includes('সন্তানের নাম') && (app.details.childName || app.details.childNameEn)) {
      const genderEn = app.details.childGender?.includes('মেয়ে') ? 'Daughter' : 'Son';
      const childEnDisplay = app.details.childNameEn || app.details.childName || '';
      paragraphs.push(
        `Inclusion of child ${childEnDisplay} (${genderEn}), Date of Birth: ${formatDateDMY(app.details.childDob)}, duly recorded in naval service record and Form BN-12.`
      );
      paragraphs.push('Promulgated with approval of Competent Naval Authority.');
    } else {
      paragraphs.push(`Administrative & Welfare Sanction: ${app.details.otherSubjectEn || app.details.otherSubjectBn || app.titleEn}.`);
      paragraphs.push(`Category: ${app.details.otherCategoryType || 'General Administrative'}.`);
      paragraphs.push('Promulgated with approval of Competent Naval Authority.');
    }
  }

  const defaultEffective = formatDateDMY(
    app.details.preferredDate || app.details.startDate || new Date(),
    !isOfficer
  );

  const defaultSign = {
    name: 'M S R SAID',
    rank: isOfficer ? 'S Lt BN' : 'সাব লেফটেন্যান্ট বিএন',
    role: isOfficer ? 'for Commanding Officer' : 'পক্ষে কমান্ডিং অফিসার',
    shipOrBase: isOfficer ? 'BNS NIRBHIK' : 'বাঃ নৌঃ জাঃ নির্ভীক',
    date: todayFormatted,
    timeType: 'বিকাল' as const,
    effectiveDateTime: `${isOfficer ? 'PM' : 'বিকাল'} ${defaultEffective}`,
  };

  const sign = signatoryOverride || defaultSign;

  const categoryLabelsBn: Record<string, string> = {
    transfer: 'স্থায়ী বদলি ও পদায়ন আদেশ',
    temporary_transfer: 'অস্থায়ী বদলি (TAD) আদেশ',
    leave: 'ছুটি মঞ্জুরি ও স্টেশন ত্যাগ আদেশ',
    ta_da: 'ভ্রমণ ভাতা ও দৈনিক ভাতা (বা সে ফ গ - ১৭১৫) মঞ্জুরি',
    marriage: 'বিবাহ ভাতার আবেদন ও নথিভুক্তিকরণ প্রজ্ঞাপন',
    education: 'শিক্ষা সহায়ক ভাতা মঞ্জুরি (CEA Sanction)',
    retirement: 'অবসর প্রস্তুতিমূলক ছুটি (LPR) ও পেনশন আদেশ',
    clothing: 'সরকারি ক্লোথিং আইটেম পরিবর্তন আদেশ',
    other: 'অন্যান্য প্রশাসনিক ও কল্যাণ আদেশ',
  };

  return {
    id: `genform_${Date.now()}`,
    formNoBn: 'বাঃ নৌঃ - ২৩৮',
    formRefBn: 'এফ (পিএ)-২৩',
    pNo: app.applicant.pNo,
    nameEn: app.applicant.nameEn.toUpperCase(),
    nameBn: app.applicant.nameBn,
    genformSlNo: slNumber,
    prefixType: prefix,
    rankWithDecorations: isOfficer
      ? `${app.applicant.rankEn}, BN`
      : `${app.applicant.rankBn}`,
    paragraphs,
    timeType: sign.timeType,
    effectiveDateTime: sign.effectiveDateTime,
    signatoryName: sign.name,
    signatoryRank: sign.rank,
    signatoryRole: sign.role,
    shipOrBaseBn: sign.shipOrBase,
    signDate: sign.date,
    annualCycle: isOfficer ? cycleInfo.cycleEn : cycleInfo.cycleBn,
    annualCycleYear: cycleInfo.year,
    applicationId: app.id,
    linkedApplicationIds: [app.id],
    groupMembers: [
      {
        pNo: app.applicant.pNo,
        nameBn: app.applicant.nameBn || app.applicant.nameEn || '',
        nameEn: app.applicant.nameEn || app.applicant.nameBn || '',
        rankBn: app.applicant.rankBn || app.applicant.rankEn || '',
        rankEn: app.applicant.rankEn || app.applicant.rankBn || '',
        applicationId: app.id,
      },
    ],
    category: app.category,
    categoryTitleBn: categoryLabelsBn[app.category] || 'সাধারণ তথ্য আদেশ',
    publishedAt: formatDateDMY(new Date()),
  };
}
