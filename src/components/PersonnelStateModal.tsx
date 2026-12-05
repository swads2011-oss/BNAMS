import React, { useState } from 'react';
import { UserRoleProfile } from '../types/navy';
import { X, AlertTriangle, CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { formatDateDMY } from '../utils/dateHelper';

interface PersonnelStateModalProps {
  personnelList: UserRoleProfile[];
  initialPersonnel?: UserRoleProfile | null;
  targetDate: string;
  todayIso: string;
  isAdmin: boolean;
  isSavedState?: boolean;
  onSave: (
    pNo: string,
    serviceStatus:
      | 'present'
      | 'absent'
      | 'leave'
      | 'ty_duty'
      | 'break_out'
      | 'awol'
      | 'hospital'
      | 'custody',
    statusRemarks: string,
    statusIncidentDate: string,
    statusGxoRef: string,
    options?: { targetDate?: string; adminReason?: string }
  ) => void;
  onClose: () => void;
}

export const PersonnelStateModal: React.FC<PersonnelStateModalProps> = ({
  personnelList,
  initialPersonnel,
  targetDate,
  todayIso,
  isAdmin,
  isSavedState = false,
  onSave,
  onClose,
}) => {
  const isHistoricalDate = targetDate !== todayIso;
  const requireAdminReason = isAdmin && (isHistoricalDate || isSavedState);

  const [selectedPNo, setSelectedPNo] = useState(
    initialPersonnel ? initialPersonnel.pNo : personnelList[0]?.pNo || ''
  );
  const [serviceStatus, setServiceStatus] = useState<
    'present' | 'absent' | 'leave' | 'ty_duty' | 'break_out' | 'awol' | 'hospital' | 'custody'
  >(initialPersonnel?.serviceStatus || 'absent');
  const [statusRemarks, setStatusRemarks] = useState(initialPersonnel?.statusRemarks || '');
  const [statusIncidentDate, setStatusIncidentDate] = useState(
    initialPersonnel?.statusIncidentDate || targetDate || todayIso
  );
  const [statusGxoRef, setStatusGxoRef] = useState(initialPersonnel?.statusGxoRef || '');
  const [adminReason, setAdminReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedPerson = personnelList.find((p) => p.pNo === selectedPNo);
  const previousPersonStatus = selectedPerson?.serviceStatus || 'present';

  type ServiceStatusType =
    | 'present'
    | 'absent'
    | 'leave'
    | 'ty_duty'
    | 'break_out'
    | 'awol'
    | 'hospital'
    | 'custody';

  const handleStatusChange = (newStatus: ServiceStatusType) => {
    const wasAway = previousPersonStatus !== 'present' || serviceStatus !== 'present';
    setServiceStatus(newStatus);

    if (newStatus === 'present') {
      if (wasAway) {
        setStatusIncidentDate(targetDate || todayIso);
        setStatusGxoRef('');
        setStatusRemarks('উপস্থিত');
      } else if (!statusRemarks.trim() || statusRemarks === 'স্বাভাবিক কর্তব্য পালনরত') {
        setStatusRemarks('উপস্থিত');
      }
    } else {
      if (
        statusRemarks.trim() === 'উপস্থিত' ||
        statusRemarks.trim() === 'স্বাভাবিক কর্তব্য পালনরত'
      ) {
        setStatusRemarks('');
      }
      if (!statusIncidentDate) {
        setStatusIncidentDate(targetDate || todayIso);
      }
    }
  };

  const quickRemarkOptions =
    serviceStatus === 'present'
      ? [
          'উপস্থিত',
          'ছুটি হতে প্রত্যাবর্তন ও উপস্থিত',
          'অস্থায়ী কর্তব্য হতে প্রত্যাবর্তন ও উপস্থিত',
          'পলায়ন হতে প্রত্যাবর্তন ও উপস্থিত',
          'চিকিৎসা শেষে প্রত্যাবর্তন ও উপস্থিত',
          'কাস্টডি হতে প্রত্যাবর্তন ও উপস্থিত',
        ]
      : serviceStatus === 'leave'
      ? [
          'বাৎসরিক ছুটিতে (PL) গমন',
          'নৈমিত্তিক ছুটিতে (CL) গমন',
          'অসুস্থতা জনিত ছুটিতে গমন',
        ]
      : serviceStatus === 'ty_duty'
      ? [
          'অস্থায়ী কর্তব্যে (TAD) গমন',
          'প্রশিক্ষণ / কোর্সে অস্থায়ী গমন',
          'বিশেষ দায়িত্বে অস্থায়ী গমন',
        ]
      : serviceStatus === 'awol'
      ? ['পলায়ন (AWOL)', 'ছুটি শেষে অননুমোদিত অনুপস্থিতি / পলায়ন']
      : serviceStatus === 'break_out'
      ? ['অনুমতি ব্যতিরেকে ঘাঁটি / জাহাজ ত্যাগ']
      : serviceStatus === 'hospital'
      ? ['সিএমএইচ / নৌ হাসপাতালে ভর্তি']
      : serviceStatus === 'custody'
      ? ['কোয়ার্টার গার্ড / সামরিক হেফাজতে আটক']
      : ['বিনা অনুমতিতে রোল কলে অনুপস্থিত', 'বিলম্বে উপস্থিতি / অনুপস্থিত'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPNo) return;

    if (!isAdmin && targetDate !== todayIso) {
      setErrorMsg('শুধুমাত্র আজকের তারিখের স্টেট এডিট করা যাবে। পূর্ববর্তী দিনের স্টেট পরিবর্তন নিষিদ্ধ।');
      return;
    }

    if (requireAdminReason && adminReason.trim().length < 3) {
      setErrorMsg('সংরক্ষিত বা পূর্ববর্তী দিনের স্টেট পরিবর্তন করতে অ্যাডমিন এডিটের সুনির্দিষ্ট কারণ (কমপক্ষে ৩ অক্ষর) লিখুন।');
      return;
    }

    const finalRemarks =
      statusRemarks.trim() ||
      (serviceStatus === 'present' ? 'উপস্থিত' : '');
    const finalIncidentDate =
      statusIncidentDate || (serviceStatus === 'present' && previousPersonStatus !== 'present' ? targetDate || todayIso : '');

    setErrorMsg('');
    onSave(
      selectedPNo,
      serviceStatus,
      finalRemarks,
      finalIncidentDate,
      statusGxoRef.trim(),
      {
        targetDate,
        adminReason: requireAdminReason ? adminReason.trim() : undefined,
      }
    );
    onClose();
  };

  const statusOptions = [
    {
      value: 'present',
      labelBn: '🟢 উপস্থিত (প্রত্যাবর্তন / স্বাভাবিক কর্তব্য)',
      descBn: 'পলায়ন, অস্থায়ী কর্তব্য বা ছুটি হতে ফিরে আসলে এই অপশন সিলেক্ট করুন।',
      badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-300',
    },
    {
      value: 'absent',
      labelBn: '🔴 অনুপস্থিত (অননুমোদিত / রোল কলে অনুপস্থিত)',
      descBn: 'সদস্য অনুমতি বা বৈধ কারণ ব্যতীত কর্মস্থল/প্যারেডে অনুপস্থিত রয়েছেন।',
      badgeColor: 'text-rose-800 bg-rose-50 border-rose-400',
    },
    {
      value: 'leave',
      labelBn: '🔵 ছুটিতে গমন (Privilege / Casual Leave)',
      descBn: 'অনুমোদিত ছুটিতে নৌঘাঁটি ত্যাগে রয়েছেন।',
      badgeColor: 'text-blue-700 bg-blue-50 border-blue-300',
    },
    {
      value: 'ty_duty',
      labelBn: '🟡 অস্থায়ী কর্তব্যে নিয়োজিত (Temporary Duty - TAD)',
      descBn: 'অন্য ইউনিট বা জাহাজে সাময়িক দায়িত্বে প্রেরিত।',
      badgeColor: 'text-amber-700 bg-amber-50 border-amber-300',
    },
    {
      value: 'break_out',
      labelBn: '🔴 অবৈধভাবে ঘাঁটি ত্যাগ (Breaking Out / Unauthorized Absence)',
      descBn: 'অনুমতি ব্যতিরেকে নৌঘাঁটি বা জাহাজ ত্যাগ করিয়াছেন।',
      badgeColor: 'text-rose-700 bg-rose-50 border-rose-300',
    },
    {
      value: 'awol',
      labelBn: '⛔ পলায়ন (AWOL / Deserter)',
      descBn: 'নির্ধারিত মেয়াদের অধিক সময় কর্মস্থলে অনুপস্থিত বা পলায়নকারী।',
      badgeColor: 'text-red-900 bg-red-100 border-red-400',
    },
    {
      value: 'hospital',
      labelBn: '🟠 সামরিক হাসপাতালে ভর্তি (Hospital / Sick Berth)',
      descBn: 'সিএমএইচ বা নেভাল হাসপাতালে চিকিৎসাধীন।',
      badgeColor: 'text-orange-700 bg-orange-50 border-orange-300',
    },
    {
      value: 'custody',
      labelBn: '🟣 নজরদারি / কোয়ার্টার গার্ড হেফাজতে (Custody / Arrest)',
      descBn: 'শৃঙ্খলাজনিত কারণে সামরিক হেফাজতে নিয়োজিত।',
      badgeColor: 'text-purple-700 bg-purple-50 border-purple-300',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full max-h-[94vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-rose-900/80 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">
                {isHistoricalDate
                  ? `পূর্ববর্তী দিনের স্টেট এডিট (${formatDateDMY(targetDate)})`
                  : 'নৌ সদস্যের দৈনিক স্টেট চিহ্নিত ও হালনাগাদ'}
              </h3>
              <p className="text-xs text-slate-300">
                তারিখ: {formatDateDMY(targetDate)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">

          {/* Sailor / Officer Selection */}
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              নৌ সদস্য নির্বাচন করুন:
            </label>
            <select
              value={selectedPNo}
              onChange={(e) => {
                setSelectedPNo(e.target.value);
                const p = personnelList.find((item) => item.pNo === e.target.value);
                if (p) {
                  setServiceStatus(p.serviceStatus || 'absent');
                  setStatusRemarks(
                    p.statusRemarks || (p.serviceStatus === 'present' ? 'উপস্থিত' : '')
                  );
                  setStatusIncidentDate(p.statusIncidentDate || targetDate || todayIso);
                  setStatusGxoRef(p.statusGxoRef || '');
                }
              }}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 text-slate-900 font-medium"
            >
              {personnelList.map((person) => (
                <option key={person.pNo} value={person.pNo}>
                  {person.pNo} - {person.nameBn} ({person.rankBn || person.rank}) -{' '}
                  {person.baseUnitBn?.split('(')[0]}
                </option>
              ))}
            </select>
          </div>

          {selectedPerson && (
            <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-900 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-amber-400">
                {selectedPerson.photoUrl ? (
                  <img src={selectedPerson.photoUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  selectedPerson.rank.slice(0, 2)
                )}
              </div>
              <div className="leading-tight">
                <div className="font-bold text-slate-900 text-xs">{selectedPerson.nameBn}</div>
                <div className="text-[11px] text-slate-600">
                  {selectedPerson.rankBn} ({selectedPerson.type === 'officer' ? 'P.No' : 'O.No'}:{' '}
                  {selectedPerson.pNo})
                </div>
                <div className="text-[10.5px] text-blue-950 font-medium mt-0.5">
                  শাখা: {selectedPerson.branchBn} · {selectedPerson.baseUnitBn?.split('(')[0]}
                </div>
              </div>
            </div>
          )}

          {/* New State Selection */}
          <div>
            <label className="block font-semibold text-slate-800 mb-1.5">
              নির্ধারিত স্টেট / অবস্থা চিহ্নিত করুন:
            </label>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {statusOptions.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer transition-all ${
                    serviceStatus === opt.value
                      ? `${opt.badgeColor} ring-2 ring-blue-500/20 font-bold`
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceStatus"
                    value={opt.value}
                    checked={serviceStatus === opt.value}
                    onChange={() => handleStatusChange(opt.value as ServiceStatusType)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-xs">{opt.labelBn}</div>
                    <div className="text-[10px] opacity-80">{opt.descBn}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {serviceStatus === 'present' && previousPersonStatus !== 'present' && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg text-[11px] text-emerald-950 font-medium">
              প্রত্যাবর্তন শনাক্ত হয়েছে: প্রত্যাবর্তনের তারিখ <strong>{formatDateDMY(statusIncidentDate || targetDate || todayIso)}</strong> এবং মন্তব্যে <strong>&ldquo;উপস্থিত&rdquo;</strong> স্বয়ংক্রিয়ভাবে সেট করা হয়েছে (প্রয়োজনে নিচে আদেশ/জিএক্সও ও মন্তব্য পরিবর্তন বা সিলেক্ট করুন)।
            </div>
          )}

          {/* Incident Date & GXO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                কার্যকর / গমন / প্রত্যাবর্তনের তারিখ:
              </label>
              <input
                type="date"
                value={statusIncidentDate}
                onChange={(e) => setStatusIncidentDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                আদেশ / জিএক্সও (স্মারক নং / রেফারেন্স):
              </label>
              <input
                type="text"
                value={statusGxoRef}
                onChange={(e) => setStatusGxoRef(e.target.value)}
                placeholder="যেমন: GXO/412/26 dt. 20-01-2026"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Remarks (Quick Select + Manual Edit) */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-800">
              মন্তব্য / বিস্তারিত বিবরণ (ম্যানুয়াল লিখুন বা সিলেক্ট করুন):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quickRemarkOptions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setStatusRemarks(chip)}
                  className={`px-2 py-0.5 rounded border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    statusRemarks.trim() === chip
                      ? 'bg-blue-900 text-white border-blue-950'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
            <textarea
              value={statusRemarks}
              onChange={(e) => setStatusRemarks(e.target.value)}
              rows={2}
              placeholder="মন্তব্য বা বিস্তারিত বিবরণ ম্যানুয়ালি লিখুন অথবা উপরের অপশন থেকে সিলেক্ট করুন..."
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-900"
            />
          </div>

          {/* Mandatory Admin Edit Reason */}
          {requireAdminReason && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl space-y-1.5">
              <label className="block font-bold text-rose-950">
                অ্যাডমিন সংশোধনের কারণ (বাধ্যতামূলক — স্থায়ীভাবে সংরক্ষিত হবে) *
              </label>
              <textarea
                value={adminReason}
                onChange={(e) => setAdminReason(e.target.value)}
                rows={2}
                required
                placeholder="সংরক্ষিত দৈনিক স্টেট পরিবর্তন করার সুনির্দিষ্ট কারণ লিখুন (যেমন: রোল কল সংশোধনী বা ভুলবশত অনুপস্থিত এন্ট্রি সংশোধন)..."
                className="w-full p-2 border border-rose-300 rounded-lg bg-white text-xs focus:outline-none focus:ring-1 focus:ring-rose-700"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 bg-rose-100 border border-rose-300 text-rose-900 rounded-lg text-[11px] font-bold">
              {errorMsg}
            </div>
          )}

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-300" />
              স্টেট সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
