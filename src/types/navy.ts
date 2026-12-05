export type ApplicationCategory =
  | 'transfer'           // স্থায়ী বদলি ও পদায়ন (Permanent Transfer / Posting)
  | 'temporary_transfer' // অস্থায়ী বদলি / টিএডি (Temporary Transfer / TAD)
  | 'leave'              // ছুটি (Privilege Leave, Casual, Sick, Ex-Bangladesh)
  | 'ta_da'              // ভ্রমণ ভাতা ও দৈনিক ভাতা (TA / DA Claim - বা সে ফ গ - ১৭১৫)
  | 'marriage'           // বিবাহ ভাতার আবেদন ও নথিভুক্তিকরণ (Marriage Allowance Application)
  | 'education'          // শিক্ষা সহায়ক ভাতা (Children Education Allowance - CEA)
  | 'retirement'         // অবসর গমন / এলপিআর (Retirement / LPR / Discharge)
  | 'clothing'           // সরকারি ক্লোথিং আইটেম পরিবর্তন (Govt. Clothing Item Exchange - Supply Officer)
  | 'other';             // অন্যান্য আবেদন (Miscellaneous / Other Applications)

export interface AttachedDocument {
  id: string;
  name: string;
  size?: number;
  sizeFormatted?: string;
  type?: string;
  dataUrl?: string;
  uploadedAt?: string;
}

export type ApplicationStatus =
  | 'draft'         // খসড়া
  | 'submitted'     // দাখিলকৃত
  | 'under_review'  // যাচাই ও সুপারিশাধীন (Divisional / Desk Officer)
  | 'approved'      // অধিনায়ক / নৌ সদর দপ্তর অনুমোদিত
  | 'rejected'      // প্রত্যাখ্যাত
  | 'promulgated';  // জেনফর্মে প্রকাশিত (Promulgated in Genform)

export type RankType = 'officer' | 'sailor';

export interface ChildRecord {
  id: string;
  name: string;
  nameEn?: string;
  dob: string;
  gender: 'ছেলে (Son)' | 'মেয়ে (Daughter)';
}

export interface EducationRecord {
  id: string;
  examName: string;
  institution: string;
  passingYear: string;
  gpaOrResult: string;
}

export interface MilitaryCourseRecord {
  id: string;
  courseName: string;
  institute: string;
  year: string;
  result: string;
}

export interface Personnel {
  id: string;
  pNo: string; // যেমনঃ '904' (অফিসার) অথবা '940212' (নাবিক)
  nameBn: string;
  nameEn: string;
  rankBn: string;
  rankEn: string;
  type: RankType;
  branchBn: string;
  branchEn: string;
  currentUnitBn: string; // যেমনঃ বাঃ নৌঃ জাঃ হাজী মহসীন
  currentUnitEn: string; // e.g. BNS HAJI MOHSIN
  appointmentBn?: string;
  phone: string;
  email: string;
  photoUrl?: string; // Passport size uniform photo
  signatureUrl?: string; // Digital or uploaded signature

  // Extended Profile & Service Details
  religion?: string; // ধর্ম (ইসলাম, সনাতন, বৌদ্ধ, খ্রিস্টান)
  dob?: string; // জন্ম তারিখ
  age?: number | string; // বয়স
  bloodGroup?: string; // রক্তের গ্রুপ
  heightFeet?: number | string; // উচ্চতা - ফুট
  heightInches?: number | string; // উচ্চতা - ইঞ্চি
  ethnicity?: string; // জাতি (যেমন: ইসলাম / বাঙ্গালী)
  presentAddress?: string; // বর্তমান ঠিকানা
  permanentAddress?: string; // স্থায়ী ঠিকানা
  spouseName?: string; // স্ত্রীর/স্বামীর নাম (বাংলা)
  spouseNameEn?: string; // স্ত্রীর/স্বামীর নাম (ইংরেজি)
  childrenNames?: string; // সন্তানদের নাম ও বিবরণ
  childrenList?: ChildRecord[]; // সন্তানদের কাঠামোবদ্ধ তালিকা (নাম, জন্ম তারিখ, লিঙ্গ)
  fatherName?: string; // পিতার নাম
  motherName?: string; // মাতার নাম
  educationalQualifications?: string; // শিক্ষাগত যোগ্যতা (সারাংশ)
  educationRecords?: EducationRecord[]; // শিক্ষাগত যোগ্যতা টেবিল রেকর্ড
  militaryCourses?: string; // সামরিক ও পেশাগত কোর্সসমূহ (সারাংশ)
  courseRecords?: MilitaryCourseRecord[]; // সামরিক ও পেশাগত কোর্সসমূহ টেবিল রেকর্ড
  medicalCategory?: string; // মেডিকেল ক্যাটাগরি (A1, P2 ইত্যাদি)
  emergencyContact?: string; // জরুরি যোগাযোগ নম্বর
  nidNumber?: string; // জাতীয় পরিচয়পত্র নম্বর

