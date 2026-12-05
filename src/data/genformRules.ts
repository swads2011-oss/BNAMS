/**
 * Bangladesh Navy Official "ISSUE OF GENFORM" Guidelines & Clauses
 * Sourced directly from official Bangladesh Navy Genform Regulations
 */

export interface GenformRuleTemplate {
  id: string;
  categoryNumber: number;
  titleEn: string;
  titleBn: string;
  clauses: {
    key: string;
    labelEn: string;
    labelBn: string;
    template: string;
    defaultChecked?: boolean;
  }[];
}

export const GENFORM_OFFICIAL_RULES: GenformRuleTemplate[] = [
  {
    id: 'on_transfer',
    categoryNumber: 1,
    titleEn: '1. ON TRANSFER',
    titleBn: '১. বদলি সংক্রান্ত (ON TRANSFER)',
    clauses: [
      {
        key: 'a',
        labelEn: 'Relinquished duties',
        labelBn: 'দায়িত্ব হস্তান্তর',
        template: 'Relinquished the duties of {dutyTitle} on {date}.',
      },
      {
        key: 'b',
        labelEn: 'Proceeded to Join BNS',
        labelBn: 'নতুন কর্মস্থলে যোগদানের জন্য গমন',
        template: 'Proceeded to join {targetUnit} as {appointment} vide NHQ Letter/Signal {nhqRef}.',
        defaultChecked: true,
      },
      {
        key: 'c',
        labelEn: 'Ceased to draw Command/Staff/Charge/Instructional Pay',
        labelBn: 'কমান্ড/চার্জ/স্টাফ পে রহিতকরণ',
        template: 'Ceased to draw {chargePayType} Pay.',
        defaultChecked: true,
      },
      {
        key: 'd',
        labelEn: 'Ceased to draw Entertainment Allowance/MLR',
        labelBn: 'আপ্যায়ন ভাতা / এমএলআর রহিতকরণ',
        template: 'Ceased to draw Entertainment Allowance/MLR (as applicable).',
      },
      {
        key: 'e',
        labelEn: 'Continue to draw pay',
        labelBn: 'ভাতা বহাল রাখা',
        template: 'Continue to draw Entertainment/Special Allowance.',
        defaultChecked: true,
      },
      {
        key: 'g',
        labelEn: 'Cash TA paid and Form "E" Issued',
        labelBn: 'নগদ টিএ প্রদান ও ফরম "E" জারি',
        template: 'Cash TA paid and form "E" Issued.',
        defaultChecked: true,
      },
      {
        key: 'h',
        labelEn: 'Granted leave as enroute',
        labelBn: 'যাত্রাপথের ছুটি মঞ্জুরি',
        template: 'Granted {leaveDays} days leave as enroute.',
      },
      {
        key: 'j',
        labelEn: 'Allowed joining time',
        labelBn: 'যোগদানের সময়সীমা',
        template: 'Allowed {joiningDays} days joining time.',
      },
      {
        key: 'k',
        labelEn: 'Family accompanying / will follow',
        labelBn: 'পারিবারিক সদস্যদের বিবরণ',
        template: 'Family consisting of wife-01, children O/12 years-{over12} & below 12 years-{under12} and adult servant (if any) accompanied.',
        defaultChecked: true,
      },
      {
        key: 'l',
        labelEn: 'Family TA paid',
        labelBn: 'পারিবারিক টিএ পরিশোধ',
        template: 'Advance Cash TA for self & family paid.',
        defaultChecked: true,
      },
      {
        key: 'n',
        labelEn: 'Govt married accommodation vacated/will be vacated',
        labelBn: 'সরকারি বাসস্থান সমর্পণ',
        template: 'Govt.married accommodation at {station} vacated/will be vacated later on.',
        defaultChecked: true,
      },
      {
        key: 'p',
        labelEn: 'Entitled to draw house rent allowance',
        labelBn: 'বাড়িভাড়া ভাতা উত্তোলনের অধিকার',
        template: 'Entitled to draw house rent allowance (as applicable).',
      },
      {
        key: 'ref',
        labelEn: 'NHQ Letter Reference',
        labelBn: 'নৌ সদর দপ্তরের পত্র স্মারক',
        template: 'NHQ Ltr No.{nhqRef} dt. {letterDate} refers(.)',
        defaultChecked: true,
      },
    ],
  },
  {
    id: 'on_leave',
    categoryNumber: 6,
    titleEn: '6. PROCEEDING ON LEAVE',
    titleBn: '৬. ছুটি গমন (PROCEEDING ON LEAVE)',
    clauses: [
      {
        key: 'a_pl',
        labelEn: 'P/Leave (Privilege / Annual Leave)',
        labelBn: 'বার্ষিক / প্রিভিলেজ ছুটি',
        template: 'Proceeded on {leaveDays} days Annual Leave (AL) / PL from {startDate} to {endDate} vide Signal/Letter No {refLetter}.',
        defaultChecked: true,
      },
      {
        key: 'a_station',
        labelEn: 'Leave station address',
        labelBn: 'ছুটিকালে অবস্থান ও স্টেশন ত্যাগ',
        template: 'Granted permission to leave station. Leave address: {leaveStation}.',
        defaultChecked: true,
      },
      {
        key: 'a_duty',
        labelEn: 'Relieving Officer / Handover',
        labelBn: 'দায়িত্ব পালনকারী কর্মকর্তা',
        template: '{relievingOfficer} will perform duties during the leave period.',
        defaultChecked: true,
      },
      {
        key: 'a_mlr',
        labelEn: 'Ceased to draw MLR / Messing allowance',
        labelBn: 'রেশন / মেসিং ভাতা রহিতকরণ',
        template: 'Ceased to draw MLR/Messing allowance for the period of leave.',
        defaultChecked: true,
      },
      {
        key: 'c_ex_bangladesh',
        labelEn: 'Ex-Bangladesh Leave',
        labelBn: 'বহির্বিশ্ব ছুটি',
        template: 'Availed {leaveDays} days Ex-Bangladesh leave in {country} vide NHQ Signal/letter {refLetter} refers(.)',
      },
      {
        key: 'h_sick_leave',
        labelEn: 'Sick Leave on Medical Certificate',
        labelBn: 'চিকিৎসাজনিত ছুটি',
        template: 'Proceeded on {leaveDays} days Sick Leave on Medical Certificate vide CMH recommendations and Signal {refLetter}.',
      },
    ],
  },
  {
    id: 'on_marriage',
    categoryNumber: 17,
    titleEn: '17. ON MARRIAGE',
    titleBn: '১৭. বিবাহ ভাতার আবেদন ও নথিভুক্তিকরণ (ON MARRIAGE)',
    clauses: [
      {
        key: 'a',
        labelEn: 'Married to Miss',
        labelBn: 'বিবাহ সম্পাদন বিবরণ',
        template: 'Granted Naval Headquarters permission to marry Miss {spouseName}, D/O {fatherName}, a Bangladeshi National.',
        defaultChecked: true,
      },
      {
        key: 'c',
        labelEn: 'The Name after Marriage as Mrs',
        labelBn: 'বিবাহ পরবর্তী নাম',
        template: 'The Name after Marriage recorded as Mrs. {spouseName}.',
        defaultChecked: true,
      },
      {
        key: 'd',
        labelEn: 'Completed age & commissioned service',
        labelBn: 'বয়স ও চাকুরিকালীন যোগ্যতা',
        template: 'Completed 26 years of age and required commissioned/naval service.',
        defaultChecked: true,
      },
      {
        key: 'e',
        labelEn: 'Entitled to draw married rates of pay and allowance',
        labelBn: 'বিবাহিত ভাতা ও বাসস্থান অধিকার',
        template: 'Entitled to draw married rates of pay and allowance and eligible for married accommodation.',
        defaultChecked: true,
      },
      {
        key: 'f',
        labelEn: 'Service Record & Kindred Roll Updated',
        labelBn: 'সার্ভিস রেকর্ড হালনাগাদকরণ',
        template: 'Spouse particulars duly recorded in Service Sheet and Form BN-12.',
        defaultChecked: true,
      },
    ],
  },
  {
    id: 'education_allowance',
    categoryNumber: 24,
    titleEn: '24. CHILDREN EDUCATION ALLOWANCE (CEA)',
    titleBn: '২৪. শিক্ষা সহায়ক ভাতা মঞ্জুরি (EDUCATION ALLOWANCE)',
    clauses: [
      {
        key: 'a',
        labelEn: 'Sanctioned CEA for Child',
        labelBn: 'সন্তানের শিক্ষা ভাতা মঞ্জুরি',
        template: 'Sanctioned Children Education Allowance (CEA) in respect of son/daughter {childName}, Date of Birth: {dob}.',
        defaultChecked: true,
      },
      {
        key: 'b',
        labelEn: 'Institution & Class',
        labelBn: 'শিক্ষাপ্রতিষ্ঠান ও শ্রেণী',
        template: 'Student of {classGrade}, {institutionName}, Academic Session {sessionYear}.',
        defaultChecked: true,
      },
      {
        key: 'c',
        labelEn: 'Allowance rate & effective date',
        labelBn: 'ভাতার হার ও কার্যকরের তারিখ',
        template: 'Monthly allowance authorized at approved defence rates effective from {effectiveDate}.',
        defaultChecked: true,
      },
      {
        key: 'd',
        labelEn: 'CMA(Navy) credit instructions',
        labelBn: 'হিসাব নিরীক্ষা ও প্রদান',
        template: 'Controller of Military Accounts (Navy) CMA(N) to audit and credit through military salary account.',
        defaultChecked: true,
      },
    ],
  },
  {
    id: 'leave_pending_retirement',
    categoryNumber: 26,
    titleEn: '26. LEAVE PENDING RETIREMENT (LPR)',
    titleBn: '২৬. অবসর প্রস্তুতিমূলক ছুটি ও চূড়ান্ত অবসর (LPR & RETIREMENT)',
    clauses: [
      {
        key: 'a',
        labelEn: 'Proceeded on LPR',
        labelBn: 'এলপিআর ভোগ শুরু',
        template: 'Proceeded on 365 days Leave Preparatory to Retirement (LPR) with effect from {lprStart} to {lprEnd}.',
        defaultChecked: true,
      },
      {
        key: 'b',
        labelEn: 'Struck off duty',
        labelBn: 'চাকুরির দায়িত্ব হতে অবমুক্তি',
        template: 'Struck off from duty with effect from Forenoon of {lprStart}.',
        defaultChecked: true,
      },
      {
        key: 'c',
        labelEn: 'Transferred to pension establishment',
        labelBn: 'পেনশন প্রতিষ্ঠানে স্থানান্তর',
        template: 'On expiry of LPR, will be struck off strength & transferred to pension establishment with effect from {finalRetireDate}.',
        defaultChecked: true,
      },
      {
        key: 'd',
        labelEn: 'Commissioned Service Completed',
        labelBn: 'মোট কমিশনড/নৌ চাকুরিকাল',
        template: 'Total qualifying naval service rendered: {serviceLength} years.',
        defaultChecked: true,
      },
      {
        key: 'e',
        labelEn: 'Entitled to draw TA for Self and family',
        labelBn: 'পারিবারিক টিএ অধিকার',
        template: 'Entitled to draw final retirement TA for Self and family to home district.',
        defaultChecked: true,
      },
      {
        key: 'f',
        labelEn: 'Govt married accommodation status',
        labelBn: 'সরকারি বাসস্থান সমর্পণ',
        template: 'Govt married accommodation vacated / will be vacated within permissible retention period.',
        defaultChecked: true,
      },
    ],
  },
  {
    id: 'on_temporary_duty',
    categoryNumber: 3,
    titleEn: '3. ON TEMPORARY DUTY (TAD)',
    titleBn: '৩. অস্থায়ী বদলি / দায়িত্ব (TEMPORARY DUTY)',
    clauses: [
      {
        key: 'a',
        labelEn: 'Proceeded on Ty duty',
        labelBn: 'অস্থায়ী দায়িত্বে গমন',
        template: 'Proceeded on Ty duty to {targetUnit} by Air/Train/Road vide NHQ Signal/Letter {nhqRef}.',
        defaultChecked: true,
      },
      {
        key: 'b',
        labelEn: 'Advance Cash TA/DA and form "E" Issued',
        labelBn: 'অগ্রিম টিএ/ডিএ ও ফরম ই',
        template: 'Advance Cash TA/DA paid and form "E" Issued.',
        defaultChecked: true,
      },
      {
        key: 'c',
        labelEn: 'Ceased to draw MLR/Messing Allowance',
        labelBn: 'মেসিং ভাতা রহিতকরণ',
        template: 'Ceased to draw MLR/Messing Allowance (as applicable).',
        defaultChecked: true,
      },
    ],
  },
];
