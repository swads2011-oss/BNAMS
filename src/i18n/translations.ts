import { AppLanguage } from '../types/navy';

export interface Translations {
  // Navigation & Header
  appTitle: string;
  appSubtitle: string;
  tabDashboard: string;
  tabApplications: string;
  tabNewApp: string;
  tabArchive: string;
  tabDirectory: string;
  shipsAndBases: string;
  rulesGuide: string;
  addNewAccount: string;
  logout: string;
  login: string;
  switchUser: string;
  userRole: string;
  languageToggle: string;
  profilePhoto: string;
  changePhoto: string;
  uploadPhoto: string;
  removePhoto: string;

  // Login Screen
  loginPortalTitle: string;
  loginPortalSubtitle: string;
  loginInstruction: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  signInButton: string;
  loginErrorInvalid: string;
  adminCredentialsHint: string;
  adminAutoFill: string;
  availableAccountsList: string;
  noOtherAccountsNotice: string;

  // Dashboard
  welcomeBack: string;
  dashboardOverview: string;
  statTotalApps: string;
  statApproved: string;
  statUnderReview: string;
  statPromulgated: string;
  quickActions: string;
  createNewAppAction: string;
  viewAllAppsAction: string;
  viewArchiveAction: string;
  recentApplications: string;
  noRecentApps: string;

  // Applications List
  applicationsTitle: string;
  applicationsSubtitle: string;
  searchPlaceholder: string;
  filterCategory: string;
  filterStatus: string;
  allCategories: string;
  allStatuses: string;
  colTrackingNo: string;
  colApplicant: string;
  colCategory: string;
  colDate: string;
  colUrgency: string;
  colStatus: string;
  colActions: string;
  actionView: string;
  actionEdit: string;
  actionDelete: string;
  confirmDeleteTitle: string;
  confirmDeleteMsg: string;
  confirmDeleteBtn: string;
  cancelBtn: string;
  noApplicationsFound: string;
  applicantPhoto: string;

  // Application Form
  formTitle: string;
  formSubtitle: string;
  categoryTransfer: string;
  categoryTemporaryTransfer: string;
  categoryLeave: string;
  categoryMarriage: string;
  categoryEducation: string;
  categoryRetirement: string;
  categoryClothing: string;
  categoryOther: string;
  applicantInfoSection: string;
  applicantPNo: string;
  applicantName: string;
  applicantRank: string;
  applicantUnit: string;
  applicantPhone: string;
  applicantEmail: string;
  applicantPhotoUpload: string;
  applicantPhotoHint: string;
  urgencyRoutine: string;
  urgencyPriority: string;
  urgencyImmediate: string;
  justificationLabel: string;
  submitApplicationBtn: string;
  submittingBtn: string;
  resetFormBtn: string;
  appSubmitSuccess: string;

  // Details Modal
  modalTitle: string;
  workflowChain: string;
  genformPreviewTab: string;
  detailsTab: string;
  forwardBtn: string;
  approveBtn: string;
  rejectBtn: string;
  publishGenformBtn: string;
  printBtn: string;
  closeBtn: string;

  // User Management Directory
  directoryTitle: string;
  directorySubtitle: string;
  roleFilterAll: string;
  roleFilterAdmin: string;
  roleFilterCO: string;
  roleFilterDO: string;
  roleFilterCell: string;
  roleFilterApplicant: string;
  addUserBtn: string;
  colUserPhoto: string;
  colPNo: string;
  colName: string;
  colRank: string;
  colRole: string;
  colUnit: string;
  colContact: string;
  colPin: string;
  editUser: string;
  deleteUser: string;
  confirmDeleteUserMsg: string;

  // User Register / Edit Modal
  registerModalTitle: string;
  editUserModalTitle: string;
  selectRoleLabel: string;
  roleAdmin: string;
  roleCO: string;
  roleDO: string;
  roleSupplyOfficer: string;
  roleGenformCell: string;
  roleOfficer: string;
  roleSailor: string;
  userPhotoLabel: string;
  userPhotoHint: string;
  saveUserBtn: string;