  // Pay, Grade & Bank Details (for TA/DA & Biodata)
  payGrade?: string; // যেমন: গ্রেড-৫, গ্রেড-৯
  payGradeNum?: number; // 1 to 20 (Substantive Grade)
  basicPay?: string | number; // মূল বেতন (যেমন: ৫৬,৫০০/- বা 56500)
  payScale?: string; // বেতন স্কেল
  bankName?: string; // ব্যাংকের নাম ও শাখা
  bankAccountNo?: string; // ব্যাংক হিসাব নং

  // Residence & Posting Status (for MLR Eligibility & Biodata)
  residenceType?: 'inside' | 'outside'; // ভিতরে বসবাসকারী নাকি বাহিরে বসবাসকারী
  dutyPostingType?: 'ship' | 'base'; // জাহাজে নাকি ঘাঁটিতে কর্মরত

  // Personnel State & Roll
  serviceStatus?: 'present' | 'absent' | 'leave' | 'ty_duty' | 'break_out' | 'awol' | 'hospital' | 'custody';
  statusRemarks?: string;
  statusIncidentDate?: string;
  statusGxoRef?: string;
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
}

export interface TaDaJourneyLeg {
  id: string;
  fromPlace: string;
  fromTime: string;
  fromDate: string;
  toPlace: string;
  toTime: string;
  toDate: string;
  mode: 'air' | 'road' | 'rail' | 'launch';
  modeLabel?: string; // সিলেক্টকৃত বা নিজ হাতে লিখিত ভ্রমণ মাধ্যম (যেমন: বিমানযোগে / সড়কপথে / নিজস্ব গাড়ি)
  distanceKm: number;
  distanceSlab?: 'first_200' | 'beyond_200' | 'split';
  first200Km?: number;
  remainingKm?: number;
  haltHours?: number; // রুল-১৩৭ অনুযায়ী অবস্থানের মোট ঘণ্টা
  stayDays: number;
  isManualStayOverride?: boolean; // ব্যবহারকারী ম্যানুয়ালি দিন/ঘণ্টা এডিট করলে স্বয়ংক্রিয় হিসাব স্থগিত রাখা
  isExpensiveCity: boolean;
  freeMessing?: boolean; // রুল-১৩৭(২): সরকারি ফ্রী মেসিং (-৪৫%)
  freeAccommodation?: boolean; // রুল-১৩৭(২): সরকারি ফ্রী বাসস্থান (-৩০%)
  freeConveyance?: boolean; // রুল-১৩৭(২): সরকারি ফ্রী যানবাহন (-২৫%)
  baseDaRate?: number; // কর্তন পূর্ব মূল দৈনিক ভাতা হার
  daDeductionPct?: number; // মোট কর্তন শতাংশ (০-১০০)
  ratePerKm: number;
  daRatePerDay: number;
  taAmount: number;
  daAmount: number;
  formEDeduction: number;
  totalAmount: number;
}

