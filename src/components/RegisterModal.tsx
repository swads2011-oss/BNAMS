import React, { useState } from 'react';
import { UserRoleProfile, RankType, UserRole } from '../types/navy';
import { getSavedNavyUnits, saveNewNavyUnit } from '../utils/navyUnits';
import { PhotoUploadInput } from './PhotoUploadInput';
import { SignatureUploadInput } from './SignatureUploadInput';
import { OFFICIAL_SAILOR_RANKS } from '../data/navyRanks';
import { useLanguage } from '../context/LanguageContext';
import {
  GRADE_DEFINITIONS,
  JSI_PAY_DIRECTIVE_LABEL_BN,
  JSI_01_2026_RANK_PRESETS,
  getGradeInfo,
  inferDefaultGradeFromUser,
  toBengaliDigits,
} from '../utils/taDaPolicyHelper';
import {
  evaluateMlrEligibility,
  resolveDutyPostingType,
  resolveResidenceType,
} from '../utils/mlrHelper';
import {
  UserPlus,
  Shield,
  X,
  CheckCircle,
  AlertCircle,
  Plus,
  Lock,
  Anchor,
  UserCheck,
  Building,
} from 'lucide-react';

interface RegisterModalProps {
  onRegister: (newAccount: UserRoleProfile) => void;
  onClose: () => void;
  existingAccount?: UserRoleProfile | null;
  onUpdateAccount?: (updatedAccount: UserRoleProfile) => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({
  onRegister,
  onClose,
  existingAccount,
  onUpdateAccount,
}) => {
  const { language, t } = useLanguage();
  const [units, setUnits] = useState<string[]>(() => getSavedNavyUnits());
  const [newUnitInput, setNewUnitInput] = useState('');
  const [showAddUnit, setShowAddUnit] = useState(false);

  const isEditMode = !!existingAccount;

  const [userPhoto, setUserPhoto] = useState(existingAccount ? existingAccount.photoUrl || '' : '');
  const [userSignature, setUserSignature] = useState(existingAccount ? existingAccount.signatureUrl || '' : '');
  const [pNo, setPNo] = useState(existingAccount ? existingAccount.pNo : '');
  const [nameBn, setNameBn] = useState(existingAccount ? existingAccount.nameBn : '');
  const [nameEn, setNameEn] = useState(existingAccount ? existingAccount.nameEn : '');
  const [type, setType] = useState<RankType>(existingAccount ? existingAccount.type : 'officer');
  const [rankBn, setRankBn] = useState(existingAccount ? existingAccount.rankBn : 'লেফটেন্যান্ট কমান্ডার');
  const [rankEn, setRankEn] = useState(existingAccount ? existingAccount.rankEn : 'Lt Cdr, BN');
  const [branchBn, setBranchBn] = useState(existingAccount ? existingAccount.branchBn : 'এক্সিকিউটিভ');
  const [branchEn, setBranchEn] = useState(existingAccount ? existingAccount.branchEn : 'Executive');
  const [appointmentBn, setAppointmentBn] = useState(
    existingAccount ? existingAccount.appointmentBn : 'বিভাগীয় কর্মকর্তা'
  );
  const [baseUnitBn, setBaseUnitBn] = useState(
    existingAccount ? existingAccount.baseUnitBn : units[0] || 'বাঃ নৌঃ জাঃ হাজী মহসীন (BNS HAJI MOHSIN - Dhaka)'
  );
  const [phone, setPhone] = useState(existingAccount ? existingAccount.phone : '01712-000000');
  const [email, setEmail] = useState(existingAccount ? existingAccount.email : '');
  const [pin, setPin] = useState(existingAccount ? existingAccount.pin : 'Bn@1234');
  const [role, setRole] = useState<UserRole>(
    existingAccount ? existingAccount.role : 'applicant_officer'
  );
  const initialGrade =
    existingAccount?.payGradeNum ||
    inferDefaultGradeFromUser(
      existingAccount ? existingAccount.type : 'officer',
      existingAccount ? existingAccount.rank : 'Lt Cdr'
    );
  const [payGradeNum, setPayGradeNum] = useState<number>(initialGrade);
  const [basicPay, setBasicPay] = useState<string>(
    existingAccount?.basicPay
      ? String(existingAccount.basicPay)
      : String(getGradeInfo(initialGrade).defaultBasicPay)
  );
  const [payScale, setPayScale] = useState<string>(
    existingAccount?.payScale || getGradeInfo(initialGrade).payScale
  );
  const [bankName, setBankName] = useState<string>(
    existingAccount?.bankName || 'ট্রাষ্ট ব্যাংক লিঃ, কাফরুল শাখা, ঢাকা'
  );
  const [bankAccountNo, setBankAccountNo] = useState<string>(
    existingAccount?.bankAccountNo || ''
  );
  const [residenceType, setResidenceType] = useState<'inside' | 'outside'>(() =>
    resolveResidenceType(existingAccount?.residenceType)
  );
  const [dutyPostingType, setDutyPostingType] = useState<'ship' | 'base'>(() =>
    resolveDutyPostingType(
      existingAccount?.dutyPostingType,
      existingAccount ? existingAccount.baseUnitBn : units[0]
    )
  );
  const [errorMsg, setErrorMsg] = useState('');

  const mlrPreview = evaluateMlrEligibility({
    type,
    residenceType,
    dutyPostingType,
    baseUnitBn,
  });

  const officerRanks = [
    { bn: 'অ্যাডমিরাল', en: 'Admiral, BN' },
    { bn: 'ভাইস অ্যাডমিরাল', en: 'Vice Admiral, BN' },
    { bn: 'রিয়ার অ্যাডমিরাল', en: 'Rear Admiral, BN' },
    { bn: 'কমোডর', en: 'Commodore, BN' },
    { bn: 'ক্যাপ্টেন', en: 'Captain, BN' },
    { bn: 'কমান্ডার', en: 'Commander, BN' },
    { bn: 'লেফটেন্যান্ট কমান্ডার', en: 'Lt Cdr, BN' },
    { bn: 'লেফটেন্যান্ট', en: 'Lt, BN' },
    { bn: 'সাব লেফটেন্যান্ট', en: 'S Lt, BN' },
    { bn: 'অ্যাক্টিং সাব লেফটেন্যান্ট', en: 'Act S Lt, BN' },
    { bn: 'মিডশিপম্যান', en: 'Midshipman, BN' },
  ];

  const sailorRanks = [
    { bn: 'মাস্টার চিফ পেটি অফিসার (এমসিপিও)', en: 'MCPO, BN' },
    { bn: 'সিনিয়র চিফ পেটি অফিসার (এসসিপিও)', en: 'SCPO, BN' },
    { bn: 'চিফ পেটি অফিসার (সিপিও)', en: 'CPO, BN' },
    { bn: 'পেটি অফিসার (পিও)', en: 'PO, BN' },
    { bn: 'লিডিং সিম্যান (এলএস)', en: 'LS, BN' },
    { bn: 'অ্যাবল সিম্যান (এবি)', en: 'AB, BN' },
    { bn: 'অর্ডিনারি সিম্যান (ওডি)', en: 'OD, BN' },
    { bn: 'টোপাস / কুক / স্টুয়ার্ড', en: 'Sailor, BN' },
  ];

  const handleRoleSelection = (selectedRole: UserRole) => {
    setRole(selectedRole);
    if (selectedRole === 'commanding_officer') {
      setType('officer');
      setRankBn('ক্যাপ্টেন');
      setRankEn('Capt, BN');
      setAppointmentBn('কমান্ডিং অফিসার / অধিনায়ক');
    } else if (selectedRole === 'executive_officer') {
      setType('officer');
      setRankBn('কমান্ডার');
      setRankEn('Cdr, BN');
      setAppointmentBn('নির্বাহী কর্মকর্তা (Executive Officer - XO)');
    } else if (selectedRole === 'divisional_officer_officers') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট কমান্ডার');
      setRankEn('Lt Cdr, BN');
      setAppointmentBn('বিভাগীয় কর্মকর্তা - কর্মকর্তা (DO Officers)');
    } else if (selectedRole === 'additional_divisional_officer') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট');
      setRankEn('Lt, BN');
      setAppointmentBn('সহকারী বিভাগীয় কর্মকর্তা - নাবিক (Additional DO)');
    } else if (selectedRole === 'divisional_officer_sailors') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট কমান্ডার');
      setRankEn('Lt Cdr, BN');
      setAppointmentBn('বিভাগীয় কর্মকর্তা - নাবিক (DO Sailors)');
    } else if (selectedRole === 'supply_officer') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট কমান্ডার');
      setRankEn('Lt Cdr, (S), BN');
      setBranchBn('সাপ্লাই');
      setBranchEn('Supply');
      setAppointmentBn('সরবরাহ কর্মকর্তা (Supply Officer)');
      if (!isEditMode) {
        const info = getGradeInfo(6);
        setPayGradeNum(6);
        setPayScale(info.payScale);
        setBasicPay(String(info.defaultBasicPay));
      }
    } else if (selectedRole === 'clothing_office') {
      setType('sailor');
      setRankBn('চিফ পেটি অফিসার (সাপ্লাই)');
      setRankEn('CPO(S), BN');
      setBranchBn('সাপ্লাই (ক্লোথিং অফিস)');
      setBranchEn('Supply Branch (Clothing Office)');
      setAppointmentBn('ক্লোথিং অফিস ইন-চার্জ (Clothing Office)');
      if (!isEditMode) {
        const info = getGradeInfo(11);
        setPayGradeNum(11);
        setPayScale(info.payScale);
        setBasicPay(String(info.defaultBasicPay));
      }
    } else if (selectedRole === 'regulating_office') {
      if (type === 'sailor') {
        setRankBn('এমএএ');
        setRankEn('এমএএ, BN');
      } else {
        setType('officer');
        setRankBn('লেফটেন্যান্ট');
        setRankEn('Lt, BN');
      }
      setAppointmentBn('রেগুলেটিং অফিস (কর্মকর্তা / নাবিক)');
    } else if (selectedRole === 'genform_cell_officers') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট');
      setRankEn('Lt, BN');
      setAppointmentBn('জেনফর্ম ইস্যু কর্মকর্তা - কর্মকর্তা (OIC Genform Cell - Officers)');
    } else if (selectedRole === 'genform_cell_sailors') {
      if (type === 'sailor') {
        setRankBn('সিপিও(রাইটার)');
        setRankEn('সিপিও(রাইটার), BN');
      } else {
        setType('officer');
        setRankBn('লেফটেন্যান্ট');
        setRankEn('Lt, BN');
      }
      setAppointmentBn('জেনফর্ম ইস্যু সেল - নাবিক (কর্মকর্তা / নাবিক)');
    } else if (selectedRole === 'genform_cell') {
      setAppointmentBn('জেনফর্ম ইস্যু সেল (কর্মকর্তা / নাবিক)');
    } else if (selectedRole === 'applicant_officer') {
      setType('officer');
      setRankBn('লেফটেন্যান্ট');
      setRankEn('Lt, BN');
      setAppointmentBn('কর্মকর্তা (আবেদনকারী)');
      if (!isEditMode) {
        const info = getGradeInfo(9);
        setPayGradeNum(9);
        setPayScale(info.payScale);
        setBasicPay(String(info.defaultBasicPay));
      }
    } else if (selectedRole === 'applicant_sailor') {
      setType('sailor');
      setRankBn('চিফ পেটি অফিসার (সিপিও)');
      setRankEn('CPO, BN');
      setAppointmentBn('নাবিক (আবেদনকারী)');
      if (!isEditMode) {
        const info = getGradeInfo(13);
        setPayGradeNum(13);
        setPayScale(info.payScale);
        setBasicPay(String(info.defaultBasicPay));
      }
    }
  };

  const handleAddNewUnit = () => {
    if (!newUnitInput.trim()) return;
    const updated = saveNewNavyUnit(newUnitInput.trim());
    setUnits(updated);
    setBaseUnitBn(newUnitInput.trim());
    setNewUnitInput('');
    setShowAddUnit(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pNo.trim() || !nameBn.trim() || !nameEn.trim()) {
      setErrorMsg(language === 'bn' 
        ? 'অনুগ্রহ করে ইউজারনেম/ব্যক্তিগত নম্বর, বাংলা ও ইংরেজি নাম সঠিকভাবে পূরণ করুন।' 
        : 'Please enter username/P.No, Bengali name, and English name.');
      return;
    }

    if (!pin.trim()) {
      setErrorMsg(language === 'bn' ? 'অনুগ্রহ করে লগইন পাসওয়ার্ড প্রদান করুন।' : 'Please enter login password.');
      return;
    }

    const cleanPNo = pNo.trim();
    const cleanNameEn = nameEn.trim().toUpperCase();

    const roleTitles: Record<UserRole, string> = {
      admin: 'সিস্টেম অ্যাডমিন (সুপার কন্ট্রোল)',
      commanding_officer: 'অধিনায়ক (Commanding Officer - CO)',
      executive_officer: 'নির্বাহী কর্মকর্তা (Executive Officer - XO)',
      divisional_officer_officers: 'বিভাগীয় কর্মকর্তা - কর্মকর্তা (DO Officers)',
      additional_divisional_officer: 'সহকারী বিভাগীয় কর্মকর্তা (Additional DO)',
      divisional_officer_sailors: 'বিভাগীয় কর্মকর্তা - নাবিক (DO Sailors)',
      supply_officer: 'সরবরাহ কর্মকর্তা (Supply Officer)',
      clothing_office: 'ক্লোথিং অফিস (Clothing Office)',
      regulating_office: 'রেগুলেটিং অফিস (নাবিক সেল)',
      genform_cell_officers: 'জেনফর্ম ইস্যু সেল (কর্মকর্তা)',
      genform_cell_sailors: 'জেনফর্ম ইস্যু সেল (নাবিক)',
      genform_cell: 'জেনফর্ম ইস্যু সেল (Genform Publication Cell)',
      applicant_officer: 'কর্মকর্তা (আবেদনকারী)',
      applicant_sailor: 'নাবিক (আবেদনকারী)',
      staff_officer: 'স্টাফ অফিসার / বিভাগীয় কর্মকর্তা',
    };

    const gradeInfo = getGradeInfo(payGradeNum);
    const accountData: UserRoleProfile = {
      ...(existingAccount || {}),
      id: existingAccount ? existingAccount.id : `user_${cleanPNo}_${Date.now()}`,
      pNo: cleanPNo,
      nameBn: nameBn.trim(),
      nameEn: cleanNameEn,
      rank: rankEn.split(',')[0] || rankBn,
      rankBn,
      rankEn,
      type,
      branchBn,
      branchEn,
      appointmentBn: appointmentBn || 'নৌবাহিনী সদস্য',
      baseUnitBn,
      phone: phone || '01700-000000',
      email: email || `${cleanPNo.toLowerCase()}@navy.mil.bd`,
      pin: pin.trim(),
      role,
      roleTitleBn: roleTitles[role] || 'সদস্য',
      joinedDate: existingAccount ? existingAccount.joinedDate : new Date().toISOString().split('T')[0],
      badge:
        role === 'commanding_officer'
          ? 'CO / Approver'
          : role === 'executive_officer'
          ? 'Executive Officer'
          : role === 'divisional_officer_officers'
          ? 'DO (Officers)'
          : role === 'additional_divisional_officer'
          ? 'Addl DO (Sailors)'
          : role === 'divisional_officer_sailors'
          ? 'DO (Sailors)'
          : role === 'supply_officer'
          ? 'Supply Officer'
          : role === 'clothing_office'
          ? 'Clothing Office'
          : role === 'regulating_office'
          ? 'Regulating Office'
          : role === 'genform_cell_officers'
          ? 'Genform Cell (Officers)'
          : role === 'genform_cell_sailors'
          ? 'Genform Cell (Sailors)'
          : role === 'genform_cell'
          ? 'Genform Cell'
          : type === 'officer'
          ? 'Officer'
          : 'Sailor',
      photoUrl: userPhoto,
      signatureUrl: userSignature,
      payGrade: gradeInfo.labelBn,
      payGradeNum,
      basicPay: basicPay.trim(),
      payScale: payScale.trim(),
      bankName: bankName.trim(),
      bankAccountNo: bankAccountNo.trim(),
      residenceType,
      dutyPostingType,
    };

    if (isEditMode && onUpdateAccount) {
      onUpdateAccount(accountData);
    } else {
      onRegister(accountData);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">
                {isEditMode ? t.editUserModalTitle : t.registerModalTitle}
              </h3>
              <p className="text-xs text-slate-300">
                {language === 'bn' 
                  ? 'অধিনায়ক, বিভাগীয় কর্মকর্তা, জেনফর্ম সেল ও আবেদনকারী কর্মকর্তা/নাবিকদের একাউন্ট ও ছবি ব্যবস্থাপনা'
                  : 'Manage accounts, access roles, and photos for Navy personnel'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {/* Role Picker */}
          <div>
            <label className="block font-bold text-slate-800 uppercase tracking-wider mb-2">
              {t.selectRoleLabel} *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'commanding_officer' as UserRole,
                  title: language === 'bn' ? 'অধিনায়ক (CO)' : 'Commanding Officer',
                  sub: language === 'bn' ? 'চূড়ান্ত অনুমোদন ও ডিরেকশন' : 'Final Approver',
                  icon: Shield,
                  border: 'border-purple-300',
                  bg: 'bg-purple-50',
                },
                {
                  id: 'executive_officer' as UserRole,
                  title: language === 'bn' ? 'নির্বাহী কর্মকর্তা (XO)' : 'Executive Officer',
                  sub: language === 'bn' ? 'পর্যালোচনা ও অগ্রগমন' : 'Review & Forward',
                  icon: Shield,
                  border: 'border-blue-300',
                  bg: 'bg-blue-50',
                },
                {
                  id: 'divisional_officer_officers' as UserRole,
                  title: language === 'bn' ? 'বিভাগীয় কর্মকর্তা (DO Officers)' : 'DO (Officers)',
                  sub: language === 'bn' ? 'কর্মকর্তাদের বিভাগীয় কর্মকর্তা' : 'For Officers',
                  icon: UserCheck,
                  border: 'border-blue-300',
                  bg: 'bg-blue-50',
                },
                {
                  id: 'additional_divisional_officer' as UserRole,
                  title: language === 'bn' ? 'সহকারী বিভাগীয় কর্মকর্তা (Addl DO)' : 'Additional DO',
                  sub: language === 'bn' ? 'নাবিকদের প্রাথমিক যাচাই' : 'For Sailors (ADO)',
                  icon: UserCheck,
                  border: 'border-indigo-300',
                  bg: 'bg-indigo-50',
                },
                {
                  id: 'divisional_officer_sailors' as UserRole,
                  title: language === 'bn' ? 'বিভাগীয় কর্মকর্তা (DO Sailors)' : 'DO (Sailors)',
                  sub: language === 'bn' ? 'নাবিকদের বিভাগীয় কর্মকর্তা' : 'For Sailors (DO)',
                  icon: UserCheck,
                  border: 'border-indigo-300',
                  bg: 'bg-indigo-50',
                },
                {
                  id: 'supply_officer' as UserRole,
                  title: language === 'bn' ? 'সরবরাহ কর্মকর্তা' : 'Supply Officer',
                  sub: language === 'bn' ? 'ক্লোথিং আইটেম অনুমোদন (জেনফর্ম নয়)' : 'Clothing Exchange Approver',
                  icon: Shield,
                  border: 'border-teal-300',
                  bg: 'bg-teal-50',
                },
                {
                  id: 'clothing_office' as UserRole,
                  title: language === 'bn' ? 'ক্লোথিং অফিস' : 'Clothing Office',
                  sub: language === 'bn' ? 'অনুমোদিত ক্লোথিং মালামাল ইস্যু ও প্রিন্ট' : 'Clothing Store Issuance & PDF',
                  icon: Shield,
                  border: 'border-emerald-300',
                  bg: 'bg-emerald-50',
                },
                {
                  id: 'regulating_office' as UserRole,
                  title: language === 'bn' ? 'রেগুলেটিং অফিস' : 'Regulating Office',
                  sub: language === 'bn' ? 'কর্মকর্তা / নাবিক উভয় পদবী' : 'Officer / Sailor Ranks',
                  icon: Shield,
                  border: 'border-cyan-300',
                  bg: 'bg-cyan-50',
                },
                {
                  id: 'genform_cell_officers' as UserRole,
                  title: language === 'bn' ? 'জেনফর্ম ইস্যু সেল (কর্মকর্তা)' : 'Genform Cell (Officers)',
                  sub: language === 'bn' ? 'কর্মকর্তাদের বাঃ নৌঃ ২৩৮' : 'Officer Genforms (O/)',
                  icon: Anchor,
                  border: 'border-amber-300',
                  bg: 'bg-amber-50',
                },
                {
                  id: 'genform_cell_sailors' as UserRole,
                  title: language === 'bn' ? 'জেনফর্ম ইস্যু সেল (নাবিক)' : 'Genform Cell (Sailors)',
                  sub: language === 'bn' ? 'কর্মকর্তা / নাবিক উভয় পদবী' : 'Officer / Sailor Ranks',
                  icon: Anchor,
                  border: 'border-amber-300',
                  bg: 'bg-amber-50',
                },
                {
                  id: 'applicant_officer' as UserRole,
                  title: language === 'bn' ? 'আবেদনকারী কর্মকর্তা' : 'Applicant Officer',
                  sub: language === 'bn' ? 'কমিশনড কর্মকর্তা' : 'Commissioned Officer',
                  icon: UserPlus,
                  border: 'border-emerald-300',
                  bg: 'bg-emerald-50',
                },
                {
                  id: 'applicant_sailor' as UserRole,
                  title: language === 'bn' ? 'আবেদনকারী নাবিক' : 'Applicant Sailor',
                  sub: language === 'bn' ? 'নাবিক ও অন্যান্য' : 'Sailors & Rates',
                  icon: UserPlus,
                  border: 'border-emerald-300',
                  bg: 'bg-emerald-50',
                },
                {
                  id: 'admin' as UserRole,
                  title: language === 'bn' ? 'অ্যাডমিন' : 'Admin',
                  sub: language === 'bn' ? 'সিস্টেম ও অডিট লগ' : 'System Super Admin',
                  icon: Lock,
                  border: 'border-slate-300',
                  bg: 'bg-slate-100',
                },
              ].map((r) => {
                const Icon = r.icon;
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSelection(r.id)}
                    className={`p-2.5 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? `${r.bg} ${r.border} ring-2 ring-blue-800`
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Icon className="w-3.5 h-3.5 text-blue-900" />
                      <span>{r.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1">{r.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* User Photo & Signature Upload Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PhotoUploadInput
              currentPhotoUrl={userPhoto}
              onPhotoChange={setUserPhoto}
              label={t.userPhotoLabel}
              hint={t.userPhotoHint}
              type={role === 'admin' ? 'admin' : type === 'officer' ? 'officer' : 'sailor'}
              aspectRatio="passport"
            />
            <SignatureUploadInput
              currentSignatureUrl={userSignature}
              onSignatureChange={setUserSignature}
              label={language === 'bn' ? 'অফিসিয়াল ডিজিটাল স্বাক্ষর (Digital Signature)' : 'Official Digital Signature'}
            />
          </div>

          {/* Account Credentials */}
          <div className="bg-amber-50/60 p-3.5 rounded-lg border border-amber-200 space-y-3">
            <h4 className="font-bold text-amber-950 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              {language === 'bn' ? 'লগইন তথ্য ও পাসওয়ার্ড (Login Credentials)' : 'Login Credentials & Access'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {language === 'bn' ? 'ইউজারনেম / ব্যক্তিগত নম্বর (P.No / O.No) *' : 'Username / Personal No *'}
                </label>
                <input
                  type="text"
                  value={pNo}
                  onChange={(e) => setPNo(e.target.value)}
                  placeholder={type === 'officer' ? 'যেমন: 1845' : 'যেমন: 940212'}
                  className="w-full px-3 py-2 border rounded-md bg-white font-mono font-bold focus:ring-1 focus:ring-blue-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {language === 'bn' ? 'লগইন পাসওয়ার্ড (Password / PIN) *' : 'Password / PIN *'}
                </label>
                <input
                  type="text"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="যেমন: Bn@2026 বা 1234"
                  className="w-full px-3 py-2 border rounded-md bg-white font-mono font-bold focus:ring-1 focus:ring-blue-800 focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* Personnel Identity */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider border-b pb-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-900" />
              {language === 'bn' ? 'ব্যক্তিগত বিবরণ (Personal Particulars)' : 'Personal Particulars'}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  {language === 'bn' ? 'পূর্ণ নাম (বাংলায়) *' : 'Full Name (Bengali) *'}
                </label>
                <input
                  type="text"
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder="যেমন: লেফটেন্যান্ট কমান্ডার আরিফুর রহমান"
                  className="w-full px-3 py-2 border rounded-md bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  {language === 'bn' ? 'Full Name (in English Capital) *' : 'Full Name (English) *'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value.toUpperCase())}
                  placeholder="e.g. ARIFUR RAHMAN BHUIYAN"
                  className="w-full px-3 py-2 border rounded-md bg-white font-mono uppercase focus:ring-1 focus:ring-blue-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-700 font-medium">
                    {language === 'bn' ? 'পদবী (Rank)' : 'Rank'}
                  </label>
                  {(role === 'regulating_office' ||
                    role === 'genform_cell_sailors' ||
                    role === 'genform_cell') && (
                    <div className="inline-flex rounded border border-slate-300 overflow-hidden text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          setType('officer');
                          setRankBn('লেফটেন্যান্ট');
                          setRankEn('Lt, BN');
                        }}
                        className={`px-2 py-0.5 font-bold cursor-pointer ${
                          type === 'officer'
                            ? 'bg-blue-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        কর্মকর্তা
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setType('sailor');
                          const firstSailor = OFFICIAL_SAILOR_RANKS[0]?.ranks[0] || 'এমসিপিও(এক্স)';
                          setRankBn(firstSailor);
                          setRankEn(`${firstSailor}, BN`);
                        }}
                        className={`px-2 py-0.5 font-bold cursor-pointer ${
                          type === 'sailor'
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        নাবিক
                      </button>
                    </div>
                  )}
                </div>

                <select
                  value={rankBn}
                  onChange={(e) => {
                    const val = e.target.value;
                    const selectedOfficer = officerRanks.find((r) => r.bn === val);
                    if (selectedOfficer) {
                      setType('officer');
                      setRankBn(selectedOfficer.bn);
                      setRankEn(selectedOfficer.en);
                    } else {
                      setType('sailor');
                      setRankBn(val);
                      setRankEn(`${val}, BN`);
                    }
                  }}
                  className="w-full px-3 py-2 border rounded-md bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                >
                  {role === 'regulating_office' ||
                  role === 'genform_cell_sailors' ||
                  role === 'genform_cell' ? (
                    <>
                      <optgroup label="কর্মকর্তা পদবী (Officer Ranks)">
                        {officerRanks.map((r, i) => (
                          <option key={`off-${i}`} value={r.bn}>
                            {r.bn} ({r.en})
                          </option>
                        ))}
                      </optgroup>
                      {OFFICIAL_SAILOR_RANKS.map((group, gIdx) => (
                        <optgroup key={`sal-${gIdx}`} label={`নাবিক — ${group.tierBn}`}>
                          {group.ranks.map((r, rIdx) => (
                            <option key={`sal-${gIdx}-${rIdx}`} value={r}>
                              {r}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </>
                  ) : type === 'officer' ? (
                    officerRanks.map((r, i) => (
                      <option key={i} value={r.bn}>
                        {r.bn} ({r.en})
                      </option>
                    ))
                  ) : (
                    OFFICIAL_SAILOR_RANKS.map((group, gIdx) => (
                      <optgroup key={gIdx} label={group.tierBn}>
                        {group.ranks.map((r, rIdx) => (
                          <option key={rIdx} value={r}>
                            {r}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  {language === 'bn' ? 'শাখা (Branch)' : 'Branch'}
                </label>
                <input
                  type="text"
                  value={branchBn}
                  onChange={(e) => setBranchBn(e.target.value)}
                  placeholder="এক্সিকিউটিভ / ইঞ্জিনিয়ারিং / সাপ্লাই"
                  className="w-full px-3 py-2 border rounded-md bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-medium mb-1">
                  {language === 'bn' ? 'নিযুক্ত পদবি / দায়িত্ব (Appointment)' : 'Appointment / Post'}
                </label>
                <input
                  type="text"
                  value={appointmentBn}
                  onChange={(e) => setAppointmentBn(e.target.value)}
                  placeholder="যেমন: অধিনায়ক / বিভাগীয় কর্মকর্তা / গানারি অফিসার"
                  className="w-full px-3 py-2 border rounded-md bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Unit / Base Selection with Memory Persistence */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-700 font-bold">
                {language === 'bn' ? 'বর্তমান নিযুক্ত জাহাজ বা ঘাঁটি (Base / Ship Unit)' : 'Current Base or Ship Unit'}
              </label>
              <button
                type="button"
                onClick={() => setShowAddUnit(!showAddUnit)}
                className="text-blue-900 hover:underline font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {language === 'bn' ? 'নতুন জাহাজ/ঘাঁটি যোগ করুন' : 'Add New Ship/Base'}
              </button>
            </div>

            {showAddUnit && (
              <div className="flex gap-2 mb-2 p-2.5 bg-blue-50/80 rounded-lg border border-blue-200">
                <input
                  type="text"
                  value={newUnitInput}
                  onChange={(e) => setNewUnitInput(e.target.value)}
                  placeholder="নতুন জাহাজ বা ঘাঁটির নাম লিখুন (যেমন: বাঃ নৌঃ জাঃ শের-ই-বাংলা)..."
                  className="flex-1 px-3 py-1.5 border rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
                />
                <button
                  type="button"
                  onClick={handleAddNewUnit}
                  className="px-3 py-1.5 bg-blue-900 text-white rounded font-medium hover:bg-blue-950 cursor-pointer"
                >
                  যোগ করুন
                </button>
              </div>
            )}

            <select
              value={baseUnitBn}
              onChange={(e) => {
                const nextUnit = e.target.value;
                setBaseUnitBn(nextUnit);
                setDutyPostingType(resolveDutyPostingType(undefined, nextUnit));
              }}
              className="w-full px-3 py-2 border rounded-md bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            >
              {units.map((u, i) => (
                <option key={i} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          {/* Residence Status & Ship/Base Duty Posting */}
          <div className="bg-amber-50/70 p-3.5 rounded-lg border border-amber-200 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-800 font-bold mb-1">
                  বসবাসের ধরন (ভিতরে / বাহিরে বসবাসকারী)
                </label>
                <select
                  value={residenceType}
                  onChange={(e) => setResidenceType(e.target.value as 'inside' | 'outside')}
                  className="w-full px-3 py-2 border border-amber-300 rounded-md bg-white font-semibold focus:ring-1 focus:ring-blue-800 focus:outline-none"
                >
                  <option value="inside">ভিতরে বসবাসকারী (Inside Living)</option>
                  <option value="outside">বাহিরে বসবাসকারী (Outside Living)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-800 font-bold mb-1">
                  বর্তমান কর্মস্থলের ধরন (জাহাজে নাকি ঘাঁটিতে কর্মরত)
                </label>
                <select
                  value={dutyPostingType}
                  onChange={(e) => setDutyPostingType(e.target.value as 'ship' | 'base')}
                  className="w-full px-3 py-2 border border-amber-300 rounded-md bg-white font-semibold focus:ring-1 focus:ring-blue-800 focus:outline-none"
                >
                  <option value="base">ঘাঁটিতে কর্মরত (Naval Base)</option>
                  <option value="ship">জাহাজে কর্মরত (Naval Ship)</option>
                </select>
              </div>
            </div>
            <div
              className={`text-[11px] font-bold px-2.5 py-1 rounded border ${
                mlrPreview.eligible
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              রসদ ভাতা (MLR): {mlrPreview.reasonBn}
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                {language === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-white font-mono focus:ring-1 focus:ring-blue-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">
                {language === 'bn' ? 'অফিসিয়াল ইমেইল' : 'Email Address'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@navy.mil.bd"
                className="w-full px-3 py-2 border rounded-md bg-white font-mono focus:ring-1 focus:ring-blue-800 focus:outline-none"
              />
            </div>
          </div>

          {/* Pay Grade, Basic Pay & Bank Details */}
          <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-blue-950 text-xs">
                বেতন গ্রেড, মূল বেতন ও ব্যাংক তথ্য ({JSI_PAY_DIRECTIVE_LABEL_BN})
              </div>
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
                className="px-2 py-1 border border-blue-300 rounded bg-white text-[11px] font-semibold text-blue-950"
              >
                <option value="">পদবি অনুযায়ী জেএসআই ০১/২০২৬ স্কেল...</option>
                {JSI_01_2026_RANK_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.labelBn} — ৳ {toBengaliDigits(p.basicPay.toLocaleString('en-IN'))}/-
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  বেতন গ্রেড (Grade ১–২০)
                </label>
                <select
                  value={payGradeNum}
                  onChange={(e) => {
                    const gNum = Number(e.target.value);
                    const info = getGradeInfo(gNum);
                    setPayGradeNum(gNum);
                    setPayScale(info.payScale);
                    setBasicPay(String(info.defaultBasicPay));
                  }}
                  className="w-full px-2.5 py-2 border rounded-md bg-white text-xs font-semibold"
                >
                  {GRADE_DEFINITIONS.map((g) => (
                    <option key={g.gradeNum} value={g.gradeNum}>
                      {g.labelBn} ({g.payScale})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  মূল বেতন (Basic Pay টাকা)
                </label>
                <input
                  type="text"
                  value={basicPay}
                  onChange={(e) => setBasicPay(e.target.value)}
                  placeholder="যেমন: 46000"
                  className="w-full px-2.5 py-2 border rounded-md bg-white font-mono text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  বেতন স্কেল (জেএসআই ০১/২০২৬)
                </label>
                <input
                  type="text"
                  value={payScale}
                  onChange={(e) => setPayScale(e.target.value)}
                  placeholder="যেমন: ৪৬,০০০ - ১,১০,৮০০/-"
                  className="w-full px-2.5 py-2 border rounded-md bg-white font-mono text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  ব্যাংকের নাম ও শাখা
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="ট্রাষ্ট ব্যাংক লিঃ, কাফরুল শাখা, ঢাকা"
                  className="w-full px-2.5 py-2 border rounded-md bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  ব্যাংক হিসাব নং
                </label>
                <input
                  type="text"
                  value={bankAccountNo}
                  onChange={(e) => setBankAccountNo(e.target.value)}
                  placeholder="০০৪১-০২১০০০৫৬৬৩"
                  className="w-full px-2.5 py-2 border rounded-md bg-white font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-md font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t.cancelBtn}
            </button>

            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-md shadow-sm transition-colors cursor-pointer"
            >
              <CheckCircle className="w-4 h-4 text-amber-300" />
              {isEditMode ? t.saveUserBtn : (language === 'bn' ? 'একাউন্ট তৈরি করুন' : 'Create Account')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