  // Ships & Bases Manager
  shipsBasesTitle: string;
  shipsBasesSubtitle: string;
  addNewShipBaseLabel: string;
  shipBaseInputPlaceholder: string;
  addUnitBtn: string;
  unitSavedNotice: string;
  unitDeleteBtn: string;
  resetDefaultUnits: string;

  // Status Labels
  statusDraft: string;
  statusSubmitted: string;
  statusUnderReview: string;
  statusApproved: string;
  statusRejected: string;
  statusPromulgated: string;
}

export const translations: Record<AppLanguage, Translations> = {
  bn: {
    // Header & Navigation
    appTitle: 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম',
    appSubtitle: 'Bangladesh Navy Automation System',
    tabDashboard: 'ড্যাশবোর্ড',
    tabApplications: 'আবেদনসমূহ',
    tabNewApp: '+ নতুন আবেদন',
    tabArchive: 'জেনফর্ম আর্কাইভ',
    tabDirectory: 'ইউজার ও একাউন্টস',
    shipsAndBases: 'জাহাজ ও ঘাঁটি',
    rulesGuide: 'ইস্যু নির্দেশিকা',
    addNewAccount: '+ নতুন একাউন্ট',
    logout: 'লগআউট',
    login: 'লগইন',
    switchUser: 'ব্যবহারকারী পরিবর্তন',
    userRole: 'ভূমিকা',
    languageToggle: 'English',
    profilePhoto: 'প্রোফাইল ছবি',
    changePhoto: 'ছবি পরিবর্তন',
    uploadPhoto: 'ছবি আপলোড',
    removePhoto: 'ছবি অপসারণ',

    // Login Screen
    loginPortalTitle: 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম',
    loginPortalSubtitle: 'Bangladesh Navy Automation System',
    loginInstruction: 'পোর্টালে প্রবেশ করতে আপনার ইউজার নেম ও পাসওয়ার্ড লিখুন',
    usernameLabel: 'ইউজার নেম / পি.নং / ও.নং',
    usernamePlaceholder: 'যেমনঃ admin বা পি.নং',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
    signInButton: 'লগইন করুন',
    loginErrorInvalid: 'ভুল ইউজার নেম অথবা পাসওয়ার্ড! পুনরায় চেষ্টা করুন।',
    adminCredentialsHint: 'নৌবাহিনী সুরক্ষিত প্রবেশাধিকার',
    adminAutoFill: 'অনুমোদিত ইউজার নেম ও পাসওয়ার্ড দিয়ে প্রবেশ করুন',
    availableAccountsList: 'সিস্টেমে বিদ্যমান অন্যান্য একাউন্টসমূহ',
    noOtherAccountsNotice: 'বাংলাদেশ নৌবাহিনীর দায়িত্বপ্রাপ্ত সকল কর্মকর্তা ও নাবিকদের স্ব-স্ব ইউজার নেম ও পাসওয়ার্ড দিয়ে সিস্টেমে লগইন করার জন্য অনুরোধ করা যাচ্ছে।',

    // Dashboard
    welcomeBack: 'স্বাগতম',
    dashboardOverview: 'নৌবাহিনী সাধারণ তথ্য ও জেনফর্ম মনিটরিং ওভারভিউ',
    statTotalApps: 'মোট আবেদন',
    statApproved: 'অনুমোদিত',
    statUnderReview: 'সুপারিশাধীন',
    statPromulgated: 'জেনফর্মে প্রকাশিত',
    quickActions: 'দ্রুত অ্যাকশন',
    createNewAppAction: 'নতুন আবেদন দাখিল করুন',
    viewAllAppsAction: 'সকল আবেদন পর্যবেক্ষণ',
    viewArchiveAction: 'প্রকাশিত জেনফর্ম আর্কাইভ',
    recentApplications: 'সাম্প্রতিক দাখিলকৃত আবেদনসমূহ',
    noRecentApps: 'কোনো আবেদন পাওয়া যায়নি',

    // Applications List
    applicationsTitle: 'দাখিলকৃত সকল আবেদন',
    applicationsSubtitle: 'নৌ পার্সোনেলদের সাধারণ তথ্য সংক্রান্ত আবেদন ও নিষ্পত্তির বিবরণী',
    searchPlaceholder: 'পি.নং, নাম, ট্র্যাকিং নম্বর বা জাহাজ দিয়ে খুঁজুন...',
    filterCategory: 'সকল ক্যাটাগরি',
    filterStatus: 'সকল স্ট্যাটাস',
    allCategories: 'সকল ক্যাটাগরি',
    allStatuses: 'সকল স্ট্যাটাস',
    colTrackingNo: 'ট্র্যাকিং নং',
    colApplicant: 'আবেদনকারী ও ছবি',
    colCategory: 'আবেদনের ধরন',
    colDate: 'দাখিলের তারিখ',
    colUrgency: 'জরুরি মাত্রা',
    colStatus: 'অবস্থা',
    colActions: 'কার্যক্রম',
    actionView: 'বিস্তারিত',
    actionEdit: 'সংশোধন',
    actionDelete: 'মুছে ফেলুন',
    confirmDeleteTitle: 'আবেদন মুছে ফেলার নিশ্চয়তা',
    confirmDeleteMsg: 'আপনি কি নিশ্চিতভাবে এই আবেদনটি মুছে ফেলতে চান? এটি স্থায়ীভাবে ডিলিট হয়ে যাবে।',
    confirmDeleteBtn: 'হ্যাঁ, মুছে ফেলুন',
    cancelBtn: 'বাতিল',
    noApplicationsFound: 'কোনো আবেদন পাওয়া যায়নি। নতুন আবেদন করতে উপরে ক্লিক করুন।',
    applicantPhoto: 'আবেদনকারীর ছবি',

    // Application Form
    formTitle: 'নতুন আবেদন দাখিল ফর্ম',
    formSubtitle: 'বাংলাদেশ নৌবাহিনী সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) জারি ও অনুমোদনের নিমিত্তে',
    categoryTransfer: 'স্থায়ী বদলি ও পদায়ন',
    categoryTemporaryTransfer: 'অস্থায়ী বদলি (TAD)',
    categoryLeave: 'ছুটি মঞ্জুরি',
    categoryMarriage: 'বিবাহ ভাতার আবেদন',
    categoryEducation: 'শিক্ষা ভাতা (সিইএ)',
    categoryRetirement: 'অবসর / এলপিআর',
    categoryClothing: 'সরকারি ক্লোথিং আইটেম পরিবর্তন',
    categoryOther: 'অন্যান্য আবেদন',
    applicantInfoSection: 'আবেদনকারীর পরিচিতি ও ছবি',
    applicantPNo: 'পি.নং / ও.নং',
    applicantName: 'আবেদনকারীর নাম',
    applicantRank: 'পদবি',
    applicantUnit: 'বর্তমান জাহাজ / ঘাঁটি',
    applicantPhone: 'মোবাইল নম্বর',
    applicantEmail: 'ইমেইল এড্রেস',
    applicantPhotoUpload: 'আবেদনকারীর ছবি আপলোড (পাসপোর্ট সাইজ)',
    applicantPhotoHint: 'ইউজার প্রোফাইল থেকে ছবি নিতে পারেন অথবা নতুন ছবি আপলোড করুন (JPG, PNG, WebP)',
    urgencyRoutine: 'সাধারণ (Routine)',
    urgencyPriority: 'জরুরি (Priority)',
    urgencyImmediate: 'অবিলম্বে (Immediate)',
    justificationLabel: 'আবেদনের বিবরণ ও যৌক্তিকতা',
    submitApplicationBtn: 'আবেদন দাখিল করুন',
    submittingBtn: 'দাখিল হচ্ছে...',
    resetFormBtn: 'রিসেট',
    appSubmitSuccess: 'আবেদন সফলভাবে দাখিল করা হয়েছে!',

    // Details Modal
    modalTitle: 'আবেদনের সম্পূর্ণ বিবরণী ও অনুমোদন চেইন',
    workflowChain: 'অনুমোদন ও সুপারিশ চেইন',
    genformPreviewTab: 'অফিসিয়াল জেনফর্ম প্রিভিউ',
    detailsTab: 'আবেদন তথ্য ও দলিল',
    forwardBtn: 'সুপারিশসহ অগ্রগামী করুন',
    approveBtn: 'চূড়ান্ত অনুমোদন দিন',
    rejectBtn: 'প্রত্যাখ্যান করুন',
    publishGenformBtn: 'জেনফর্ম জারি করুন',
    printBtn: 'প্রিন্ট / ডাউনলোড',
    closeBtn: 'বন্ধ করুন',

    // User Management Directory
    directoryTitle: 'ঘাটি পার্সোনেল ও ব্যবহারকারী একাউন্ট ব্যবস্থাপনা',
    directorySubtitle: 'এডমিন কর্তৃক অধিনায়ক, বিভাগীয় কর্মকর্তা, জেনফর্ম সেল ও আবেদনকারীদের একাউন্ট ও ছবি পরিচালনা',
    roleFilterAll: 'সকল ব্যবহারকারী',
    roleFilterAdmin: 'অ্যাডমিন',
    roleFilterCO: 'অধিনায়ক (CO)',
    roleFilterDO: 'বিভাগীয় কর্মকর্তা (DO)',
    roleFilterCell: 'জেনফর্ম সেল',
    roleFilterApplicant: 'আবেদনকারী কর্মকর্তা/নাবিক',
    addUserBtn: '+ নতুন ইউজার একাউন্ট তৈরি করুন',
    colUserPhoto: 'ছবি',
    colPNo: 'পি.নং / ইউজার',
    colName: 'নাম (বাংলা / ইংরেজি)',
    colRank: 'পদবি ও শাখা',
    colRole: 'নিযুক্ত ভূমিকা',
    colUnit: 'জাহাজ / ঘাঁটি',
    colContact: 'যোগাযোগ',
    colPin: 'পাসওয়ার্ড / পিন',
    editUser: 'সম্পাদনা',
    deleteUser: 'মুছুন',
    confirmDeleteUserMsg: 'আপনি কি নিশ্চিতভাবে এই একাউন্টটি মুছে ফেলতে চান?',

    // User Register / Edit Modal
    registerModalTitle: 'নতুন ইউজার একাউন্ট তৈরি করুন (এডমিন প্যানেল)',
    editUserModalTitle: 'ইউজার একাউন্ট ও ছবি সম্পাদনা',
    selectRoleLabel: 'একাউন্টের ভূমিকা (Role)',
    roleAdmin: 'সুপার অ্যাডমিন (System Administrator)',
    roleCO: 'অধিনায়ক (Commanding Officer - CO)',
    roleDO: 'বিভাগীয় কর্মকর্তা (Divisional / Staff Officer - DO)',
    roleGenformCell: 'জেনফর্ম ইস্যু সেল (Genform Issue Cell)',
    roleSupplyOfficer: 'সরবরাহ কর্মকর্তা (Supply Officer)',
    roleOfficer: 'আবেদনকারী কর্মকর্তা (Applicant Officer)',
    roleSailor: 'আবেদনকারী নাবিক (Applicant Sailor)',
    userPhotoLabel: 'ব্যবহারকারীর ছবি আপলোড (Uniform / Profile Photo)',
    userPhotoHint: 'পাসপোর্ট সাইজ বা ইউনিফর্ম পরা ছবি আপলোড করুন',
    saveUserBtn: 'একাউন্ট সংরক্ষণ করুন',

    // Ships & Bases Manager
    shipsBasesTitle: 'বাংলাদেশ নৌবাহিনী জাহাজ ও ঘাঁটি ব্যবস্থাপনা',
    shipsBasesSubtitle: 'জাহাজ, ঘাঁটি, প্রতিষ্ঠান ও নৌ সদর দপ্তরের তালিকা সংরক্ষণ ও নতুন সংযোজন',
    addNewShipBaseLabel: 'নতুন জাহাজ বা ঘাঁটির নাম লিখুন',
    shipBaseInputPlaceholder: 'যেমনঃ বাঃ নৌঃ জাঃ শের-ই-বাংলা অথবা BNS PROTTOY',
    addUnitBtn: '+ তালিকায় যোগ করুন',
    unitSavedNotice: 'নতুন ঘাঁটির নাম ব্রাউজারের মেমরিতে স্থায়ীভাবে সংরক্ষিত হবে',
    unitDeleteBtn: 'মুছুন',
    resetDefaultUnits: 'ডিফল্ট তালিকায় ফিরিয়ে নিন',

    // Status Labels
    statusDraft: 'খসড়া',
    statusSubmitted: 'দাখিলকৃত',
    statusUnderReview: 'সুপারিশাধীন',
    statusApproved: 'অনুমোদিত',
    statusRejected: 'প্রত্যাখ্যাত',
    statusPromulgated: 'জেনফর্মে প্রকাশিত',
  },

  en: {
    // Header & Navigation
    appTitle: 'Bangladesh Navy Automation System',
    appSubtitle: 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম',
    tabDashboard: 'Dashboard',
    tabApplications: 'Applications',
    tabNewApp: '+ New Application',
    tabArchive: 'Genform Archive',
    tabDirectory: 'Personnel & Users',
    shipsAndBases: 'Ships & Bases',
    rulesGuide: 'Issue Rules',
    addNewAccount: '+ New Account',
    logout: 'Logout',
    login: 'Login',
    switchUser: 'Switch User',
    userRole: 'Role',
    languageToggle: 'বাংলা',
    profilePhoto: 'Profile Photo',
    changePhoto: 'Change Photo',
    uploadPhoto: 'Upload Photo',
    removePhoto: 'Remove Photo',

    // Login Screen
    loginPortalTitle: 'Bangladesh Navy Automation System',
    loginPortalSubtitle: 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম',
    loginInstruction: 'Please enter your username and password to log in',
    usernameLabel: 'Username / P.No / O.No',
    usernamePlaceholder: 'e.g. admin or P.No',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    signInButton: 'Sign In',
    loginErrorInvalid: 'Invalid username or password! Please try again.',
    adminCredentialsHint: 'Bangladesh Navy Secure Access',
    adminAutoFill: 'Sign in with designated username and password',
    availableAccountsList: 'Registered User IDs in System',
    noOtherAccountsNotice: 'Authorized personnel are requested to log in using their respective username and password.',

    // Dashboard
    welcomeBack: 'Welcome',
    dashboardOverview: 'Navy General Information & Genform Monitoring Overview',
    statTotalApps: 'Total Applications',
    statApproved: 'Approved',
    statUnderReview: 'Under Review',
    statPromulgated: 'Promulgated in Genform',
    quickActions: 'Quick Actions',
    createNewAppAction: 'Submit New Application',
    viewAllAppsAction: 'View All Applications',
    viewArchiveAction: 'Official Genform Archive',
    recentApplications: 'Recent Submissions',
    noRecentApps: 'No applications found',

    // Applications List
    applicationsTitle: 'All Submitted Applications',
    applicationsSubtitle: 'Navy personnel general information requests & dispatch records',
    searchPlaceholder: 'Search by P.No, name, tracking number or ship...',
    filterCategory: 'All Categories',
    filterStatus: 'All Statuses',
    allCategories: 'All Categories',
    allStatuses: 'All Statuses',
    colTrackingNo: 'Tracking No',
    colApplicant: 'Applicant & Photo',
    colCategory: 'Category',
    colDate: 'Submission Date',
    colUrgency: 'Urgency',
    colStatus: 'Status',
    colActions: 'Actions',
    actionView: 'Details',
    actionEdit: 'Edit',
    actionDelete: 'Delete',
    confirmDeleteTitle: 'Confirm Application Deletion',
    confirmDeleteMsg: 'Are you sure you want to delete this application? This action cannot be undone.',
    confirmDeleteBtn: 'Yes, Delete',
    cancelBtn: 'Cancel',
    noApplicationsFound: 'No applications found. Click above to submit a new application.',
    applicantPhoto: 'Applicant Photo',

    // Application Form
    formTitle: 'Submit New Application Form',
    formSubtitle: 'For Bangladesh Navy General Information (Form BN-238) issuance & approval',
    categoryTransfer: 'Permanent Transfer',
    categoryTemporaryTransfer: 'Temporary Duty (TAD)',
    categoryLeave: 'Leave Grant',
    categoryMarriage: 'Marriage Allowance Application',
    categoryEducation: 'Education Allowance (CEA)',
    categoryRetirement: 'Retirement / LPR',
    categoryClothing: 'Govt. Clothing Item Exchange',
    categoryOther: 'Other / Miscellaneous',
    applicantInfoSection: 'Applicant Identity & Photo',
    applicantPNo: 'P.No / O.No',
    applicantName: 'Applicant Name',
    applicantRank: 'Rank',
    applicantUnit: 'Current Ship / Base',
    applicantPhone: 'Phone Number',
    applicantEmail: 'Email Address',
    applicantPhotoUpload: 'Upload Applicant Passport Photo',
    applicantPhotoHint: 'Select from profile or upload new photo (JPG, PNG, WebP)',
    urgencyRoutine: 'Routine',
    urgencyPriority: 'Priority',
    urgencyImmediate: 'Immediate',
    justificationLabel: 'Application Details & Justification',
    submitApplicationBtn: 'Submit Application',
    submittingBtn: 'Submitting...',
    resetFormBtn: 'Reset',
    appSubmitSuccess: 'Application submitted successfully!',

    // Details Modal
    modalTitle: 'Application Record & Approval Chain',
    workflowChain: 'Approval & Recommendation Chain',
    genformPreviewTab: 'Official Genform Preview',
    detailsTab: 'Application Details & Docs',
    forwardBtn: 'Forward with Recommendation',
    approveBtn: 'Grant Final Approval',
    rejectBtn: 'Reject Application',
    publishGenformBtn: 'Promulgate Genform',
    printBtn: 'Print / Download',
    closeBtn: 'Close',

    // User Management Directory
    directoryTitle: 'Base Personnel & User Accounts Directory',
    directorySubtitle: 'Manage Commanding Officers, Divisional Officers, Genform Cell, and Applicants with Photos',
    roleFilterAll: 'All Users',
    roleFilterAdmin: 'Admin',
    roleFilterCO: 'Commanding Officer (CO)',
    roleFilterDO: 'Divisional Officer (DO)',
    roleFilterCell: 'Genform Cell',
    roleFilterApplicant: 'Applicants (Officers/Sailors)',
    addUserBtn: '+ Create New User Account',
    colUserPhoto: 'Photo',
    colPNo: 'P.No / User',
    colName: 'Name (BN / EN)',
    colRank: 'Rank & Branch',
    colRole: 'Assigned Role',
    colUnit: 'Ship / Base',
    colContact: 'Contact',
    colPin: 'Password / PIN',
    editUser: 'Edit',
    deleteUser: 'Delete',
    confirmDeleteUserMsg: 'Are you sure you want to delete this account?',

    // User Register / Edit Modal
    registerModalTitle: 'Create New User Account (Admin Panel)',
    editUserModalTitle: 'Edit User Account & Photo',
    selectRoleLabel: 'Account Role',
    roleAdmin: 'Super Admin (System Administrator)',
    roleCO: 'Commanding Officer (CO)',
    roleDO: 'Divisional / Staff Officer (DO)',
    roleGenformCell: 'Genform Issue Cell',
    roleSupplyOfficer: 'Supply Officer',
    roleOfficer: 'Applicant Officer',
    roleSailor: 'Applicant Sailor',
    userPhotoLabel: 'Upload User Photo (Uniform / Passport)',
    userPhotoHint: 'Upload passport size or uniform profile photo',
    saveUserBtn: 'Save Account',

    // Ships & Bases Manager
    shipsBasesTitle: 'Bangladesh Navy Ships & Bases Management',
    shipsBasesSubtitle: 'Manage ships, bases, training centers, and headquarters units with persistence',
    addNewShipBaseLabel: 'Enter New Ship or Base Name',
    shipBaseInputPlaceholder: 'e.g. BNS SHER-E-BANGLA or BNS PROTTOY',
    addUnitBtn: '+ Add to List',
    unitSavedNotice: 'New unit names are permanently stored in browser memory',
    unitDeleteBtn: 'Delete',
    resetDefaultUnits: 'Reset to Defaults',

    // Status Labels
    statusDraft: 'Draft',
    statusSubmitted: 'Submitted',
    statusUnderReview: 'Under Review',
    statusApproved: 'Approved',
    statusRejected: 'Rejected',
    statusPromulgated: 'Promulgated in Genform',
  },
};