export interface TaDaClaimDetails {
  dutyType: 'অস্থায়ী' | 'স্থায়ী'; // Temporary vs Permanent
  formation: string; // ফর্মেশন (যেমন: ঘাটি / ফ্লিট)
  prpRule: string; // পি.আর.পি রুল (যেমন: ১২৫ (বি))
  budgetCode?: string; // যেমন: ৩২৪৪১০১ (ম্যানুয়াল এন্ট্রিযোগ্য)
  budgetCategoryLabel?: string; // বাজেট কোডের পাশে 'অফিসার' বা 'নাবিক' (ম্যানুয়ালি পরিবর্তনযোগ্য)
  authorityLetters: string[]; // ভ্রমণের প্রাধিকার (নৌ সদর পত্র / সাধারণ তথ্য নং)
  journeys: TaDaJourneyLeg[];
  payGradeNum: number; // 1 to 20 Substantive Grade
  basicPay: number;
  bankAccountInfo: string; // ব্যাংক ও হিসাব নং
  isWithFamily?: boolean;
  familyMembersCount?: number; // সহগামী পরিবারের সদস্য সহ মোট সংখ্যা (১-৪)
  travelersCount?: number; // ভ্রমণকারী সদস্য সংখ্যা (যেমন: ১, ২)
  spouseNameText?: string;
  spouseNameEnText?: string;
  childrenAgeText?: string;
  personalEffectFixedAmount?: number;
  personalEffectDistanceAmount?: number;
  personalEffectDistanceKm?: number;
  personalEffectRatePerKm?: number;
  personalEffectFromPlace?: string;
  personalEffectToPlace?: string;
  accommodationExpense?: number; // বাসস্থান
  foodOrDaExpense?: number; // আহার / দৈনিক ভাতা
  transportExpense?: number; // যানবাহন
  advanceTakenAmount?: number; // অগ্রিম
  advanceTakenFrom?: string; // কোন জাহাজ/ঘাঁটি থেকে অগ্রিম গ্রহণ করা হয়েছে
  advanceVoucherNo?: string; // অগ্রিম গ্রহণ ভাউচার নং
  advanceVoucherDate?: string; // ভাউচার তারিখ
  declarationMode?: 'air' | 'road';
  freeFacilityProvided?: boolean;
  daRuleNote?: string;
  isManualMode?: boolean;
  manualLineItems?: { id: string; formulaText: string; amount: number }[];
  customApplicantOverride?: {
    pNo?: string;
    rankBn?: string;
    nameBn?: string;
    appointmentBn?: string;
    unitBn?: string;
  };
  totalClaimedTa: number;
  totalClaimedDa: number;
  grossTotalAmount: number;
  netPayableAmount: number;
  netPayableWordsBn: string;
  fiscalYear?: string; // যেমন: ২০২৫-২০২৬
}

export interface ApprovalStep {
  stage: string;
  stageBn: string;
  officerNameBn: string;
  officerRankBn: string;
  status: 'pending' | 'approved' | 'rejected' | 'forwarded';
  actorRole?: UserRole;
  targetRole?: string;
  comments?: string;
  timestamp?: string;
  signatureStamp?: string;
}

export interface GenformGroupMember {
  pNo: string;
  nameBn: string;
  nameEn: string;
  rankBn: string;
  rankEn: string;
  applicationId?: string;
}

export interface OfficialGenformDocument {
  id: string;
  formNoBn: string; // 'বাঃ নৌঃ - ২৩৮'
  formRefBn: string; // 'এফ (পিএ)-২৩'
  pNo: string; // '904'
  nameEn: string; // 'FAISAL MOHAMMAD ARIFUR RAHMAN BHUIYAN'
  nameBn: string;
  genformSlNo: string; // 'O/ 563' (Officer) or 'নৌ/ ৫৪১' (Sailor)
  prefixType: 'O/' | 'নৌ/' | 'অ/'; // 'O/' for Officer, 'নৌ/' for Sailor
  rankWithDecorations: string; // 'Cdre, (G), BSP, PPM, ndc, afwc, psc, BN'
  paragraphs: string[]; // 1. Proceeded to join..., 2. Family consisting of...
  timeType: 'সকাল' | 'বিকাল'; // 'সকাল/বিকাল'
  effectiveDateTime: string; // 'PM 01-01-2026'
  signatoryName: string; // 'M S R SAID'
  signatoryRank: string; // 'S Lt BN'
  signatoryRole: string; // 'for কমান্ডিং অফিসার'
  signatureImageUrl?: string; // Digital or scanned signature image of Genform Issue Officer
  shipOrBaseBn: string; // 'বাঃ নৌঃ জাঃ HAJI MOHSIN'
  signDate: string; // '31-12-2026'
  annualCycle?: string; // '০১ জানুয়ারি ২০২৬ হতে ৩১ ডিসেম্বর ২০২৬'
  annualCycleYear?: number; // 2026
  isManuallyEdited?: boolean;
  applicationId?: string;
  linkedApplicationIds?: string[];
  groupMembers?: GenformGroupMember[];
  category: ApplicationCategory;
  categoryTitleBn: string;
  publishedAt: string;
  mlrStatus?: 'none' | 'granted' | 'cancelled';
  mlrEffectiveDate?: string;
}

