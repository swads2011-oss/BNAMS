import React, { useState } from 'react';
import {
  UserRoleProfile,
  ChildRecord,
  EducationRecord,
  MilitaryCourseRecord,
} from '../types/navy';
import { PhotoUploadInput } from './PhotoUploadInput';
import { SignatureUploadInput } from './SignatureUploadInput';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDMY } from '../utils/dateHelper';
import {
  GRADE_DEFINITIONS,
  JSI_PAY_DIRECTIVE_LABEL_BN,
  JSI_01_2026_RANK_PRESETS,
  getGradeInfo,
  getDailyAllowanceRate,
  getTravellingAllowanceRatePerKm,
  inferDefaultGradeFromUser,
  toBengaliDigits,
} from '../utils/taDaPolicyHelper';
import {
  evaluateMlrEligibility,
  resolveDutyPostingType,
  resolveResidenceType,
} from '../utils/mlrHelper';
import { BiodataSheetModal } from './BiodataSheetModal';
import {
  User,
  X,
  CheckCircle2,
  KeyRound,
  Award,
  Plus,
  Trash2,
  ChevronDown,
  Users,
  GraduationCap,
  Printer,
  Home,
  Ship,
} from 'lucide-react';

interface UserProfileModalProps {
  user: UserRoleProfile;
  onSave: (updatedUser: UserRoleProfile) => void;
  onClose: () => void;
}

