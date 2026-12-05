import {
  Application,
  OfficialGenformDocument,
  RankType,
  UserRoleProfile,
} from '../types/navy';
import { matchesGenformApplicant } from './genformGenerator';

export interface MlrEligibilityResult {
  eligible: boolean;
  residenceType: 'inside' | 'outside';
  dutyPostingType: 'ship' | 'base';
  reasonBn: string;
  reasonEn: string;
}

export interface MlrPeriodEntry {
  id: string;
  gxsNoDate: string; // e.g., "3108 Dt 09.08.26"
  fromAm: string;    // e.g., "01.09.26"
  toPm: string;      // e.g., "14.09.26"
  days: number;      // e.g., 14
}

export interface MlrMemberRow {
  id: string;
  pNo: string;
  name: string;
  rank: string;
  type: RankType;
  periods: MlrPeriodEntry[];
  totalLeave: string;   // e.g., "15 Days RL" or "-"
  tjraGxsNoDate: string;
  tjraFromAm: string;
  tjraToPm: string;
  tjraStation: string;
  tjraDays: string;
  lraDays: string;
  remarks: string;
}

export const MONTH_SHORT_EN = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

export const MONTH_FULL_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

/**
 * Infer ship vs shore base from baseUnitBn if dutyPostingType is not explicitly saved
 */
export function resolveDutyPostingType(
  dutyPostingType?: 'ship' | 'base',
  baseUnitBn?: string
): 'ship' | 'base' {
  if (dutyPostingType === 'ship' || dutyPostingType === 'base') {
    return dutyPostingType;
  }
  const unit = (baseUnitBn || '').toUpperCase();
  const shipIndicators = [
    'F15', 'F16', 'F17', 'F19', 'F25', 'F28', 'F29', 'F35', 'F36',
    'F111', 'F112', 'F113', 'F114', 'S161', 'S162',
    'P314', 'P811', 'P812', 'P813', 'P814', 'P815', 'P911', 'P912', 'P914',
    'SUBMARINE', 'FRIGATE', 'CORVETTE', 'বঙ্গবন্ধু', 'সমুদ্র জয়', 'সমুদ্র অভিযান',
    'উবাইদাহ', 'আলী হায়দার', 'ওমর ফারুক', 'আবু বকর', 'ওসমান', 'স্বাধীনতা',
    'প্রত্যয়', 'সংগ্রাম', 'প্রত্যাশা', 'বিজয়', 'ধলেশ্বরী', 'নবযাত্রা', 'জয়যাত্রা',
    'মধুমতী', 'দুরন্ত', 'অতন্দ্র', 'দুর্জয়', 'দুর্গম', 'নিশান', 'তিস্তা', 'গোমতী', 'কর্ণফুলী',
  ];
  if (shipIndicators.some((kw) => unit.includes(kw.toUpperCase()))) {
    return 'ship';
  }
  return 'base';
}

export function resolveResidenceType(residenceType?: 'inside' | 'outside'): 'inside' | 'outside' {
  return residenceType === 'outside' ? 'outside' : 'inside';
}

export function getResidenceLabelBn(residenceType?: 'inside' | 'outside'): string {
  return resolveResidenceType(residenceType) === 'outside'
    ? 'বাহিরে বসবাসকারী (Outside Living)'
    : 'ভিতরে বসবাসকারী (Inside Living)';
}

export function getDutyPostingLabelBn(
  dutyPostingType?: 'ship' | 'base',
  baseUnitBn?: string
): string {
  return resolveDutyPostingType(dutyPostingType, baseUnitBn) === 'ship'
    ? 'জাহাজে কর্মরত (Serving on Ship)'
    : 'ঘাঁটিতে কর্মরত (Serving at Base)';
}

/**
 * Evaluate MLR (Messing & Living Ration) Entitlement Rule:
 * - ভিতরে বসবাসকারী হলে MLR পাবে না।
 * - বাহিরে বসবাসকারী কর্মকর্তা জাহাজে কর্মরত থাকলে MLR পাবে, ঘাঁটিতে থাকলে পাবে না।
 * - বাহিরে বসবাসকারী সকল নাবিক জাহাজ/ঘাঁটি যেখানেই থাকুক MLR পাবেন।
 */