export interface Application {
  id: string;
  trackingNumber: string; // যেমনঃ BN-APP-2026-0904
  applicant: Personnel;
  applicantPhotoUrl?: string; // Optional applicant passport photo
  category: ApplicationCategory;
  titleBn: string;
  titleEn: string;
  submissionDate: string;
  status: ApplicationStatus;
  urgency: 'routine' | 'priority' | 'immediate';
  
  // Specific category details
  details: {
    // For Transfer
    targetUnitBn?: string;
    targetUnitEn?: string;
    transferType?: 'permanent' | 'tad'; // স্থায়ী বদলি বা অস্থায়ী বদলি
    tadDurationDays?: number;
    transferReason?: string;
    preferredDate?: string;
    familyAccompanying?: string; // e.g. "স্ত্রী ও ২ সন্তান"
    advanceTaRequired?: boolean; // টিএ অগ্রিম প্রয়োজন কিনা
    chargePayStatus?: string; // চার্জ পে
    accommodationStatus?: string; // সরকারি বাসা বরাদ্দ/সমর্পণ
    nhqLetterRef?: string; // নৌসদ পত্র স্মারক

    // For Leave
    leaveTypeBn?: string; // নৈমিত্তিক / বার্ষিক / চিকিৎসা / বহির্বিশ্ব
    leaveDays?: number;
    startDate?: string;
    endDate?: string;
    leaveAddress?: string;
    stationLeavingPermitted?: boolean;
    contactDuringLeave?: string;
    relievingOfficer?: string;

    // For Marriage
    spouseNameBn?: string;
    spouseNameEn?: string;
    spouseFatherName?: string;
    spouseNid?: string;
    spouseNationality?: string;
    marriageDate?: string;
    specialVerificationDone?: boolean;
    familyUpdatedInRecord?: boolean;

    // For Children Education Allowance (CEA) & Child Inclusion
    childName?: string;
    childNameEn?: string;
    childDob?: string;
    childGender?: string;
    institutionName?: string;
    classOrGrade?: string;
    academicYear?: string;
    monthlyClaimAmount?: number;

    // For Retirement / LPR
    serviceLengthYears?: number;
    lprStartDate?: string;
    finalRetirementDate?: string;
    pensionOption?: string;
    reasonForRelease?: string;

    // For Leave PL Balance
    plQuotaDays?: number; // 30 for officer, 60 for sailor
    plTakenDays?: number; // taken so far in cycle
    plRemainingDays?: number; // remaining balance

    // For Other Applications (অন্যান্য আবেদন)
    otherSubjectBn?: string;
    otherSubjectEn?: string;
    otherCategoryType?: string; // আবাসন / কল্যাণ / লোন / বিশেষ অনুমতি ইত্যাদি

    // For TA / DA (ভ্রমণ ভাতা ও দৈনিক ভাতা দাবি - বা সে ফ গ - ১৭১৫)
    taDa?: TaDaClaimDetails;

    // For Clothing Item Exchange (নাবিকদের সরকারি ক্লোথিং আইটেম পরিবর্তন - সরবরাহ কর্মকর্তা)
    clothingItems?: Array<{
      id: string;
      itemNameBn: string;
      currentSize: string;
      requestedSize: string;
      quantity: number;
      reasonBn?: string;
    }>;
    clothingRemarks?: string;

    // General & Attachments
    justificationBn: string;
    attachedDocs?: string[];
    attachedFilesData?: AttachedDocument[];
  };

  approvalChain: ApprovalStep[];
  targetFinalAuthority?: 'executive_officer' | 'commanding_officer' | 'supply_officer'; // চূড়ান্ত অনুমোদনকারী কর্তৃত্ব (XO / CO / Supply Officer)
  generatedGenform?: OfficialGenformDocument;
  generatedLeaveTicket?: LeaveTicketDocument;
  clothingIssued?: boolean;
  clothingIssuedAt?: string;
  clothingIssuedByName?: string;
  clothingIssuedByRank?: string;
  clothingIssuedByPNo?: string;
  clothingIssueRemarks?: string;
}