const EXAM_NAME_PRESETS = [
  'এসএসসি / দাখিল / সমমান',
  'এইচএসসি / আলিম / সমমান',
  'ডিপ্লোমা ইন ইঞ্জিনিয়ারিং',
  'স্নাতক (বিএসসি / বিএ / বিকম / সমমান)',
  'স্নাতকোত্তর (এমএসসি / এমএ / এমবিএ)',
  'অন্যান্য',
];

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  onSave,
  onClose,
}) => {
  const { language } = useLanguage();
  const isApplicant =
    user.role === 'applicant_officer' || user.role === 'applicant_sailor';

  // Basic info
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || '');
  const [signatureUrl, setSignatureUrl] = useState(user.signatureUrl || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [email, setEmail] = useState(user.email || '');
  const [pin, setPin] = useState(user.pin || '');

  // Comprehensive Profile Details requested by user
  const [religion, setReligion] = useState(user.religion || 'ইসলাম');
  const [dob, setDob] = useState(user.dob || '');
  const [age, setAge] = useState(user.age || '২৯');
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup || 'B+');
  const [heightFeet, setHeightFeet] = useState(user.heightFeet || '৫');
  const [heightInches, setHeightInches] = useState(user.heightInches || '৬');
  const [ethnicity, setEthnicity] = useState(user.ethnicity || 'ইসলাম');
  const [presentAddress, setPresentAddress] = useState(user.presentAddress || '');
  const [permanentAddress, setPermanentAddress] = useState(user.permanentAddress || '');
  const [fatherName, setFatherName] = useState(user.fatherName || '');
  const [motherName, setMotherName] = useState(user.motherName || '');
  const [spouseName, setSpouseName] = useState(user.spouseName || '');
  const [spouseNameEn, setSpouseNameEn] = useState(user.spouseNameEn || '');
  const [childrenNames, setChildrenNames] = useState(user.childrenNames || '');
  const [childrenList, setChildrenList] = useState<ChildRecord[]>(
    Array.isArray(user.childrenList) ? user.childrenList : []
  );
  const [isChildrenDropdownOpen, setIsChildrenDropdownOpen] = useState<boolean>(
    Array.isArray(user.childrenList) && user.childrenList.length > 0
  );

  const [educationalQualifications, setEducationalQualifications] = useState(
    user.educationalQualifications || ''
  );
  const [educationRecords, setEducationRecords] = useState<EducationRecord[]>(
    Array.isArray(user.educationRecords) && user.educationRecords.length > 0
      ? user.educationRecords
      : [
          {
            id: `edu_${Date.now()}_1`,
            examName: 'এসএসসি / দাখিল / সমমান',
            institution: '',
            passingYear: '',
            gpaOrResult: '',
          },
        ]
  );

  const [militaryCourses, setMilitaryCourses] = useState(user.militaryCourses || '');
  const [courseRecords, setCourseRecords] = useState<MilitaryCourseRecord[]>(
    Array.isArray(user.courseRecords) && user.courseRecords.length > 0
      ? user.courseRecords
      : [
          {
            id: `crs_${Date.now()}_1`,
            courseName: '',
            institute: '',
            year: '',
            result: '',
          },
        ]
  );

  const [medicalCategory, setMedicalCategory] = useState(user.medicalCategory || 'A1');
  const [emergencyContact, setEmergencyContact] = useState(user.emergencyContact || '');
  const [nidNumber, setNidNumber] = useState(user.nidNumber || '');

  // Pay Grade, Basic Pay & Bank Details (for TA/DA & Biodata)
  const initialGradeNum =
    user.payGradeNum || inferDefaultGradeFromUser(user.type || 'sailor', user.rank);
  const initialGradeInfo = getGradeInfo(initialGradeNum);
  const [payGradeNum, setPayGradeNum] = useState<number>(initialGradeNum);
  const [basicPay, setBasicPay] = useState<string>(
    user.basicPay ? String(user.basicPay) : String(initialGradeInfo.defaultBasicPay)
  );
  const [payScale, setPayScale] = useState<string>(
    user.payScale || initialGradeInfo.payScale
  );
  const [bankName, setBankName] = useState<string>(
    user.bankName || 'ট্রাষ্ট ব্যাংক লিঃ, কাফরুল শাখা, ঢাকা'
  );
  const [bankAccountNo, setBankAccountNo] = useState<string>(user.bankAccountNo || '');

  // Residence (Inside/Outside) & Duty Posting (Ship/Base) for MLR & Biodata
  const [residenceType, setResidenceType] = useState<'inside' | 'outside'>(() =>
    resolveResidenceType(user.residenceType)
  );
  const [dutyPostingType, setDutyPostingType] = useState<'ship' | 'base'>(() =>
    resolveDutyPostingType(user.dutyPostingType, user.baseUnitBn)
  );
  const [showBiodataModal, setShowBiodataModal] = useState(false);

  const [activeTab, setActiveTab] = useState<'personal' | 'service' | 'credentials'>('personal');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const currentGradeInfo = getGradeInfo(payGradeNum);
  const mlrPreview = evaluateMlrEligibility({
    type: user.type,
    residenceType,
    dutyPostingType,
    baseUnitBn: user.baseUnitBn,
  });

  const handleGradeChange = (newGrade: number) => {
    setPayGradeNum(newGrade);
    const info = getGradeInfo(newGrade);
    setPayScale(info.payScale);
    setBasicPay(String(info.defaultBasicPay));
  };

  // Auto-calculate age if DOB is selected
  const handleDobChange = (newDob: string) => {
    setDob(newDob);
    if (newDob) {
      try {
        const birthDate = new Date(newDob);
        const diff = Date.now() - birthDate.getTime();
        const ageDt = new Date(diff);
        const calculatedAge = Math.abs(ageDt.getUTCFullYear() - 1970);
        if (!isNaN(calculatedAge) && calculatedAge > 0 && calculatedAge < 90) {
          setAge(calculatedAge.toString());
        }
      } catch {
        // fallback
      }
    }
  };

  // Child Inclusion handlers
  const handleAddChild = (defaultGender: 'ছেলে (Son)' | 'মেয়ে (Daughter)' = 'ছেলে (Son)') => {
    setIsChildrenDropdownOpen(true);
    setChildrenList((prev) => [
      ...prev,
      {
        id: `child_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        nameEn: '',
        dob: '',
        gender: defaultGender,
      },
    ]);
  };

  const handleChildActionDropdown = (action: string) => {
    if (action === 'add_son') {
      handleAddChild('ছেলে (Son)');
    } else if (action === 'add_daughter') {
      handleAddChild('মেয়ে (Daughter)');
    } else if (action === 'toggle_list') {
      setIsChildrenDropdownOpen((prev) => !prev);
    }
  };

  // Education Table handlers
  const handleAddEducationRow = () => {
    setEducationRecords((prev) => [
      ...prev,
      {
        id: `edu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        examName: 'এইচএসসি / আলিম / সমমান',
        institution: '',
        passingYear: '',
        gpaOrResult: '',
      },
    ]);
  };

  // Course Table handlers
  const handleAddCourseRow = () => {
    setCourseRecords((prev) => [
      ...prev,
      {
        id: `crs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        courseName: '',
        institute: '',
        year: '',
        result: '',
      },
    ]);
  };

  const buildUpdatedProfile = (): UserRoleProfile => {
    const cleanedChildren = childrenList.filter(
      (c) => c.name.trim() || (c.nameEn && c.nameEn.trim()) || c.dob.trim()
    );
    const formattedChildrenSummary =
      cleanedChildren.length > 0
        ? cleanedChildren
            .map(
              (c, i) =>
                `${i + 1}. ${c.name.trim() || c.nameEn?.trim() || 'নাম উল্লেখ নেই'}${
                  c.name.trim() && c.nameEn?.trim() ? ` (${c.nameEn.trim()})` : ''
                } (${c.gender}${c.dob ? `, জন্ম: ${formatDateDMY(c.dob)}` : ''})`
            )
            .join(', ')
        : childrenNames.trim();

    const cleanedEducation = educationRecords.filter(
      (ed) =>
        ed.institution.trim() || ed.passingYear.trim() || ed.gpaOrResult.trim()
    );
    const formattedEduSummary =
      cleanedEducation.length > 0
        ? cleanedEducation
            .map(
              (ed) =>
                `${ed.examName} - ${ed.institution || '-'} (${ed.passingYear || '-'}, জিপিএ/ফলাফল: ${ed.gpaOrResult || '-'})`
            )
            .join('; ')
        : educationalQualifications.trim();

    const cleanedCourses = courseRecords.filter(
      (cr) => cr.courseName.trim() || cr.institute.trim() || cr.year.trim() || cr.result.trim()
    );
    const formattedCourseSummary =
      cleanedCourses.length > 0
        ? cleanedCourses
            .map(
              (cr) =>
                `${cr.courseName || '-'} (${cr.institute || '-'}, সাল: ${cr.year || '-'}, ফলাফল: ${cr.result || '-'})`
            )
            .join('; ')
        : militaryCourses.trim();

    return {
      ...user,
      photoUrl,
      signatureUrl,
      phone: phone.trim(),
      email: email.trim(),
      pin: pin.trim(),

      religion,
      dob,
      age,
      bloodGroup,
      heightFeet,
      heightInches,
      ethnicity,
      presentAddress: presentAddress.trim(),
      permanentAddress: permanentAddress.trim(),
      fatherName: fatherName.trim(),
      motherName: motherName.trim(),
      spouseName: spouseName.trim(),
      spouseNameEn: spouseNameEn.trim(),
      childrenNames: formattedChildrenSummary,
      childrenList: cleanedChildren,
      educationalQualifications: formattedEduSummary,
      educationRecords: cleanedEducation,
      militaryCourses: formattedCourseSummary,
      courseRecords: cleanedCourses,
      medicalCategory,
      emergencyContact: emergencyContact.trim(),
      nidNumber: nidNumber.trim(),
      payGrade: currentGradeInfo.labelBn,
      payGradeNum,
      basicPay: basicPay.trim(),
      payScale: payScale.trim(),
      bankName: bankName.trim(),
      bankAccountNo: bankAccountNo.trim(),
      residenceType,
      dutyPostingType,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = buildUpdatedProfile();
    onSave(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="shrink-0 px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-800 flex items-center justify-center text-amber-400 font-bold">
              {user.photoUrl ? (
                <img src={user.photoUrl} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                <User className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">{user.nameBn}</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-700/60">
                  {user.type === 'officer' ? 'P.No' : 'O.No'}: {user.pNo}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {user.rankBn} ({user.rank}) · {user.appointmentBn} · {user.baseUnitBn?.split('(')[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBiodataModal(true)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              title="নিজস্ব সার্ভিস বায়োডাটা PDF আকারে দেখুন ও প্রিন্ট করুন"
            >
              <Printer className="w-3.5 h-3.5" />
              বায়োডাটা PDF এক্সপোর্ট
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="shrink-0 flex border-b border-slate-200 bg-slate-50 px-6 pt-2 gap-4 text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'personal'
                ? 'border-blue-900 text-blue-950 font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5 text-blue-900" />
            ব্যক্তিগত ও পারিবারিক তথ্য
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('service')}
            className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'service'
                ? 'border-blue-900 text-blue-950 font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-blue-900" />
            শিক্ষা, কোর্স ও সার্ভিস তথ্য
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'credentials'
                ? 'border-blue-900 text-blue-950 font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 text-blue-900" />
            স্বাক্ষর, ছবি ও সিকিউরিটি
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4 text-xs bg-white">
          {savedSuccess && (
            <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-lg flex items-center gap-2 font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {language === 'bn'
                ? 'আপনার প্রোফাইল তথ্য সফলভাবে সংরক্ষিত ও আপডেট হয়েছে!'
                : 'Profile information saved and updated successfully!'}
            </div>
          )}

          {/* TAB 1: Personal & Family Information */}
          {activeTab === 'personal' && (
            <div className="space-y-4">
              {/* Residence (Inside/Outside) & Current Duty Posting (Ship/Base) Dropdowns */}
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-blue-900" />
                      বসবাসের ধরন (Living Status - ভিতরে / বাহিরে):
                    </label>
                    <select
                      value={residenceType}
                      onChange={(e) => setResidenceType(e.target.value as 'inside' | 'outside')}
                      className="w-full p-2 border border-amber-300 rounded-lg bg-white font-bold text-slate-900 text-xs"
                    >
                      <option value="inside">ভিতরে বসবাসকারী (Inside Living / ব্যারাক বা সরকারি বাসা)</option>
                      <option value="outside">বাহিরে বসবাসকারী (Outside Living / MLR প্রাপ্যতা যাচাই)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                      <Ship className="w-3.5 h-3.5 text-blue-900" />
                      বর্তমান কর্মস্থল (জাহাজে নাকি ঘাঁটিতে কর্মরত):
                    </label>
                    <select
                      value={dutyPostingType}
                      onChange={(e) => setDutyPostingType(e.target.value as 'ship' | 'base')}
                      className="w-full p-2 border border-amber-300 rounded-lg bg-white font-bold text-slate-900 text-xs"
                    >
                      <option value="base">ঘাঁটিতে কর্মরত (Serving at Naval Base)</option>
                      <option value="ship">জাহাজে কর্মরত (Serving on Ship)</option>
                    </select>
                  </div>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold flex flex-wrap items-center justify-between gap-2 ${
                    mlrPreview.eligible
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-100 border-slate-300 text-slate-700'
                  }`}
                >
                  <span>রসদ ভাতা (MLR) প্রাপ্যতার অবস্থা: {mlrPreview.reasonBn}</span>
                  <span className="font-mono text-[10px]">
                    {mlrPreview.eligible ? 'ENTITLED (MLR)' : 'NOT ENTITLED'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Religion */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">ধর্ম (Religion):</label>
                  <select
                    value={religion}
                    onChange={(e) => setReligion(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  >
                    <option value="ইসলাম">ইসলাম (Islam)</option>
                    <option value="সনাতন (হিন্দু)">সনাতন (Hindu)</option>
                    <option value="বৌদ্ধ">বৌদ্ধ (Buddhist)</option>
                    <option value="খ্রিস্টান">খ্রিস্টান (Christian)</option>
                    <option value="অন্যান্য">অন্যান্য (Other)</option>
                  </select>
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">জন্ম তারিখ (DOB):</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => handleDobChange(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-xs"
                  />
                </div>

                {/* Age */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">বয়স (Age):</label>
                  <input
                    type="text"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="যেমন: ২৯ বছর"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Blood Group */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">রক্তের গ্রুপ (Blood Group):</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono font-bold"
                  >
                    <option value="A+">A (+ve)</option>
                    <option value="A-">A (-ve)</option>
                    <option value="B+">B (+ve)</option>
                    <option value="B-">B (-ve)</option>
                    <option value="O+">O (+ve)</option>
                    <option value="O-">O (-ve)</option>
                    <option value="AB+">AB (+ve)</option>
                    <option value="AB-">AB (-ve)</option>
                  </select>
                </div>

                {/* Height: Feet & Inches */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">উচ্চতা - ফুট (Feet):</label>
                  <input
                    type="number"
                    min="4"
                    max="7"
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">উচ্চতা - ইঞ্চি (Inches):</label>
                  <input
                    type="number"
                    min="0"
                    max="11"
                    value={heightInches}
                    onChange={(e) => setHeightInches(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Ethnicity */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">জাতি (Ethnicity/Nationality):</label>
                  <input
                    type="text"
                    value={ethnicity}
                    onChange={(e) => setEthnicity(e.target.value)}
                    placeholder="যেমন: ইসলাম / বাঙ্গালী"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>

                {/* NID Number */}
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">জাতীয় পরিচয়পত্র নম্বর (NID):</label>
                  <input
                    type="text"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="১০ বা ১৭ ডিজিটের এনআইডি"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Parents */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">পিতার নাম (Father's Name):</label>
                  <input
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="পিতার পূর্ণ নাম..."
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">মাতার নাম (Mother's Name):</label>
                  <input
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="মাতার পূর্ণ নাম..."
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Spouse (Bilingual Bengali & English) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    স্ত্রীর/স্বামীর নাম (বাংলা):
                  </label>
                  <input
                    type="text"
                    value={spouseName}
                    onChange={(e) => setSpouseName(e.target.value)}
                    placeholder="যেমন: মোসাঃ ফাতেমা আক্তার"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Spouse Name (English):
                  </label>
                  <input
                    type="text"
                    value={spouseNameEn}
                    onChange={(e) => setSpouseNameEn(e.target.value)}
                    placeholder="e.g. Mst. Fatema Akter"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Child Inclusion Dropdown & Structured List */}
              <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIsChildrenDropdownOpen((prev) => !prev)}
                    className="flex items-center gap-2 font-bold text-blue-950 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-blue-900" />
                    <span>সন্তানের নাম অন্তর্ভুক্তি (Children List: {childrenList.length} জন)</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        isChildrenDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <div className="flex items-center gap-2">
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleChildActionDropdown(e.target.value);
                        }
                      }}
                      className="px-2.5 py-1.5 border border-blue-300 rounded-lg bg-white text-blue-950 font-semibold text-xs cursor-pointer"
                    >
                      <option value="">-- সন্তান অন্তর্ভুক্তি ড্রপডাউন --</option>
                      <option value="add_son">+ নতুন সন্তান যোগ করুন (ছেলে)</option>
                      <option value="add_daughter">+ নতুন সন্তান যোগ করুন (মেয়ে)</option>
                      <option value="toggle_list">
                        {isChildrenDropdownOpen ? 'তালিকা সংকুচিত করুন' : 'তালিকা প্রদর্শন করুন'}
                      </option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleAddChild('ছেলে (Son)')}
                      className="px-2.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber-300" />
                      সন্তান যোগ
                    </button>
                  </div>
                </div>

                {isChildrenDropdownOpen && (
                  <div className="space-y-2 pt-1">
                    {childrenList.length === 0 ? (
                      <div className="p-3 bg-white rounded-lg border border-dashed border-blue-200 text-center text-slate-500">
                        এখনও কোনো সন্তানের তথ্য যুক্ত করা হয়নি। উপরের ড্রপডাউন বা "+ সন্তান যোগ" বাটনে ক্লিক করুন।
                      </div>
                    ) : (
                      <div className="overflow-x-auto bg-white rounded-lg border border-blue-200">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                            <tr>
                              <th className="p-2 w-10 text-center">ক্রঃ</th>
                              <th className="p-2">সন্তানের নাম (বাংলা)</th>
                              <th className="p-2">Child Name (English)</th>
                              <th className="p-2 w-36">জন্ম তারিখ</th>
                              <th className="p-2 w-32">লিঙ্গ (ছেলে/মেয়ে)</th>
                              <th className="p-2 w-12 text-center">মুছুন</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {childrenList.map((child, idx) => (
                              <tr key={child.id}>
                                <td className="p-2 text-center font-mono font-bold text-slate-500">
                                  {toBengaliDigits(idx + 1)}
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    value={child.name}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setChildrenList((prev) =>
                                        prev.map((c) => (c.id === child.id ? { ...c, name: val } : c))
                                      );
                                    }}
                                    placeholder="সন্তানের নাম (বাংলা)..."
                                    className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    value={child.nameEn || ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setChildrenList((prev) =>
                                        prev.map((c) => (c.id === child.id ? { ...c, nameEn: val } : c))
                                      );
                                    }}
                                    placeholder="Child Name (English)..."
                                    className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="date"
                                    value={child.dob}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setChildrenList((prev) =>
                                        prev.map((c) => (c.id === child.id ? { ...c, dob: val } : c))
                                      );
                                    }}
                                    className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white font-mono"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <select
                                    value={child.gender}
                                    onChange={(e) => {
                                      const val = e.target.value as 'ছেলে (Son)' | 'মেয়ে (Daughter)';
                                      setChildrenList((prev) =>
                                        prev.map((c) => (c.id === child.id ? { ...c, gender: val } : c))
                                      );
                                    }}
                                    className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold"
                                  >
                                    <option value="ছেলে (Son)">ছেলে (Son)</option>
                                    <option value="মেয়ে (Daughter)">মেয়ে (Daughter)</option>
                                  </select>
                                </td>
                                <td className="p-1.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setChildrenList((prev) => prev.filter((c) => c.id !== child.id))
                                    }
                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                    title="সন্তানের তথ্য মুছুন"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Optional summary preview / legacy field */}
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        সন্তানদের সারসংক্ষেপ / অতিরিক্ত বিবরণ (স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে):
                      </label>
                      <input
                        type="text"
                        value={childrenNames}
                        onChange={(e) => setChildrenNames(e.target.value)}
                        placeholder="যেমন: ১ ছেলে, ১ মেয়ে (অথবা উপরের টেবিলে যোগ করুন)"
                        className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Addresses */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">বর্তমান ঠিকানা (Present Address):</label>
                  <input
                    type="text"
                    value={presentAddress}
                    onChange={(e) => setPresentAddress(e.target.value)}
                    placeholder="বাসা নং, রোড, থানা, জেলা..."
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">স্থায়ী ঠিকানা (Permanent Address):</label>
                  <input
                    type="text"
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    placeholder="গ্রাম, ডাকঘর, উপজেলা, জেলা..."
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Education, Courses & Service Details */}
          {activeTab === 'service' && (
            <div className="space-y-5">
              {/* Tabular Educational Qualifications */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-900" />
                    শিক্ষাগত যোগ্যতা (Educational Qualifications - টেবিল আকারে)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddEducationRow}
                    className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-300" />
                    নতুন পরীক্ষা যোগ করুন
                  </button>
                </div>

                <div className="overflow-x-auto bg-white rounded-lg border border-slate-300">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <tr>
                        <th className="p-2 w-10 text-center border-r border-slate-200">ক্রঃ</th>
                        <th className="p-2 w-48 border-r border-slate-200">পরীক্ষার নাম</th>
                        <th className="p-2 border-r border-slate-200">স্কুল, কলেজ ও বিশ্ববিদ্যালয়ের নাম</th>
                        <th className="p-2 w-24 border-r border-slate-200">পাশের সন</th>
                        <th className="p-2 w-28 border-r border-slate-200">প্রাপ্ত জিপিএ</th>
                        <th className="p-2 w-12 text-center">মুছুন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {educationRecords.map((ed, idx) => {
                        const isPreset = EXAM_NAME_PRESETS.includes(ed.examName);
                        return (
                          <tr key={ed.id}>
                            <td className="p-2 text-center font-mono font-bold text-slate-500 border-r border-slate-200">
                              {toBengaliDigits(idx + 1)}
                            </td>
                            <td className="p-1.5 border-r border-slate-200 space-y-1">
                              <select
                                value={isPreset ? ed.examName : 'অন্যান্য'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEducationRecords((prev) =>
                                    prev.map((item) =>
                                      item.id === ed.id
                                        ? { ...item, examName: val === 'অন্যান্য' ? '' : val }
                                        : item
                                    )
                                  );
                                }}
                                className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold"
                              >
                                {EXAM_NAME_PRESETS.map((preset) => (
                                  <option key={preset} value={preset}>
                                    {preset}
                                  </option>
                                ))}
                              </select>
                              {(!isPreset || ed.examName === 'অন্যান্য') && (
                                <input
                                  type="text"
                                  value={ed.examName === 'অন্যান্য' ? '' : ed.examName}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setEducationRecords((prev) =>
                                      prev.map((item) =>
                                        item.id === ed.id ? { ...item, examName: val } : item
                                      )
                                    );
                                  }}
                                  placeholder="পরীক্ষার নাম লিখুন..."
                                  className="w-full p-1 border border-slate-300 rounded text-[11px]"
                                />
                              )}
                            </td>
                            <td className="p-1.5 border-r border-slate-200">
                              <input
                                type="text"
                                value={ed.institution}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEducationRecords((prev) =>
                                    prev.map((item) =>
                                      item.id === ed.id ? { ...item, institution: val } : item
                                    )
                                  );
                                }}
                                placeholder="প্রতিষ্ঠানের নাম..."
                                className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white"
                              />
                            </td>
                            <td className="p-1.5 border-r border-slate-200">
                              <input
                                type="text"
                                value={ed.passingYear}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEducationRecords((prev) =>
                                    prev.map((item) =>
                                      item.id === ed.id ? { ...item, passingYear: val } : item
                                    )
                                  );
                                }}
                                placeholder="২০১৮"
                                className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white font-mono text-center"
                              />
                            </td>
                            <td className="p-1.5 border-r border-slate-200">
                              <input
                                type="text"
                                value={ed.gpaOrResult}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEducationRecords((prev) =>
                                    prev.map((item) =>
                                      item.id === ed.id ? { ...item, gpaOrResult: val } : item
                                    )
                                  );
                                }}
                                placeholder="৫.০০ / প্রথম"
                                className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white font-mono text-center"
                              />
                            </td>
                            <td className="p-1.5 text-center">
                              {educationRecords.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEducationRecords((prev) =>
                                      prev.filter((item) => item.id !== ed.id)
                                    )
                                  }
                                  className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                  title="সারি মুছুন"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabular Military & Professional Courses */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-blue-900" />
                    সামরিক ও পেশাগত কোর্সসমূহ (Military & Professional Courses - টেবিল আকারে)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddCourseRow}
                    className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-300" />
                    নতুন কোর্স যোগ করুন
                  </button>
                </div>

                <div className="overflow-x-auto bg-white rounded-lg border border-slate-300">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                      <tr>
                        <th className="p-2 w-10 text-center border-r border-slate-200">ক্রঃ</th>
                        <th className="p-2 border-r border-slate-200">কোর্সের নাম</th>
                        <th className="p-2 border-r border-slate-200">ইন্সটিটিউট</th>
                        <th className="p-2 w-24 border-r border-slate-200">সাল</th>
                        <th className="p-2 w-28 border-r border-slate-200">ফলাফল</th>
                        <th className="p-2 w-12 text-center">মুছুন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {courseRecords.map((cr, idx) => (
                        <tr key={cr.id}>
                          <td className="p-2 text-center font-mono font-bold text-slate-500 border-r border-slate-200">
                            {toBengaliDigits(idx + 1)}
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <input
                              type="text"
                              value={cr.courseName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCourseRecords((prev) =>
                                  prev.map((item) =>
                                    item.id === cr.id ? { ...item, courseName: val } : item
                                  )
                                );
                              }}
                              placeholder="যেমন: বেসিক কমিউনিকেশন কোর্স / PWO"
                              className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <input
                              type="text"
                              value={cr.institute}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCourseRecords((prev) =>
                                  prev.map((item) =>
                                    item.id === cr.id ? { ...item, institute: val } : item
                                  )
                                );
                              }}
                              placeholder="যেমন: বানৌজা ঈসা খান / BNA"
                              className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <input
                              type="text"
                              value={cr.year}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCourseRecords((prev) =>
                                  prev.map((item) =>
                                    item.id === cr.id ? { ...item, year: val } : item
                                  )
                                );
                              }}
                              placeholder="২০২৩"
                              className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white font-mono text-center"
                            />
                          </td>
                          <td className="p-1.5 border-r border-slate-200">
                            <input
                              type="text"
                              value={cr.result}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCourseRecords((prev) =>
                                  prev.map((item) =>
                                    item.id === cr.id ? { ...item, result: val } : item
                                  )
                                );
                              }}
                              placeholder="A / Passed / ৭৮%"
                              className="w-full p-1.5 border border-slate-300 rounded bg-slate-50 focus:bg-white font-mono text-center"
                            />
                          </td>
                          <td className="p-1.5 text-center">
                            {courseRecords.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCourseRecords((prev) =>
                                    prev.filter((item) => item.id !== cr.id)
                                  )
                                }
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                title="সারি মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    মেডিকেল ক্যাটাগরি (Medical Category):
                  </label>
                  <select
                    value={medicalCategory}
                    onChange={(e) => setMedicalCategory(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono font-bold"
                  >
                    <option value="A1">A1 (সম্পূর্ণ উপযুক্ত / Fit in all respects)</option>
                    <option value="P2">P2 (সাময়িক সীমাবদ্ধতা / Temporary Restricted)</option>
                    <option value="P3">P3 (স্থায়ী চিকিৎসা অব্যাহতি / Permanent Restriction)</option>
                    <option value="FE">FE (ফরোয়ার্ড এরিয়া উপযুক্ত)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    জরুরি যোগাযোগের নম্বর (Emergency Contact):
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="যেমন: ০১৭০০-০০০০০০ (পিতা/স্ত্রী)"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Pay Grade, Basic Pay & Bank Details (for TA/DA & Biodata) */}
              <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-2">
                  <span className="font-bold text-blue-950 text-xs">
                    বেতন গ্রেড, মূল বেতন ও ব্যাংক হিসাব ({JSI_PAY_DIRECTIVE_LABEL_BN})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-900 text-amber-300 text-[10.5px] font-bold">
                    {currentGradeInfo.categoryBn} · দৈনিক ভাতা: {toBengaliDigits(getDailyAllowanceRate(payGradeNum, false))}/- (ব্যয়বহুল শহরে {toBengaliDigits(getDailyAllowanceRate(payGradeNum, true))}/-)
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-white/80 px-3 py-2 rounded-lg border border-blue-200">
                  <span className="text-[11px] font-semibold text-blue-900">
                    পদবি ভিত্তিক জেএসআই ০১/২০২৬ মূল বেতন প্রিসেট:
                  </span>
                  <select
                    value=""
                    onChange={(e) => {
                      const preset = JSI_01_2026_RANK_PRESETS.find((p) => p.id === e.target.value);
                      if (preset) {
                        setPayGradeNum(preset.gradeNum);
                        setPayScale(preset.payScale);
                        setBasicPay(String(preset.basicPay));
                      }
                    }}
                    className="px-2.5 py-1 border border-blue-300 rounded bg-white text-[11px] font-semibold text-blue-950"
                  >
                    <option value="">পদবি নির্বাচন করে স্কেল পূরণ করুন...</option>
                    {JSI_01_2026_RANK_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.labelBn} — ৳ {toBengaliDigits(p.basicPay.toLocaleString('en-IN'))}/-
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      সাবস্টেন্টিভ গ্রেড (Grade ১–২০):
                    </label>
                    <select
                      value={payGradeNum}
                      onChange={(e) => handleGradeChange(Number(e.target.value))}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-semibold text-xs text-slate-900"
                    >
                      {GRADE_DEFINITIONS.map((g) => (
                        <option key={g.gradeNum} value={g.gradeNum}>
                          {g.labelBn} ({g.payScale})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      মূল বেতন (Basic Pay টাকা):
                    </label>
                    <input
                      type="text"
                      value={basicPay}
                      onChange={(e) => setBasicPay(e.target.value)}
                      placeholder="যেমন: 46000"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      বেতন স্কেল (জেএসআই ০১/২০২৬):
                    </label>
                    <input
                      type="text"
                      value={payScale}
                      onChange={(e) => setPayScale(e.target.value)}
                      placeholder="যেমন: ৪৬,০০০ - ১,১০,৮০০/-"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      ব্যাংকের নাম ও শাখা (Bank & Branch):
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="যেমন: ট্রাষ্ট ব্যাংক লিঃ, কাফরুল শাখা, ঢাকা"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      ব্যাংক হিসাব নং (Bank Account No):
                    </label>
                    <input
                      type="text"
                      value={bankAccountNo}
                      onChange={(e) => setBankAccountNo(e.target.value)}
                      placeholder="যেমন: ০০৪১-০২১০০০৫৬৬৩"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-blue-900 bg-white/80 p-2 rounded border border-blue-100">
                  সরকারি প্রজ্ঞাপন (১৪/০৭/২০২২) অনুযায়ী আপনার <strong>{currentGradeInfo.labelBn}</strong> ({currentGradeInfo.categoryBn}) এর জন্য ভ্রমণ ভাতা হার:{' '}
                  {currentGradeInfo.category === 1
                    ? 'বিমান ৩০/- কি.মি., বিমান ব্যতীত ১৮/- কি.মি.'
                    : `২০০ কি.মি.+ হলে ${toBengaliDigits(getTravellingAllowanceRatePerKm(payGradeNum, 'road', 250))}/- কি.মি., ২০০ কি.মি. এর কম হলে ${toBengaliDigits(getTravellingAllowanceRatePerKm(payGradeNum, 'road', 100))}/- কি.মি.`}
                </div>
              </div>

              {/* Service Details Badges */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">বর্তমান ইউনিট/ঘাঁটি:</span>
                  <span className="font-bold text-slate-900">{user.baseUnitBn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">শাখা (Branch):</span>
                  <span className="font-semibold">{user.branchBn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">নিযুক্তি (Appointment):</span>
                  <span className="font-semibold">{user.appointmentBn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">যোগদানের তারিখ:</span>
                  <span className="font-mono">{user.joinedDate}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Credentials, Signature & Photo */}
          {activeTab === 'credentials' && (
            <div className="space-y-4">
              <PhotoUploadInput
                currentPhotoUrl={photoUrl}
                onPhotoChange={setPhotoUrl}
                label="ব্যবহারকারীর অফিসিয়াল প্রোফাইল ছবি"
                hint="পাসপোর্ট সাইজ বা ইউনিফর্ম পরা ছবি আপলোড করুন"
                type={user.role === 'admin' ? 'admin' : user.type === 'officer' ? 'officer' : 'sailor'}
                aspectRatio="square"
              />

              <SignatureUploadInput
                currentSignatureUrl={signatureUrl}
                onSignatureChange={setSignatureUrl}
                label="অফিসিয়াল ডিজিটাল স্বাক্ষর আপলোড ও অটো-সেভ"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">মোবাইল নম্বর:</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">ইমেইল:</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">লগইন পাসওয়ার্ড / পিন (PIN):</label>
                <input
                  type="text"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white font-mono text-xs font-bold"
                  required
                />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
            >
              বাতিল
            </button>

            <div className="flex items-center gap-2">
              {isApplicant && (
                <button
                  type="button"
                  onClick={() => setShowBiodataModal(true)}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  বায়োডাটা PDF প্রিন্ট
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-300" />
                প্রোফাইল সংরক্ষণ ও আপডেট করুন
              </button>
            </div>
          </div>
        </form>
      </div>

      {isApplicant && showBiodataModal && (
        <BiodataSheetModal
          person={buildUpdatedProfile()}
          onClose={() => setShowBiodataModal(false)}
        />
      )}
    </div>
  );
};