export function evaluateMlrEligibility(person: {
  type: RankType;
  residenceType?: 'inside' | 'outside';
  dutyPostingType?: 'ship' | 'base';
  baseUnitBn?: string;
}): MlrEligibilityResult {
  const residenceType = resolveResidenceType(person.residenceType);
  const dutyPostingType = resolveDutyPostingType(person.dutyPostingType, person.baseUnitBn);

  if (residenceType !== 'outside') {
    return {
      eligible: false,
      residenceType,
      dutyPostingType,
      reasonBn: 'ভিতরে বসবাসকারী — রসদ ভাতা (MLR) প্রযোজ্য নয়',
      reasonEn: 'Living Inside — Not entitled to MLR',
    };
  }

  if (person.type === 'sailor') {
    return {
      eligible: true,
      residenceType,
      dutyPostingType,
      reasonBn: `বাহিরে বসবাসকারী নাবিক (${dutyPostingType === 'ship' ? 'জাহাজ' : 'ঘাঁটি'}) — MLR প্রাপ্য`,
      reasonEn: 'Out-Living Sailor (Ship/Base) — Entitled to MLR',
    };
  }

  // Officer living outside
  if (dutyPostingType === 'ship') {
    return {
      eligible: true,
      residenceType,
      dutyPostingType,
      reasonBn: 'বাহিরে বসবাসকারী কর্মকর্তা (জাহাজে কর্মরত) — MLR প্রাপ্য',
      reasonEn: 'Out-Living Officer (Serving on Ship) — Entitled to MLR',
    };
  }

  return {
    eligible: false,
    residenceType,
    dutyPostingType,
    reasonBn: 'বাহিরে বসবাসকারী কর্মকর্তা (ঘাঁটিতে কর্মরত) — MLR প্রাপ্য নন',
    reasonEn: 'Out-Living Officer (Serving at Base) — Not entitled to MLR',
  };
}