export interface LeaveTicketDocument {
  id: string;
  formRefBn: string; // 'এফ(এনএল)-২২'
  shipOrBaseBn: string; // 'বাঃ নৌঃ জাঃ  নির্ভীক'
  applicantNameBn: string;
  applicantPNo: string;
  rankBn: string;
  timeType: 'সকাল' | 'বিকাল';
  startDate: string;
  endDate: string;
  leaveDays: number;
  leaveTypeBn: string; // '২০ দিন সুবিধাজনক ছুটি'
  age: string | number;
  heightFeet: string | number;
  heightInches: string | number;
  ethnicity: string; // 'ইসলাম'
  genformSlNo: string; // 'নৌ/৪৫৪' বা 'O/...'
  genformDate: string; // '১৮/০১/২০২৬'
  reportOnDate: string; // 'সকাল ০৮/০২/২০২৬'
  signatoryName: string;
  signatoryRank: string;
  signatoryRole: string;
  signDate: string;
  signatureImageUrl?: string;
  applicationId?: string;
}

export type UserRole =
  | 'admin'
  | 'commanding_officer'
  | 'executive_officer'
  | 'divisional_officer_officers'
  | 'additional_divisional_officer'
  | 'divisional_officer_sailors'
  | 'regulating_office' // রেগুলেটিং অফিস (Regulating Office)
  | 'supply_officer' // সরবরাহ কর্মকর্তা (Supply Officer)
  | 'clothing_office' // ক্লোথিং অফিস (Clothing Office)
  | 'genform_cell_officers' // জেনফর্ম ইস্যু সেল - কর্মকর্তা (Genform Cell Officers)
  | 'genform_cell_sailors' // জেনফর্ম ইস্যু সেল - নাবিক (Genform Cell Sailors)
  | 'genform_cell' // legacy / unified
  | 'applicant_officer'
  | 'applicant_sailor'
  | 'staff_officer'; // legacy alias

export type AppLanguage = 'bn' | 'en';

export interface BaseAccount {
  id: string;
  pNo: string; // P.No (Officer e.g. '1845') or O.No (Sailor e.g. '940212') or 'admin'
  nameBn: string;
  nameEn: string;
  rank: string; // Short rank code e.g. 'Lt Cdr', 'Cdr', 'MCPO', 'Admin'
  rankBn: string;
  rankEn: string;
  type: RankType; // 'officer' | 'sailor'
  branchBn: string;
  branchEn: string;
  appointmentBn: string;
  appointmentEn?: string;
  baseUnitBn: string;
  baseUnitEn?: string;
  unit?: string; // alias
  phone: string;
  email: string;
  pin: string;
  role: UserRole;
  roleTitleBn: string;
  roleTitleEn?: string;
  joinedDate: string;
  photoUrl?: string; // User / Account profile avatar
  signatureUrl?: string; // Saved signature of user/applicant

  // Extended Profile & Service Details
  religion?: string; // ধর্ম
  dob?: string; // জন্ম তারিখ
  age?: number | string; // বয়স
  bloodGroup?: string; // রক্তের গ্রুপ
  heightFeet?: number | string; // উচ্চতা - ফুট
  heightInches?: number | string; // উচ্চতা - ইঞ্চি
  ethnicity?: string; // জাতি
  presentAddress?: string; // বর্তমান ঠিকানা
  permanentAddress?: string; // স্থায়ী ঠিকানা
  spouseName?: string; // স্ত্রীর/স্বামীর নাম (বাংলা)
  spouseNameEn?: string; // স্ত্রীর/স্বামীর নাম (ইংরেজি)
  childrenNames?: string; // সন্তানদের নাম ও বিবরণ
  childrenList?: ChildRecord[]; // সন্তানদের কাঠামোবদ্ধ তালিকা
  fatherName?: string; // পিতার নাম
  motherName?: string; // মাতার নাম
  educationalQualifications?: string; // শিক্ষাগত যোগ্যতা
  educationRecords?: EducationRecord[]; // শিক্ষাগত যোগ্যতা টেবিল রেকর্ড
  militaryCourses?: string; // সামরিক ও পেশাগত কোর্সসমূহ
  courseRecords?: MilitaryCourseRecord[]; // সামরিক ও পেশাগত কোর্সসমূহ টেবিল রেকর্ড
  medicalCategory?: string; // মেডিকেল ক্যাটাগরি
  emergencyContact?: string; // জরুরি যোগাযোগ নম্বর
  nidNumber?: string; // জাতীয় পরিচয়পত্র নম্বর

