export interface GradeDefinition {
  gradeNum: number;
  labelBn: string;
  payScale: string;
  defaultBasicPay: number;
  category: 1 | 2 | 3 | 4;
  categoryBn: string;
  baseDaRate: number;
}

export const JSI_PAY_DIRECTIVE_LABEL_BN =
  'যৌথ বাহিনী বেতন নির্দেশিকা ০১/২০২৬ (জেএসআই ০১/২০২৬)';

export interface JsiRankPayPreset {
  id: string;
  labelBn: string;
  type: 'officer' | 'sailor';
  gradeNum: number;
  basicPay: number;
  payScale: string;
}

export const JSI_01_2026_RANK_PRESETS: JsiRankPayPreset[] = [
  { id: 'adm', labelBn: 'অ্যাডমিরাল (নির্ধারিত)', type: 'officer', gradeNum: 1, basicPay: 172000, payScale: '১,৭২,০০০/- (নির্ধারিত)' },
  { id: 'vadm', labelBn: 'ভাইস অ্যাডমিরাল (নির্ধারিত)', type: 'officer', gradeNum: 1, basicPay: 164000, payScale: '১,৬৪,০০০/- (নির্ধারিত)' },
  { id: 'radm', labelBn: 'রিয়ার অ্যাডমিরাল (গ্রেড-১)', type: 'officer', gradeNum: 1, basicPay: 156000, payScale: '১,৫৬,০০০/- (নির্ধারিত)' },
  { id: 'cdre', labelBn: 'কমোডর (গ্রেড-৩)', type: 'officer', gradeNum: 3, basicPay: 113000, payScale: '১,১৩,০০০ - ১,৪৮,৮০০/-' },
  { id: 'capt', labelBn: 'ক্যাপ্টেন (গ্রেড-৪)', type: 'officer', gradeNum: 4, basicPay: 100000, payScale: '১,০০,০০০ - ১,৪২,৪০০/-' },
  { id: 'cdr', labelBn: 'কমান্ডার (গ্রেড-৫)', type: 'officer', gradeNum: 5, basicPay: 86000, payScale: '৮৬,০০০ - ১,৩৯,৭০০/-' },
  { id: 'lt_cdr', labelBn: 'লেফটেন্যান্ট কমান্ডার (গ্রেড-৬)', type: 'officer', gradeNum: 6, basicPay: 71000, payScale: '৭১,০০০ - ১,৩৪,০০০/-' },
  { id: 'hony_lt', labelBn: 'অনারারি লেফটেন্যান্ট / এসএলটি', type: 'officer', gradeNum: 7, basicPay: 76960, payScale: '৭৬,৯৬০/- (জেএসআই ০১/২০২৬)' },
  { id: 'lt', labelBn: 'লেফটেন্যান্ট (গ্রেড-৮)', type: 'officer', gradeNum: 8, basicPay: 46000, payScale: '৪৬,০০০ - ১,১০,৮০০/-' },
  { id: 's_lt', labelBn: 'সাব লেফটেন্যান্ট (গ্রেড-৯)', type: 'officer', gradeNum: 9, basicPay: 44000, payScale: '৪৪,০০০ - ১,০৫,৯০০/-' },
  { id: 'mcpo', labelBn: 'এমসিপিও (গ্রেড-১১ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 11, basicPay: 45000, payScale: '২৫,০০০ - ৬০,৫০০/- (প্রারম্ভিক ৪৫,০০০/-)' },
  { id: 'scpo', labelBn: 'এসসিপিও (গ্রেড-১২ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 12, basicPay: 44500, payScale: '২৪,৩০০ - ৫৮,৭০০/- (প্রারম্ভিক ৪৪,৫০০/-)' },
  { id: 'cpo', labelBn: 'সিপিও (গ্রেড-১৩ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 13, basicPay: 44000, payScale: '২৪,০০০ - ৫৮,০০০/- (প্রারম্ভিক ৪৪,০০০/-)' },
  { id: 'po', labelBn: 'পিও (গ্রেড-১৪ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 14, basicPay: 23500, payScale: '২৩,৫০০ - ৫৬,৮০০/-' },
  { id: 'ls', labelBn: 'এলএস (গ্রেড-১৫ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 15, basicPay: 23500, payScale: '২২,৮০০ - ৫৫,২০০/- (প্রারম্ভিক ২৩,৫০০/-)' },
  { id: 'ab_od', labelBn: 'এবি / ওডি (গ্রেড-১৬ · জেএসআই ০১/২০২৬)', type: 'sailor', gradeNum: 16, basicPay: 21900, payScale: '২১,৯০০ - ৫২,৯০০/-' },
];

export const GRADE_DEFINITIONS: GradeDefinition[] = [
  { gradeNum: 1, labelBn: 'গ্রেড-১ (ও তদূর্ধ্ব)', payScale: '১,৫৬,০০০/- (নির্ধারিত)', defaultBasicPay: 156000, category: 1, categoryBn: 'ক্যাটাগরি-১', baseDaRate: 1400 },
  { gradeNum: 2, labelBn: 'গ্রেড-২', payScale: '১,৩২,০০০ - ১,৫৩,০০০/-', defaultBasicPay: 132000, category: 1, categoryBn: 'ক্যাটাগরি-১', baseDaRate: 1225 },
  { gradeNum: 3, labelBn: 'গ্রেড-৩', payScale: '১,১৩,০০০ - ১,৪৮,৮০০/-', defaultBasicPay: 113000, category: 1, categoryBn: 'ক্যাটাগরি-১', baseDaRate: 1225 },
  { gradeNum: 4, labelBn: 'গ্রেড-৪', payScale: '১,০০,০০০ - ১,৪২,৪০০/-', defaultBasicPay: 100000, category: 1, categoryBn: 'ক্যাটাগরি-১', baseDaRate: 1050 },
  { gradeNum: 5, labelBn: 'গ্রেড-৫', payScale: '৮৬,০০০ - ১,৩৯,৭০০/-', defaultBasicPay: 86000, category: 1, categoryBn: 'ক্যাটাগরি-১', baseDaRate: 1050 },
  { gradeNum: 6, labelBn: 'গ্রেড-৬', payScale: '৭১,০০০ - ১,৩৪,০০০/-', defaultBasicPay: 71000, category: 2, categoryBn: 'ক্যাটাগরি-২', baseDaRate: 900 },
  { gradeNum: 7, labelBn: 'গ্রেড-৭', payScale: '৫৮,০০০ - ১,২৬,৮০০/-', defaultBasicPay: 58000, category: 2, categoryBn: 'ক্যাটাগরি-২', baseDaRate: 900 },
  { gradeNum: 8, labelBn: 'গ্রেড-৮', payScale: '৪৬,০০০ - ১,১০,৮০০/-', defaultBasicPay: 46000, category: 2, categoryBn: 'ক্যাটাগরি-২', baseDaRate: 875 },
  { gradeNum: 9, labelBn: 'গ্রেড-৯', payScale: '৪৪,০০০ - ১,০৫,৯০০/-', defaultBasicPay: 44000, category: 2, categoryBn: 'ক্যাটাগরি-২', baseDaRate: 875 },
  { gradeNum: 10, labelBn: 'গ্রেড-১০', payScale: '৩২,০০০ - ৭৭,৩০০/-', defaultBasicPay: 32000, category: 2, categoryBn: 'ক্যাটাগরি-২', baseDaRate: 875 },
  { gradeNum: 11, labelBn: 'গ্রেড-১১', payScale: '২৫,০০০ - ৬০,৫০০/-', defaultBasicPay: 25000, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 700 },
  { gradeNum: 12, labelBn: 'গ্রেড-১২', payScale: '২৪,৩০০ - ৫৮,৭০০/-', defaultBasicPay: 24300, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 700 },
  { gradeNum: 13, labelBn: 'গ্রেড-১৩', payScale: '২৪,০০০ - ৫৮,০০০/-', defaultBasicPay: 24000, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 700 },
  { gradeNum: 14, labelBn: 'গ্রেড-১৪', payScale: '২৩,৫০০ - ৫৬,৮০০/-', defaultBasicPay: 23500, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 490 },
  { gradeNum: 15, labelBn: 'গ্রেড-১৫', payScale: '২২,৮০০ - ৫৫,২০০/-', defaultBasicPay: 22800, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 490 },
  { gradeNum: 16, labelBn: 'গ্রেড-১৬', payScale: '২১,৯০০ - ৫২,৯০০/-', defaultBasicPay: 21900, category: 3, categoryBn: 'ক্যাটাগরি-৩', baseDaRate: 490 },
  { gradeNum: 17, labelBn: 'গ্রেড-১৭', payScale: '২১,৩০০ - ৫০,৮০০/-', defaultBasicPay: 21300, category: 4, categoryBn: 'ক্যাটাগরি-৪', baseDaRate: 400 },
  { gradeNum: 18, labelBn: 'গ্রেড-১৮', payScale: '২০,৮০০ - ৪৯,১০০/-', defaultBasicPay: 20800, category: 4, categoryBn: 'ক্যাটাগরি-৪', baseDaRate: 400 },
  { gradeNum: 19, labelBn: 'গ্রেড-১৯', payScale: '২০,৫০০ - ৪৭,৬০০/-', defaultBasicPay: 20500, category: 4, categoryBn: 'ক্যাটাগরি-৪', baseDaRate: 400 },
  { gradeNum: 20, labelBn: 'গ্রেড-২০', payScale: '২০,০০০ - ৪৬,০০০/-', defaultBasicPay: 20000, category: 4, categoryBn: 'ক্যাটাগরি-৪', baseDaRate: 400 },
];

export const EXPENSIVE_CITIES = [
  'ঢাকা',
  'চট্টগ্রাম',
  'খুলনা',
  'রাজশাহী',
  'বরিশাল',
  'রংপুর',
  'সিলেট',
  'নারায়ণগঞ্জ',
  'ময়মনসিংহ',
  'কক্সবাজার',
  'গাজীপুর',
  'সাভার',
];

export function getGradeInfo(gradeNum?: number): GradeDefinition {
  const safeGrade = Math.min(20, Math.max(1, Number(gradeNum) || 9));
  return GRADE_DEFINITIONS.find((g) => g.gradeNum === safeGrade) || GRADE_DEFINITIONS[8];
}

export function getDailyAllowanceRate(gradeNum: number, isExpensiveCity: boolean): number {
  const info = getGradeInfo(gradeNum);
  return isExpensiveCity ? Number((info.baseDaRate * 1.3).toFixed(2)) : info.baseDaRate;
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export function toEnglishDigitsStr(val: string): string {
  return String(val || '').replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d);
}

/**
 * Parse military/civilian time like '০৯৫০', '0950', '09:50' into minutes since midnight.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const digitsOnly = toEnglishDigitsStr(timeStr).replace(/[^\d]/g, '');
  if (!digitsOnly) return 0;
  let hours = 0;
  let mins = 0;
  if (digitsOnly.length <= 2) {
    hours = parseInt(digitsOnly, 10) || 0;
  } else if (digitsOnly.length === 3) {
    hours = parseInt(digitsOnly.slice(0, 1), 10) || 0;
    mins = parseInt(digitsOnly.slice(1, 3), 10) || 0;
  } else {
    hours = parseInt(digitsOnly.slice(0, 2), 10) || 0;
    mins = parseInt(digitsOnly.slice(2, 4), 10) || 0;
  }
  hours = Math.min(23, Math.max(0, hours));
  mins = Math.min(59, Math.max(0, mins));
  return hours * 60 + mins;
}

/**
 * Compute duration in hours between startDate/startTime and endDate/endTime.
 */
export function computeDurationHours(
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string
): number {
  if (!startDate || !endDate) return 0;
  const sDate = new Date(`${startDate}T00:00:00`);
  const eDate = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(sDate.getTime()) || Number.isNaN(eDate.getTime())) return 0;

  const sMins = parseTimeToMinutes(startTime);
  const eMins = parseTimeToMinutes(endTime);
  const totalMs = eDate.getTime() - sDate.getTime() + (eMins - sMins) * 60000;
  if (totalMs <= 0) return 0;
  return Number((totalMs / 3600000).toFixed(2));
}

/**
 * PRP Rule 137(1)(A)(ii):
 * - Up to 6 hours: Nil (0 day)
 * - Exceeding 6 hours but not exceeding 12 hours: Half DA (0.5 day)
 * - Exceeding 12 hours: Full DA (1 day) per 24 hours; trailing fraction uses same >6<=12 -> 0.5, >12 -> 1 rule
 */
export function calculateRule137DaDays(hoursInput: number): {
  totalHours: number;
  fullDays: number;
  remHours: number;
  fractionDays: number;
  totalDaDays: number;
  breakdownBn: string;
} {
  const totalHours = Math.max(0, Number(hoursInput) || 0);
  if (totalHours === 0) {
    return {
      totalHours: 0,
      fullDays: 0,
      remHours: 0,
      fractionDays: 0,
      totalDaDays: 0,
      breakdownBn: '০ ঘণ্টা → প্রাপ্য নয় (০ দিন)',
    };
  }

  const fullDays = Math.floor(totalHours / 24);
  const remHours = Number((totalHours - fullDays * 24).toFixed(2));
  let fractionDays = 0;
  if (remHours > 12) {
    fractionDays = 1;
  } else if (remHours > 6) {
    fractionDays = 0.5;
  } else {
    fractionDays = 0;
  }

  const totalDaDays = fullDays + fractionDays;

  let breakdownBn = '';
  if (fullDays === 0) {
    if (totalHours <= 6) {
      breakdownBn = `${toBengaliDigits(totalHours)} ঘঃ (≤৬ ঘঃ) = ০ দিন (প্রাপ্য নয়)`;
    } else if (totalHours <= 12) {
      breakdownBn = `${toBengaliDigits(totalHours)} ঘঃ (>৬ ও ≤১২ ঘঃ) = ০.৫ দিন (অর্ধেক ডিএ)`;
    } else {
      breakdownBn = `${toBengaliDigits(totalHours)} ঘঃ (>১২ ঘঃ) = ১ দিন (পূর্ণ ডিএ)`;
    }
  } else {
    const fracLabel =
      remHours === 0
        ? ''
        : remHours <= 6
        ? ` + ${toBengaliDigits(remHours)} ঘঃ (০)`
        : remHours <= 12
        ? ` + ${toBengaliDigits(remHours)} ঘঃ (০.৫)`
        : ` + ${toBengaliDigits(remHours)} ঘঃ (১)`;
    breakdownBn = `${toBengaliDigits(fullDays)}×২৪ ঘঃ (${toBengaliDigits(fullDays)})${fracLabel} = ${toBengaliDigits(totalDaDays)} দিন`;
  }

  return {
    totalHours,
    fullDays,
    remHours,
    fractionDays,
    totalDaDays,
    breakdownBn,
  };
}

/**
 * PRP Rule 137(2):
 * Daily allowance breakdown: Messing 45%, Accommodation 30%, Conveyance 25%.
 * Reduce rate by corresponding percentage if provided free at Govt expense.
 */
export function calculateRule137EffectiveDaRate(
  gradeNum: number,
  isExpensiveCity: boolean,
  options?: {
    freeMessing?: boolean;
    freeAccommodation?: boolean;
    freeConveyance?: boolean;
  }
): {
  baseRate: number;
  deductionPct: number;
  effectiveRate: number;
  deductionNoteBn: string;
} {
  const baseRate = getDailyAllowanceRate(gradeNum, isExpensiveCity);
  let deductionPct = 0;
  const reasons: string[] = [];

  if (options?.freeMessing) {
    deductionPct += 45;
    reasons.push('মেসিং -৪৫%');
  }
  if (options?.freeAccommodation) {
    deductionPct += 30;
    reasons.push('বাসস্থান -৩০%');
  }
  if (options?.freeConveyance) {
    deductionPct += 25;
    reasons.push('যানবাহন -২৫%');
  }

  deductionPct = Math.min(100, deductionPct);
  const effectiveRate = Number((baseRate * ((100 - deductionPct) / 100)).toFixed(2));

  return {
    baseRate,
    deductionPct,
    effectiveRate,
    deductionNoteBn: reasons.join(', '),
  };
}

export function getTravellingAllowanceRatePerKm(
  gradeNum: number,
  mode: 'air' | 'road' | 'rail' | 'launch',
  distanceKm: number,
  slab?: 'first_200' | 'beyond_200' | 'split'
): number {
  const info = getGradeInfo(gradeNum);
  if (info.category === 1) {
    // ক্যাটাগরি-১: বিমানযোগে ৩০ টাকা/কি.মি., বিমান ব্যতীত ১৮ টাকা/কি.মি.
    return mode === 'air' ? 30 : 18;
  }
  if (info.category === 2) {
    // ক্যাটাগরি-২: ১ম ২০০ কি.মি. (কম দূরত্ব) ১৫ টাকা, পরবর্তী/২০০+ কি.মি. ১২ টাকা
    if (slab === 'first_200') return 15;
    if (slab === 'beyond_200') return 12;
    return distanceKm >= 200 ? 12 : 15;
  }
  // ক্যাটাগরি-৩ ও ৪: ১ম ২০০ কি.মি. (কম দূরত্ব) ৮ টাকা, পরবর্তী/২০০+ কি.মি. ৬ টাকা
  if (slab === 'first_200') return 8;
  if (slab === 'beyond_200') return 6;
  return distanceKm >= 200 ? 6 : 8;
}

export function getCategory2To4SlabRates(gradeNum: number): {
  first200Rate: number;
  beyond200Rate: number;
} {
  const info = getGradeInfo(gradeNum);
  if (info.category === 2) {
    return { first200Rate: 15, beyond200Rate: 12 };
  }
  return { first200Rate: 8, beyond200Rate: 6 };
}

export function getPersonalEffectAllowance(
  gradeNum: number,
  isWithFamily: boolean,
  distanceKm: number
): { fixedAmount: number; perKmRate: number; total: number } {
  const info = getGradeInfo(gradeNum);
  const table: Record<1 | 2 | 3 | 4, { single: number; family: number; rate: number }> = {
    1: { single: 1500, family: 3000, rate: 50 },
    2: { single: 1200, family: 2500, rate: 45 },
    3: { single: 800, family: 2000, rate: 20 },
    4: { single: 500, family: 600, rate: 8 },
  };
  const row = table[info.category];
  const fixedAmount = isWithFamily ? row.family : row.single;
  const total = fixedAmount + Math.round(distanceKm * row.rate);
  return { fixedAmount, perKmRate: row.rate, total };
}

export const TRAVEL_MODE_PRESET_LABELS = [
  'বিমানযোগে',
  'সড়কপথে',
  'রেলযোগে',
  'লঞ্চ/স্টিমারযোগে',
];

export function inferTravelModeFromLabel(
  label: string,
  fallback: 'air' | 'road' | 'rail' | 'launch' = 'road'
): 'air' | 'road' | 'rail' | 'launch' {
  const lower = (label || '').toLowerCase();
  if (lower.includes('বিমান') || lower.includes('air') || lower.includes('ফ্লাইট')) return 'air';
  if (lower.includes('রেল') || lower.includes('ট্রেন') || lower.includes('rail') || lower.includes('train')) return 'rail';
  if (lower.includes('লঞ্চ') || lower.includes('স্টিমার') || lower.includes('নৌ') || lower.includes('launch')) return 'launch';
  if (lower.includes('সড়ক') || lower.includes('সড়ক') || lower.includes('road') || lower.includes('বাস') || lower.includes('গাড়ি') || lower.includes('গাড়ি')) return 'road';
  return fallback;
}

export function formatPersonalEffectFormulaBn(params: {
  fromPlace: string;
  toPlace: string;
  distanceKm: number;
  perKmRate: number;
  fixedAmount: number;
  isWithFamily: boolean;
}): string {
  const fromStr = (params.fromPlace || 'পূর্ব কর্মস্থল').trim();
  const toStr = (params.toPlace || 'নতুন কর্মস্থল').trim();
  const distBn = toBengaliDigits(params.distanceKm || 0);
  const rateBn = formatTakaBn(params.perKmRate || 0);
  const fixedBn = formatTakaBn(params.fixedAmount || 0);
  const goodsType = params.isWithFamily ? 'পারিবারিক মালামাল' : 'নিজস্ব মালামাল';
  return `স্থায়ী বদলীর জন্য ${fromStr} হইতে ${toStr} পর্যন্ত ${distBn} কিঃ মিঃ ${goodsType} পরিবহনের জন্য পরিবহন খরচ প্রতি কিঃ মিঃ টাকা ${rateBn} হারে ${fixedBn} + (${distBn}×${rateBn})`;
}

export function inferDefaultGradeFromUser(type: 'officer' | 'sailor', rank?: string): number {
  if (type === 'officer') {
    const r = (rank || '').toLowerCase();
    if (r.includes('cdre') || r.includes('adm') || r.includes('কমোডর') || r.includes('অ্যাডমিরাল')) {
      return r.includes('adm') || r.includes('অ্যাডমিরাল') ? 1 : 3;
    }
    if (r.includes('capt') || r.includes('ক্যাপ্টেন')) return 4;
    if ((r.includes('cdr') || r.includes('কমান্ডার')) && !r.includes('lt') && !r.includes('লেফটেন্যান্ট')) return 5;
    if (r.includes('lt cdr') || r.includes('লেফটেন্যান্ট কমান্ডার')) return 6;
    if (r.includes('lt') && !r.includes('s lt') && !r.includes('sub')) return 8;
    return 9; // S Lt / Act S Lt
  }
  // Sailor
  const r = (rank || '').toLowerCase();
  if (r.includes('mcpo') || r.includes('এমসিপিও') || r.includes('mwo')) return 11;
  if (r.includes('scpo') || r.includes('এসসিপিও') || r.includes('swo')) return 12;
  if (r.includes('cpo') || r.includes('সিপিও') || r.includes('wo')) return 13;
  if (r.includes('po') || r.includes('পিও')) return 14;
  if (r.includes('ls') || r.includes('এলএস') || r.includes('leading')) return 15;
  return 16; // AB / OD
}

export function inferJsiBasicPayFromUser(type: 'officer' | 'sailor', rank?: string, gradeNum?: number): {
  gradeNum: number;
  basicPay: number;
  payScale: string;
} {
  const r = (rank || '').toLowerCase();
  const matched = JSI_01_2026_RANK_PRESETS.find((p) => {
    if (p.type !== type) return false;
    if (p.id === 'adm') return r.includes('admiral') && !r.includes('vice') && !r.includes('rear');
    if (p.id === 'vadm') return r.includes('vice admiral') || r.includes('ভাইস অ্যাডমিরাল');
    if (p.id === 'radm') return r.includes('rear admiral') || r.includes('রিয়ার') || r.includes('রিয়ার');
    if (p.id === 'cdre') return r.includes('cdre') || r.includes('commodore') || r.includes('কমোডর');
    if (p.id === 'capt') return r.includes('capt') || r.includes('ক্যাপ্টেন');
    if (p.id === 'cdr') return (r.includes('cdr') || r.includes('কমান্ডার')) && !r.includes('lt') && !r.includes('লেফটেন্যান্ট');
    if (p.id === 'lt_cdr') return r.includes('lt cdr') || r.includes('লেফটেন্যান্ট কমান্ডার');
    if (p.id === 'hony_lt') return r.includes('hony') || r.includes('অনারারি');
    if (p.id === 'lt') return (r.includes('lt') || r.includes('লেফটেন্যান্ট')) && !r.includes('s lt') && !r.includes('সাব');
    if (p.id === 's_lt') return r.includes('s lt') || r.includes('sub') || r.includes('সাব');
    if (p.id === 'mcpo') return r.includes('mcpo') || r.includes('এমসিপিও');
    if (p.id === 'scpo') return r.includes('scpo') || r.includes('এসসিপিও');
    if (p.id === 'cpo') return r.includes('cpo') || r.includes('সিপিও');
    if (p.id === 'po') return r.includes('po') || r.includes('পিও');
    if (p.id === 'ls') return r.includes('ls') || r.includes('এলএস') || r.includes('leading');
    return false;
  });
  if (matched && (!gradeNum || gradeNum === matched.gradeNum)) {
    return {
      gradeNum: matched.gradeNum,
      basicPay: matched.basicPay,
      payScale: matched.payScale,
    };
  }
  const resolvedGrade = gradeNum || inferDefaultGradeFromUser(type, rank);
  const info = getGradeInfo(resolvedGrade);
  return {
    gradeNum: info.gradeNum,
    basicPay: info.defaultBasicPay,
    payScale: info.payScale,
  };
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

export function formatTakaBn(amount: number): string {
  const val = Number(amount) || 0;
  const formatted = val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return toBengaliDigits(formatted);
}

const BN_MONTH_NAMES: string[] = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

/**
 * Formats ISO date (YYYY-MM-DD) + time ('০৯০৫' / '09:05') into Bengali Navy format:
 * e.g. '১৫০৯০৫ অক্টোবর ২০২৬'
 */
export function formatDdHhmmMonthYearBn(dateIso?: string, timeStr?: string): string {
  const cleanTimeDigits = toEnglishDigitsStr(timeStr || '0900').replace(/[^\d]/g, '');
  let hhmm = '0900';
  if (cleanTimeDigits.length >= 4) {
    hhmm = cleanTimeDigits.slice(0, 4);
  } else if (cleanTimeDigits.length === 3) {
    hhmm = `0${cleanTimeDigits}`;
  } else if (cleanTimeDigits.length > 0) {
    hhmm = cleanTimeDigits.padStart(2, '0') + '00';
  }

  if (!dateIso || !/^\d{4}-\d{2}-\d{2}/.test(dateIso)) {
    return `${toBengaliDigits(hhmm)}`;
  }
  const [yStr, mStr, dStr] = dateIso.slice(0, 10).split('-');
  const monthIdx = Math.max(0, Math.min(11, (parseInt(mStr, 10) || 1) - 1));
  const dd = dStr.padStart(2, '0');
  return `${toBengaliDigits(dd)}${toBengaliDigits(hhmm)} ${BN_MONTH_NAMES[monthIdx]} ${toBengaliDigits(yStr)}`;
}

export function formatPayRateSlashBn(basicPay: number): string {
  const rounded = Math.round(Number(basicPay) || 0);
  return `${toBengaliDigits(rounded.toLocaleString('en-IN'))}/০০`;
}

const BN_WORDS_0_99: string[] = [
  'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়',
  'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোল', 'সতেরো', 'আঠারো', 'উনিশ',
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'ঊনত্রিশ',
  'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
  'পঞ্চাশ', 'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই',
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

export function numberToBengaliWords(num: number): string {
  const n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return 'শূন্য টাকা মাত্র';

  const parts: string[] = [];
  let rem = n;

  if (rem >= 10000000) {
    const crore = Math.floor(rem / 10000000);
    rem %= 10000000;
    parts.push(`${crore < 100 ? BN_WORDS_0_99[crore] : toBengaliDigits(crore)} কোটি`);
  }
  if (rem >= 100000) {
    const lakh = Math.floor(rem / 100000);
    rem %= 100000;
    parts.push(`${BN_WORDS_0_99[lakh] || toBengaliDigits(lakh)} লক্ষ`);
  }
  if (rem >= 1000) {
    const thousand = Math.floor(rem / 1000);
    rem %= 1000;
    parts.push(`${BN_WORDS_0_99[thousand] || toBengaliDigits(thousand)} হাজার`);
  }
  if (rem >= 100) {
    const hundred = Math.floor(rem / 100);
    rem %= 100;
    parts.push(`${BN_WORDS_0_99[hundred]} শত`);
  }
  if (rem > 0) {
    parts.push(BN_WORDS_0_99[rem] || toBengaliDigits(rem));
  }

  return `${parts.join(' ')} মাত্র`;
}