export function toEnglishDigitsStr(str: string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(str || '').replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

export function formatDotDateShort(dateInput: Date | string): string {
  let d: Date;
  if (typeof dateInput === 'string') {
    const clean = toEnglishDigitsStr(dateInput).trim();
    const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (ymd) {
      d = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
    } else {
      const dmy = clean.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
      if (dmy) {
        const yr = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
        d = new Date(yr, Number(dmy[2]) - 1, Number(dmy[1]));
      } else {
        d = new Date(clean);
      }
    }
  } else {
    d = dateInput;
  }

  if (isNaN(d.getTime())) return String(dateInput || '-');
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}.${mm}.${yy}`;
}

export function parseDotOrIsoDate(str: string): Date | null {
  if (!str) return null;
  const clean = toEnglishDigitsStr(str).trim();
  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  }
  const dmy = clean.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (dmy) {
    const yr = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    return new Date(yr, Number(dmy[2]) - 1, Number(dmy[1]));
  }
  const d = new Date(clean);
  return isNaN(d.getTime()) ? null : d;
}

export function calculateInclusiveDays(fromStr: string, toStr: string): number {
  const f = parseDotOrIsoDate(fromStr);
  const t = parseDotOrIsoDate(toStr);
  if (!f || !t) return 0;
  f.setHours(0, 0, 0, 0);
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t.getTime() - f.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 0;
}

export function getDaysInMonth(month1To12: number, year: number): number {
  return new Date(year, month1To12, 0).getDate();
}

export function extractShortLeaveCode(leaveTypeBn?: string): string {
  if (!leaveTypeBn) return 'PL';
  const lower = leaveTypeBn.toLowerCase();
  if (lower.includes('casual') || leaveTypeBn.includes('নৈমিত্তিক') || lower.includes('cl')) return 'CL';
  if (lower.includes('recreation') || leaveTypeBn.includes('বিনোদন') || lower.includes('rl')) return 'RL';
  if (lower.includes('sick') || lower.includes('medical') || leaveTypeBn.includes('চিকিৎসা')) return 'ML';
  return 'PL';
}

function isMlrGrantedGenform(g: OfficialGenformDocument): boolean {
  if (g.mlrStatus === 'granted') return true;
  return (g.paragraphs || []).some(
    (p) =>
      p.includes('রসদ ভাতা (MLR) প্রদান') ||
      p.includes('রসদ ভাতা (MLR) মঞ্জুর') ||
      p.includes('রসদ ভাতা মঞ্জুর') ||
      p.toLowerCase().includes('granted/restored') ||
      p.toLowerCase().includes('entitled to draw mlr') ||
      p.toLowerCase().includes('granted mlr')
  );
}

function isMlrCancelledGenform(g: OfficialGenformDocument): boolean {
  if (g.mlrStatus === 'cancelled') return true;
  return (g.paragraphs || []).some(
    (p) =>
      p.includes('রসদ ভাতা (MLR) বাতিল') ||
      p.includes('রসদ ভাতা বাতিল') ||
      p.toLowerCase().includes('cancelled/stopped') ||
      p.toLowerCase().includes('ceased to draw mlr') ||
      p.toLowerCase().includes('cancelled mlr')
  );
}

function isLeaveGenform(g: OfficialGenformDocument): boolean {
  if (g.category === 'leave') return true;
  if (g.categoryTitleBn?.includes('ছুটি')) return true;
  if (isMlrGrantedGenform(g) || isMlrCancelledGenform(g)) return false;
  return (g.paragraphs || []).some(
    (p) =>
      p.includes('সুবিধাজনক ছুটি') ||
      p.includes('নৈমিত্তিক ছুটি') ||
      p.includes('বিনোদন ছুটি') ||
      /\b(?:leave|pl|cl|rl)\b/i.test(p)
  );
}

function extractFirstDateFromText(text: string): Date | null {
  const clean = toEnglishDigitsStr(text);
  const isoMatch = clean.match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
  if (isoMatch) return parseDotOrIsoDate(isoMatch[1]);
  const dmyMatch = clean.match(/\b(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/);
  if (dmyMatch) return parseDotOrIsoDate(dmyMatch[1]);
  return null;
}

function extractAllDatesFromText(text: string): Date[] {
  const clean = toEnglishDigitsStr(text);
  const matches = clean.match(/\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/g) || [];
  const dates: Date[] = [];
  for (const m of matches) {
    const parsed = parseDotOrIsoDate(m);
    if (parsed) {
      parsed.setHours(0, 0, 0, 0);
      dates.push(parsed);
    }
  }
  return dates;
}

/**
 * Automatically build monthly MLR, TJRA & LRA list rows strictly driven by
 * Official Genforms (MLR grant/cancel + Leave Genforms) & Approved Leave Applications.
 *
 * STRICT RULES:
 * 1. No member receives MLR days unless an official MLR Granted Genform has been issued for them.
 * 2. No TJRA/LRA is granted in advance — TJRA/LRA appears ONLY in the month in which the leave ends.
 */
export function buildMonthlyMlrRows(
  accounts: UserRoleProfile[],
  genforms: OfficialGenformDocument[],
  applications: Application[],
  month: number, // 1..12
  year: number,
  rankFilter: 'all' | 'officer' | 'sailor' = 'all',
  onlyEligible: boolean = true,
  referenceDate: Date = new Date()
): MlrMemberRow[] {
  const daysInMonth = getDaysInMonth(month, year);
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month - 1, daysInMonth);
  monthStart.setHours(0, 0, 0, 0);
  monthEnd.setHours(0, 0, 0, 0);

  const refNow = new Date(referenceDate);
  refNow.setHours(0, 0, 0, 0);

  // STRICT RULE: Never display advance MLR/TJRA/LRA before days have elapsed.
  // - Future month: 0 elapsed days.
  // - Current ongoing month: capped strictly at today (refNow).
  // - Completed past month: full month up to monthEnd.
  const isFutureMonth = monthStart > refNow;
  const effectiveCeiling = isFutureMonth
    ? new Date(monthStart.getTime() - 86400000)
    : refNow < monthEnd
    ? refNow
    : monthEnd;
  const effectiveEndDay = isFutureMonth ? 0 : effectiveCeiling.getDate();

  // ONLY applicant officers & sailors (never DO, ADO, CO, XO, RO, Admin)
  const applicantAccounts = accounts.filter((acc) => {
    const isAppRole = acc.role === 'applicant_officer' || acc.role === 'applicant_sailor';
    if (!isAppRole) return false;
    if (rankFilter !== 'all' && acc.type !== rankFilter) return false;
    return true;
  });

  const rowsWithFlags = applicantAccounts.map((acc) => {
    const pNoLower = acc.pNo.toLowerCase();
    const memberGenforms = genforms.filter((g) =>
      matchesGenformApplicant(g, acc.pNo, acc.nameBn, acc.nameEn)
    );

    // ------------------------------------------------------------------
    // 1. Chronological MLR Genform Events (Granted vs Cancelled)
    // ------------------------------------------------------------------
    type MlrEvent = {
      action: 'granted' | 'cancelled';
      effDate: Date;
      isPm: boolean;
      publishedTs: number;
      gxsRef: string;
      slNo: string;
    };

    const mlrEvents: MlrEvent[] = [];
    for (const g of memberGenforms) {
      const granted = isMlrGrantedGenform(g);
      const cancelled = isMlrCancelledGenform(g);
      if (!granted && !cancelled) continue;

      const action: 'granted' | 'cancelled' =
        cancelled && g.mlrStatus === 'cancelled'
          ? 'cancelled'
          : granted
          ? 'granted'
          : 'cancelled';

      const eff =
        parseDotOrIsoDate(g.mlrEffectiveDate || '') ||
        extractFirstDateFromText(g.paragraphs.join(' ')) ||
        extractFirstDateFromText(g.effectiveDateTime || '') ||
        parseDotOrIsoDate(g.signDate);

      if (!eff) continue;
      eff.setHours(0, 0, 0, 0);

      const isPm =
        g.timeType === 'বিকাল' ||
        (g.effectiveDateTime || '').toUpperCase().includes('PM') ||
        g.paragraphs.some((p) => p.includes('(PM)') || p.includes('(বিকাল)'));

      mlrEvents.push({
        action,
        effDate: eff,
        isPm,
        publishedTs: g.publishedAt ? new Date(g.publishedAt).getTime() || 0 : 0,
        gxsRef: `${g.genformSlNo} Dt ${formatDotDateShort(g.signDate)}`,
        slNo: g.genformSlNo,
      });
    }

    mlrEvents.sort((a, b) => {
      const diff = a.effDate.getTime() - b.effDate.getTime();
      if (diff !== 0) return diff;
      return a.publishedTs - b.publishedTs;
    });

    const preMonthEvents = mlrEvents.filter((ev) => ev.effDate < monthStart);
    const inMonthEvents = isFutureMonth
      ? []
      : mlrEvents.filter(
          (ev) => ev.effDate >= monthStart && ev.effDate <= effectiveCeiling
        );

    const latestGeneralGxsRef = memberGenforms[0]
      ? `${memberGenforms[0].genformSlNo} Dt ${formatDotDateShort(memberGenforms[0].signDate)}`
      : '-';

    const dayMask = new Array<boolean>(daysInMonth).fill(false);
    const dayGxsOwner = new Array<string>(daysInMonth).fill(latestGeneralGxsRef);

    // STRICT RULE: Baseline MLR is ALWAYS false unless explicitly GRANTED via Genform before this month!
    let baselineActive = false;
    let baselineGxs = latestGeneralGxsRef;
    let remarksText = '-';

    if (!isFutureMonth && preMonthEvents.length > 0) {
      const lastPre = preMonthEvents[preMonthEvents.length - 1];
      baselineActive = lastPre.action === 'granted';
      baselineGxs = lastPre.gxsRef;
      if (!baselineActive) {
        remarksText = `MLR Cancelled (${lastPre.slNo})`;
      }
    }

    if (baselineActive && effectiveEndDay > 0) {
      for (let d = 1; d <= effectiveEndDay; d++) {
        dayMask[d - 1] = true;
        dayGxsOwner[d - 1] = baselineGxs;
      }
    }

    // Apply each elapsed in-month MLR Grant / Cancel Genform chronologically (never past effectiveEndDay)
    for (const ev of inMonthEvents) {
      const effDay = ev.effDate.getDate();
      if (ev.action === 'granted') {
        const startDay = ev.isPm ? effDay + 1 : effDay;
        for (let d = Math.max(1, startDay); d <= effectiveEndDay; d++) {
          dayMask[d - 1] = true;
          dayGxsOwner[d - 1] = ev.gxsRef;
        }
        if (remarksText.startsWith('MLR Cancelled')) {
          remarksText = '-';
        }
      } else {
        // Cancelled: if PM on day d, day d itself still counts -> cancel starts d + 1; if AM on day d, cancel starts d
        const stopFromDay = ev.isPm ? effDay + 1 : effDay;
        for (let d = Math.max(1, stopFromDay); d <= effectiveEndDay; d++) {
          dayMask[d - 1] = false;
        }
        remarksText = `MLR Cancelled (${ev.slNo})`;
      }
    }

    const hadMlrActivityInMonth =
      !isFutureMonth &&
      effectiveEndDay > 0 &&
      (baselineActive || inMonthEvents.some((e) => e.action === 'granted'));

    // ------------------------------------------------------------------
    // 2. Genform-Driven Leave / TJRA / LRA Extraction for Selected Month
    //    RULE: TJRA/LRA ONLY granted in the month where lv.endDate falls!
    // ------------------------------------------------------------------
    interface LeaveRecordItem {
      startDate: Date;
      endDate: Date;
      totalLeaveDays: number;
      leaveCode: string;
      gxsNoDate: string;
      station: string;
      stationLeaving: boolean;
    }

    const leaveItems: LeaveRecordItem[] = [];
    const coveredAppIds = new Set<string>();

    // First process all promulgated Leave Genforms for this member
    for (const g of memberGenforms) {
      if (!isLeaveGenform(g)) continue;
      const linkedApp = applications.find(
        (a) => a.id === g.applicationId || a.generatedGenform?.id === g.id
      );
      if (linkedApp) coveredAppIds.add(linkedApp.id);

      let sDate = linkedApp?.details.startDate ? parseDotOrIsoDate(linkedApp.details.startDate) : null;
      let eDate = linkedApp?.details.endDate ? parseDotOrIsoDate(linkedApp.details.endDate) : null;

      if (!sDate || !eDate) {
        const parsedDates = extractAllDatesFromText(g.paragraphs.join(' '));
        if (parsedDates.length >= 2) {
          sDate = parsedDates[0];
          eDate = parsedDates[1];
        } else if (parsedDates.length === 1) {
          sDate = parsedDates[0];
          eDate = parsedDates[0];
        }
      }

      if (!sDate || !eDate) continue;
      sDate.setHours(0, 0, 0, 0);
      eDate.setHours(0, 0, 0, 0);

      const joinedParas = g.paragraphs.join(' ');
      const daysMatch = toEnglishDigitsStr(joinedParas).match(/(\d+)\s*(?:days?|দিন)/i);
      const calcDays =
        Math.round((eDate.getTime() - sDate.getTime()) / 86400000) + 1;
      const totalLeaveDays =
        linkedApp?.details.leaveDays ||
        (daysMatch ? parseInt(daysMatch[1], 10) : Math.max(1, calcDays));

      const leaveCode = extractShortLeaveCode(
        linkedApp?.details.leaveTypeBn || joinedParas
      );

      let station = 'Home Station';
      if (linkedApp?.details.leaveAddress) {
        const parts = linkedApp.details.leaveAddress.split(',');
        station = parts[parts.length - 1]?.trim() || linkedApp.details.leaveAddress;
      } else {
        const stMatch = joinedParas.match(/(?:station|ঠিকানা|স্থানে)[:\s-]*([A-Za-z\u0980-\u09FF\s]+?)(?:[.,\n]|$)/i);
        if (stMatch && stMatch[1]) station = stMatch[1].trim();
      }

      leaveItems.push({
        startDate: sDate,
        endDate: eDate,
        totalLeaveDays,
        leaveCode,
        gxsNoDate: `${g.genformSlNo} Dt ${formatDotDateShort(g.signDate)}`,
        station,
        stationLeaving: linkedApp ? linkedApp.details.stationLeavingPermitted !== false : true,
      });
    }

    // Fallback: include approved/promulgated Leave Applications whose Genform wasn't captured above
    const leaveApps = applications.filter(
      (app) =>
        app.applicant.pNo.toLowerCase() === pNoLower &&
        app.category === 'leave' &&
        (app.status === 'approved' || app.status === 'promulgated') &&
        !coveredAppIds.has(app.id) &&
        app.details.startDate &&
        app.details.endDate
    );

    for (const lApp of leaveApps) {
      const sDate = parseDotOrIsoDate(lApp.details.startDate || '');
      const eDate = parseDotOrIsoDate(lApp.details.endDate || '');
      if (!sDate || !eDate) continue;
      sDate.setHours(0, 0, 0, 0);
      eDate.setHours(0, 0, 0, 0);

      const leaveDaysCount =
        lApp.details.leaveDays ||
        calculateInclusiveDays(lApp.details.startDate || '', lApp.details.endDate || '');
      const leaveCode = extractShortLeaveCode(lApp.details.leaveTypeBn);
      const linkedGf = lApp.generatedGenform;
      const addrParts = (lApp.details.leaveAddress || '').split(',');
      const station = addrParts[addrParts.length - 1]?.trim() || lApp.details.leaveAddress || 'Home Station';

      leaveItems.push({
        startDate: sDate,
        endDate: eDate,
        totalLeaveDays: leaveDaysCount,
        leaveCode,
        gxsNoDate: linkedGf
          ? `${linkedGf.genformSlNo} Dt ${formatDotDateShort(linkedGf.signDate)}`
          : `App Dt ${formatDotDateShort(lApp.submissionDate)}`,
        station,
        stationLeaving: lApp.details.stationLeavingPermitted !== false,
      });
    }

    let totalLeaveText = '-';
    let tjraGxsNoDate = '-';
    let tjraFromAm = '-';
    let tjraToPm = '-';
    let tjraStation = '-';
    let tjraDays = '-';
    let lraDays = '-';

    let matchedLeaveOverlap = false;
    let hasCompletedLeaveInMonth = false;
    let sumCompletedLeaveDays = 0;
    let sumCompletedTransit = 0;
    let sumCompletedLra = 0;

    for (const lv of leaveItems) {
      const overlapsElapsedWindow =
        !isFutureMonth && lv.endDate >= monthStart && lv.startDate <= effectiveCeiling;
      if (!overlapsElapsedWindow) continue;

      matchedLeaveOverlap = true;
      // Deduct leave days from MLR availability up to effectiveEndDay (never future advance days)
      for (let dayNum = 1; dayNum <= effectiveEndDay; dayNum++) {
        const cur = new Date(year, month - 1, dayNum);
        if (cur >= lv.startDate && cur <= lv.endDate) {
          dayMask[dayNum - 1] = false;
        }
      }

      // STRICT RULE: TJRA / LRA can ONLY be shown once the leave end date has elapsed (lv.endDate <= effectiveCeiling)!
      const isLeaveCompletedUpToCeiling =
        lv.endDate >= monthStart && lv.endDate <= effectiveCeiling;

      if (isLeaveCompletedUpToCeiling) {
        hasCompletedLeaveInMonth = true;
        const leaveLabel = `${String(lv.totalLeaveDays).padStart(2, '0')} Days ${lv.leaveCode}`;
        totalLeaveText = leaveLabel;
        if (remarksText === '-' || remarksText.startsWith('On Leave')) {
          remarksText = leaveLabel;
        }

        tjraGxsNoDate = lv.gxsNoDate;
        tjraFromAm = formatDotDateShort(lv.startDate);
        tjraToPm = formatDotDateShort(lv.endDate);
        tjraStation = lv.station;

        const transit = lv.stationLeaving
          ? Math.min(4, Math.max(0, lv.totalLeaveDays - 1))
          : 0;
        const lra = Math.max(0, lv.totalLeaveDays - transit);

        sumCompletedLeaveDays += lv.totalLeaveDays;
        sumCompletedTransit += transit;
        sumCompletedLra += lra;

        tjraDays = String(sumCompletedTransit).padStart(2, '0');
        lraDays = String(sumCompletedLra).padStart(2, '0');
        if (sumCompletedLeaveDays > lv.totalLeaveDays) {
          totalLeaveText = `${String(sumCompletedLeaveDays).padStart(2, '0')} Days ${lv.leaveCode}`;
        }
      } else {
        // Leave has not ended yet (future endDate) — NO advance TJRA/LRA allowed!
        if (remarksText === '-') {
          remarksText = `On Leave (Ends ${formatDotDateShort(lv.endDate)})`;
        }
      }
    }

    // ------------------------------------------------------------------
    // 3. Apply ServiceStatus Deductions if marked Absent / Leave / Hospital / AWOL / Custody
    //    (Never grants advance TJRA/LRA without a completed Leave Genform/App!)
    // ------------------------------------------------------------------
    const st = acc.serviceStatus || 'present';
    if (!isFutureMonth && st !== 'present' && !matchedLeaveOverlap) {
      const incDate = parseDotOrIsoDate(acc.statusIncidentDate || '');
      if (incDate && incDate <= effectiveCeiling) {
        incDate.setHours(0, 0, 0, 0);
        const startDedDay = incDate >= monthStart ? incDate.getDate() : 1;
        for (let d = startDedDay; d <= effectiveEndDay; d++) {
          dayMask[d - 1] = false;
        }
        const stLabels: Record<string, string> = {
          leave: 'On Leave (Ongoing)',
          absent: 'Absent',
          ty_duty: 'Ty Duty',
          break_out: 'Break Out',
          awol: 'AWOL',
          hospital: 'Hospital (CMH)',
          custody: 'Custody',
        };
        if (remarksText === '-') {
          remarksText = stLabels[st] || st;
        }
      }
    }

    // ------------------------------------------------------------------
    // 4. Group Contiguous Active Days into GXS-Backed MLR Period Entries (strictly up to effectiveEndDay)
    // ------------------------------------------------------------------
    const periods: MlrPeriodEntry[] = [];
    let runStart: number | null = null;
    let runGxs = '';

    for (let i = 0; i < effectiveEndDay; i++) {
      const active = dayMask[i];
      const ownerGxs = dayGxsOwner[i] || latestGeneralGxsRef;

      if (active) {
        if (runStart === null) {
          runStart = i + 1;
          runGxs = ownerGxs;
        } else if (ownerGxs !== runGxs) {
          const runEnd = i;
          periods.push({
            id: `p_${acc.pNo}_${runStart}_${runEnd}`,
            gxsNoDate: runGxs,
            fromAm: formatDotDateShort(new Date(year, month - 1, runStart)),
            toPm: formatDotDateShort(new Date(year, month - 1, runEnd)),
            days: runEnd - runStart + 1,
          });
          runStart = i + 1;
          runGxs = ownerGxs;
        }
      } else if (runStart !== null) {
        const runEnd = i;
        periods.push({
          id: `p_${acc.pNo}_${runStart}_${runEnd}`,
          gxsNoDate: runGxs,
          fromAm: formatDotDateShort(new Date(year, month - 1, runStart)),
          toPm: formatDotDateShort(new Date(year, month - 1, runEnd)),
          days: runEnd - runStart + 1,
        });
        runStart = null;
      }
    }

    if (runStart !== null && effectiveEndDay > 0) {
      periods.push({
        id: `p_${acc.pNo}_${runStart}_${effectiveEndDay}`,
        gxsNoDate: runGxs,
        fromAm: formatDotDateShort(new Date(year, month - 1, runStart)),
        toPm: formatDotDateShort(new Date(year, month - 1, effectiveEndDay)),
        days: effectiveEndDay - runStart + 1,
      });
    }

    // If a member had 0 eligible MLR days in the month (not yet granted, full month leave, or cancelled), keep 1 empty dash sub-row
    if (periods.length === 0) {
      periods.push({
        id: `p_${acc.pNo}_none`,
        gxsNoDate: '-',
        fromAm: '-',
        toPm: '-',
        days: 0,
      });
    }

    const row: MlrMemberRow = {
      id: `mlr_${acc.pNo}_${month}_${year}`,
      pNo: acc.pNo,
      name: acc.nameEn || acc.nameBn,
      rank: acc.rankEn ? acc.rankEn.replace(/,\s*BN$/i, '').trim() : acc.rank || acc.rankBn,
      type: acc.type,
      periods,
      totalLeave: totalLeaveText,
      tjraGxsNoDate,
      tjraFromAm,
      tjraToPm,
      tjraStation,
      tjraDays,
      lraDays,
      remarks: remarksText,
    };

    const includeInEligibleOnly =
      hadMlrActivityInMonth || inMonthEvents.length > 0 || hasCompletedLeaveInMonth;

    return { row, includeInEligibleOnly };
  });

  if (onlyEligible) {
    return rowsWithFlags.filter((r) => r.includeInEligibleOnly).map((r) => r.row);
  }
  return rowsWithFlags.map((r) => r.row);
}