  // Pay, Grade & Bank Details (for TA/DA & Biodata)
  payGrade?: string; // যেমন: গ্রেড-৫, গ্রেড-৯
  payGradeNum?: number; // 1 to 20 (Substantive Grade)
  basicPay?: string | number; // মূল বেতন
  payScale?: string; // বেতন স্কেল
  bankName?: string; // ব্যাংকের নাম ও শাখা
  bankAccountNo?: string; // ব্যাংক হিসাব নং

  // Residence & Posting Status (for MLR Eligibility & Biodata)
  residenceType?: 'inside' | 'outside'; // ভিতরে বসবাসকারী নাকি বাহিরে বসবাসকারী
  dutyPostingType?: 'ship' | 'base'; // জাহাজে নাকি ঘাঁটিতে কর্মরত

  // Personnel State & Roll
  serviceStatus?: 'present' | 'absent' | 'leave' | 'ty_duty' | 'break_out' | 'awol' | 'hospital' | 'custody';
  statusRemarks?: string;
  statusIncidentDate?: string;
  statusGxoRef?: string;
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
  freshResetMarker?: string;
}

export interface UserRoleProfile extends BaseAccount {
  badge: string;
}

export interface BrowseAuditLog {
  id: string;
  timestamp: string;
  timestampFormatted: string;
  pNo: string;
  userName: string;
  userRole: UserRole;
  action: string;
  pageOrFeature: string;
  deviceType: 'Computer' | 'Mobile' | 'Tablet';
  deviceDetails: string;
  screenResolution: string;
  ipOrSession: string;
}

export interface MonthlyMlrSheetPeriod {
  id: string;
  gxsNoDate: string;
  fromAm: string;
  toPm: string;
  days: number;
}

export interface MonthlyMlrSheetRow {
  id: string;
  pNo: string;
  name: string;
  rank: string;
  type: RankType;
  periods: MonthlyMlrSheetPeriod[];
  totalLeave: string;
  tjraGxsNoDate: string;
  tjraFromAm: string;
  tjraToPm: string;
  tjraStation: string;
  tjraDays: string;
  lraDays: string;
  remarks: string;
}

export interface StateEditHistoryEntry {
  id: string;
  editedByName: string;
  editedByPNo: string;
  editedByRank?: string;
  reason: string;
  editedAt: string;
  actionType?: 'edit' | 'delete' | 'reopen';
}

export interface MonthlyMlrSheetRecord {
  id: string;
  month: number;
  year: number;
  rankFilter: 'all' | 'officer' | 'sailor';
  divisionTitle: string;
  reportDate: string;
  rows: MonthlyMlrSheetRow[];
  approvalStatus: 'draft' | 'approved';
  approvedByName?: string;
  approvedByRank?: string;
  approvedByPNo?: string;
  approvedAt?: string;
  updatedByName?: string;
  updatedAt: string;
  editHistory?: StateEditHistoryEntry[];
  lastEditReason?: string;
}

export type PersonnelServiceStatus =
  | 'present'
  | 'absent'
  | 'leave'
  | 'ty_duty'
  | 'break_out'
  | 'awol'
  | 'hospital'
  | 'custody';

export interface DailyPersonnelStateSnapshotEntry {
  pNo: string;
  nameBn: string;
  nameEn: string;
  rank: string;
  rankBn: string;
  rankEn?: string;
  type: RankType;
  branchBn: string;
  appointmentBn?: string;
  baseUnitBn?: string;
  residenceType?: 'inside' | 'outside';
  dutyPostingType?: 'ship' | 'base';
  photoUrl?: string;
  serviceStatus: PersonnelServiceStatus;
  statusRemarks?: string;
  statusIncidentDate?: string;
  statusGxoRef?: string;
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
}

export interface DailyPersonnelStateSummary {
  total: number;
  present: number;
  absentTotal: number;
  officersTotal: number;
  officersPresent: number;
  officersAbsent: number;
  sailorsTotal: number;
  sailorsPresent: number;
  sailorsAbsent: number;
  leave: number;
}

export interface DailyPersonnelStateRecord {
  id: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD
  records: DailyPersonnelStateSnapshotEntry[];
  summary: DailyPersonnelStateSummary;
  createdAt: string;
  updatedAt: string;
  updatedByName?: string;
  updatedByPNo?: string;
  editHistory?: StateEditHistoryEntry[];
  lastEditReason?: string;
}

