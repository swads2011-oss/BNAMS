import React, { useState } from 'react';
import { Application, ApplicationCategory, AttachedDocument } from '../types/navy';
import { getSavedNavyUnits, saveNewNavyUnit } from '../utils/navyUnits';
import { PhotoUploadInput } from './PhotoUploadInput';
import { DocumentAttachmentInput } from './DocumentAttachmentInput';
import { useLanguage } from '../context/LanguageContext';
import {
  FileEdit,
  X,
  CheckCircle,
  Plus,
  Ship,
  Calendar,
  Heart,
  GraduationCap,
  Award,
  Trash2,
  AlertTriangle,
  FolderPlus,
} from 'lucide-react';

interface ApplicationEditModalProps {
  application: Application;
  onSave: (updatedApp: Application) => void;
  onDelete: (appId: string) => void;
  onClose: () => void;
}

export const ApplicationEditModal: React.FC<ApplicationEditModalProps> = ({
  application,
  onSave,
  onDelete,
  onClose,
}) => {
  const { language, t } = useLanguage();
  const [units, setUnits] = useState<string[]>(() => getSavedNavyUnits());
  const [newUnitInput, setNewUnitInput] = useState('');
  const [showAddUnit, setShowAddUnit] = useState(false);

  // Applicant Photo State
  const [applicantPhoto, setApplicantPhoto] = useState(
    application.applicantPhotoUrl || application.applicant.photoUrl || ''
  );

  // Form states
  const [titleBn, setTitleBn] = useState(application.titleBn);
  const [urgency, setUrgency] = useState(application.urgency);
  const [justification, setJustification] = useState(application.details.justificationBn);

  // Transfer
  const [targetUnit, setTargetUnit] = useState(
    application.details.targetUnitBn || units[0]
  );
  const [transferType, setTransferType] = useState<'permanent' | 'tad'>(
    application.details.transferType || 'permanent'
  );
  const [tadDuration, setTadDuration] = useState(
    application.details.tadDurationDays || 30
  );
  const [nhqRef, setNhqRef] = useState(
    application.details.nhqLetterRef || ''
  );
  const [familyAccompanying, setFamilyAccompanying] = useState(
    application.details.familyAccompanying || ''
  );
  const [accommodationStatus, setAccommodationStatus] = useState(
    application.details.accommodationStatus || ''
  );

  // Leave
  const [leaveType, setLeaveType] = useState(
    application.details.leaveTypeBn || 'সুবিধাজনক ছুটি (Privilege Leave - PL)'
  );
  const [leaveDays, setLeaveDays] = useState(application.details.leaveDays || 15);
  const [startDate, setStartDate] = useState(application.details.startDate || '');
  const [endDate, setEndDate] = useState(application.details.endDate || '');
  const [leaveAddress, setLeaveAddress] = useState(
    application.details.leaveAddress || ''
  );
  const [relievingOfficer, setRelievingOfficer] = useState(
    application.details.relievingOfficer || ''
  );

  // Marriage
  const [spouseNameBn, setSpouseNameBn] = useState(
    application.details.spouseNameBn || ''
  );
  const [spouseNameEn, setSpouseNameEn] = useState(
    application.details.spouseNameEn || ''
  );
  const [spouseFatherName, setSpouseFatherName] = useState(
    application.details.spouseFatherName || ''
  );
  const [spouseNid, setSpouseNid] = useState(
    application.details.spouseNid || ''
  );
  const [marriageDate, setMarriageDate] = useState(
    application.details.marriageDate || ''
  );

  // Education
  const [childName, setChildName] = useState(application.details.childName || '');
  const [childDob, setChildDob] = useState(application.details.childDob || '');
  const [schoolName, setSchoolName] = useState(
    application.details.institutionName || ''
  );
  const [classGrade, setClassGrade] = useState(
    application.details.classOrGrade || ''
  );
  const [claimAmount, setClaimAmount] = useState(
    application.details.monthlyClaimAmount || 2000
  );

  // Retirement
  const [serviceYears, setServiceYears] = useState(
    application.details.serviceLengthYears || 28
  );
  const [lprStartDate, setLprStartDate] = useState(
    application.details.lprStartDate || ''
  );
  const [finalRetireDate, setFinalRetireDate] = useState(
    application.details.finalRetirementDate || ''
  );

  // Other Applications (অন্যান্য আবেদন)
  const [otherSubject, setOtherSubject] = useState(
    application.details.otherSubjectBn || application.titleBn
  );
  const [otherCategoryType, setOtherCategoryType] = useState(
    application.details.otherCategoryType || 'আবাসন ও কোয়ার্টার'
  );

  // Sailor Clothing Exchange Items
  const [clothingItems, setClothingItems] = useState(
    application.details.clothingItems || []
  );
  const [clothingRemarks, setClothingRemarks] = useState(
    application.details.clothingRemarks || ''
  );

  // Supporting Document Attachments
  const [attachedDocs, setAttachedDocs] = useState<string[]>(
    application.details.attachedDocs || []
  );
  const [attachedFilesData, setAttachedFilesData] = useState<AttachedDocument[]>(
    application.details.attachedFilesData || []
  );

  // Delete confirmation state
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleAddNewUnit = () => {
    if (newUnitInput.trim()) {
      const updated = saveNewNavyUnit(newUnitInput.trim());
      setUnits(updated);
      setTargetUnit(newUnitInput.trim());
      setNewUnitInput('');
      setShowAddUnit(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updated: Application = {
      ...application,
      titleBn,
      urgency,
      applicant: {
        ...application.applicant,
        photoUrl: applicantPhoto,
      },
      applicantPhotoUrl: applicantPhoto,
      details: {
        ...application.details,
        justificationBn: justification,
        targetUnitBn: targetUnit,
        targetUnitEn: targetUnit,
        transferType,
        tadDurationDays: tadDuration,
        nhqLetterRef: nhqRef,
        familyAccompanying,
        accommodationStatus,
        leaveTypeBn: leaveType,
        leaveDays,
        startDate,
        endDate,
        leaveAddress,
        relievingOfficer,
        spouseNameBn,
        spouseNameEn,
        spouseFatherName,
        spouseNid,
        marriageDate,
        childName,
        childDob,
        institutionName: schoolName,
        classOrGrade: classGrade,
        monthlyClaimAmount: claimAmount,
        serviceLengthYears: serviceYears,
        lprStartDate,
        finalRetirementDate: finalRetireDate,
        otherSubjectBn: otherSubject,
        otherCategoryType,
        ...(application.category === 'clothing'
          ? { clothingItems, clothingRemarks }
          : {}),
        attachedDocs,
        attachedFilesData,
      },
    };

    onSave(updated);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <FileEdit className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">
                  {language === 'bn' ? 'আবেদন সংশোধন ও সম্পাদনা' : 'Edit Application Record'}
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                  {application.trackingNumber}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {language === 'bn' ? 'আবেদনকারী:' : 'Applicant:'} {application.applicant.nameBn} ({application.applicant.pNo})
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
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs flex-1 bg-slate-50">
          {/* Photo Upload Section for Applicant */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <PhotoUploadInput
              currentPhotoUrl={applicantPhoto}
              onPhotoChange={setApplicantPhoto}
              label={language === 'bn' ? 'আবেদনকারী কর্মকর্তার / নাবিকের পাসপোর্ট সাইজ ছবি' : 'Applicant Passport Photo'}
              hint={t.applicantPhotoHint}
              type={application.applicant.type}
              aspectRatio="passport"
            />
          </div>

          {/* Title and Urgency */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-3">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                {language === 'bn' ? 'আবেদনের শিরোনাম (বাংলায়)' : 'Application Title'}
              </label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                className="w-full px-3 py-2 border rounded text-xs focus:ring-1 focus:ring-blue-900 focus:outline-none"
                required
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="text-slate-700 font-bold">
                {language === 'bn' ? 'জরুরি মাত্রা (Urgency):' : 'Urgency Level:'}
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'routine', label: t.urgencyRoutine, bg: 'bg-slate-100' },
                  { id: 'priority', label: t.urgencyPriority, bg: 'bg-amber-100 text-amber-900' },
                  { id: 'immediate', label: t.urgencyImmediate, bg: 'bg-rose-100 text-rose-900 font-bold' },
                ].map((u) => (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => setUrgency(u.id as any)}
                    className={`px-3 py-1 rounded text-xs transition-colors cursor-pointer ${
                      urgency === u.id ? `${u.bg} ring-2 ring-blue-900` : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category specific edit */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] border-b pb-1.5">
              {language === 'bn' ? `ক্যাটাগরি নির্দিষ্ট তথ্য (${application.category.toUpperCase()})` : `Category Details (${application.category.toUpperCase()})`}
            </h4>

            {application.category === 'transfer' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold">
                      {language === 'bn' ? 'বদলি / পদায়নের গন্তব্য ইউনিট / জাহাজ' : 'Target Unit or Ship'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddUnit(!showAddUnit)}
                      className="text-blue-900 hover:underline font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'নতুন জাহাজ/ঘাঁটি যোগ' : 'Add New Unit'}
                    </button>
                  </div>

                  {showAddUnit && (
                    <div className="flex gap-2 mb-2 p-2 bg-blue-50 rounded border border-blue-200">
                      <input
                        type="text"
                        value={newUnitInput}
                        onChange={(e) => setNewUnitInput(e.target.value)}
                        placeholder="নতুন জাহাজ বা ঘাঁটির নাম লিখুন..."
                        className="flex-1 px-3 py-1.5 border rounded text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddNewUnit}
                        className="px-3 py-1.5 bg-blue-900 text-white rounded font-medium cursor-pointer"
                      >
                        যোগ করুন
                      </button>
                    </div>
                  )}

                  <select
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs bg-white font-medium"
                  >
                    {units.map((u, i) => (
                      <option key={i} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'বদলির ধরণ' : 'Transfer Type'}
                  </label>
                  <select
                    value={transferType}
                    onChange={(e) => setTransferType(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded text-xs"
                  >
                    <option value="permanent">{language === 'bn' ? 'স্থায়ী বদলি (Permanent)' : 'Permanent Posting'}</option>
                    <option value="tad">{language === 'bn' ? 'অস্থায়ী বদলি (TAD)' : 'Temporary (TAD)'}</option>
                  </select>
                </div>

                {transferType === 'tad' && (
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      {language === 'bn' ? 'টিএডি মেয়াদ (দিন)' : 'TAD Duration (Days)'}
                    </label>
                    <input
                      type="number"
                      value={tadDuration}
                      onChange={(e) => setTadDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded text-xs font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {application.category === 'leave' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'ছুটির প্রকারভেদ' : 'Leave Type'}
                  </label>
                  <input
                    type="text"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'ছুটির মেয়াদ (দিন)' : 'Leave Days'}
                  </label>
                  <input
                    type="number"
                    value={leaveDays}
                    onChange={(e) => setLeaveDays(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {application.category === 'marriage' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'জীবনসঙ্গিনীর নাম (বাংলা)' : 'Spouse Name (Bengali)'}
                  </label>
                  <input
                    type="text"
                    value={spouseNameBn}
                    onChange={(e) => setSpouseNameBn(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'Spouse Name (English)' : 'Spouse Name (English)'}
                  </label>
                  <input
                    type="text"
                    value={spouseNameEn}
                    onChange={(e) => setSpouseNameEn(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border rounded text-xs font-mono uppercase"
                  />
                </div>
              </div>
            )}

            {application.category === 'education' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'সন্তানের নাম' : 'Child Name'}
                  </label>
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'মাসিক দাবি (টাকা)' : 'Monthly Claim (BDT)'}
                  </label>
                  <input
                    type="number"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {application.category === 'retirement' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'চাকুরিকাল (বছর)' : 'Service Years'}
                  </label>
                  <input
                    type="number"
                    value={serviceYears}
                    onChange={(e) => setServiceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {language === 'bn' ? 'এলপিআর শুরুর তারিখ' : 'LPR Start Date'}
                  </label>
                  <input
                    type="date"
                    value={lprStartDate}
                    onChange={(e) => setLprStartDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {application.category === 'other' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      {language === 'bn' ? 'আবেদনের বিষয় / শিরোনাম' : 'Application Subject / Title'}
                    </label>
                    <input
                      type="text"
                      value={otherSubject}
                      onChange={(e) => setOtherSubject(e.target.value)}
                      className="w-full px-3 py-2 border rounded text-xs font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">
                      {language === 'bn' ? 'আবেদনের ধরন' : 'Category Type'}
                    </label>
                    <select
                      value={otherCategoryType}
                      onChange={(e) => setOtherCategoryType(e.target.value)}
                      className="w-full px-3 py-2 border rounded text-xs"
                    >
                      <option value="আবাসন ও কোয়ার্টার">আবাসন ও কোয়ার্টার (Accommodation / Married Quarter)</option>
                      <option value="ঋণ ও আর্থিক অনুদান">ঋণ ও আর্থিক অনুদান (Loan / Welfare Advance)</option>
                      <option value="কল্যাণ ও পরিবার সহায়তা">কল্যাণ ও পরিবার সহায়তা (Welfare Assistance)</option>
                      <option value="বিশেষ অনুমতি ও এনওসি">বিশেষ অনুমতি ও এনওসি (Special Permission / NOC)</option>
                      <option value="অন্যান্য প্রশাসনিক আবেদন">অন্যান্য প্রশাসনিক আবেদন (General Administrative)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {application.category === 'clothing' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">ক্লোথিং আইটেম তালিকা</span>
                  <button
                    type="button"
                    onClick={() =>
                      setClothingItems((prev) => [
                        ...prev,
                        {
                          id: `cl_${Date.now()}`,
                          itemNameBn: 'সাদা ইউনিফর্ম নং-৬ (জাম্পার ও ট্রাউজার)',
                          currentSize: '',
                          requestedSize: '',
                          quantity: 1,
                          reasonBn: '',
                        },
                      ])
                    }
                    className="px-2.5 py-1 bg-blue-900 text-white rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> আইটেম যোগ
                  </button>
                </div>
                {clothingItems.map((item) => (
                  <div key={item.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-2.5 border rounded bg-slate-50">
                    <input
                      type="text"
                      value={item.itemNameBn}
                      onChange={(e) =>
                        setClothingItems((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, itemNameBn: e.target.value } : c))
                        )
                      }
                      placeholder="আইটেমের নাম"
                      className="sm:col-span-2 px-2 py-1.5 border rounded bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={item.currentSize}
                      onChange={(e) =>
                        setClothingItems((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, currentSize: e.target.value } : c))
                        )
                      }
                      placeholder="বর্তমান সাইজ"
                      className="px-2 py-1.5 border rounded bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={item.requestedSize}
                      onChange={(e) =>
                        setClothingItems((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, requestedSize: e.target.value } : c))
                        )
                      }
                      placeholder="প্রার্থিত সাইজ"
                      className="px-2 py-1.5 border rounded bg-white text-xs"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">সরবরাহ মন্তব্য</label>
                  <input
                    type="text"
                    value={clothingRemarks}
                    onChange={(e) => setClothingRemarks(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Justification */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.justificationLabel}
            </label>
            <textarea
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border rounded text-xs focus:ring-1 focus:ring-blue-900 focus:outline-none"
            />
          </div>

          {/* Supporting Document Attachments */}
          <div className="bg-white p-4 rounded-lg border border-slate-200">
            <DocumentAttachmentInput
              attachedDocs={attachedDocs}
              attachedFilesData={attachedFilesData}
              onChange={(docs, files) => {
                setAttachedDocs(docs);
                setAttachedFilesData(files);
              }}
              helperText={
                language === 'bn'
                  ? 'আবেদনের স্বপক্ষে প্রয়োজনীয় প্রমাণক, সনদ বা আদেশের কপি সংযুক্ত বা পরিবর্তন করুন।'
                  : 'Manage attached supporting documents and files.'
              }
            />
          </div>

          {/* Actions & Delete Confirmation */}
          <div className="flex items-center justify-between pt-3 border-t">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-semibold text-rose-700 hover:text-rose-900 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {language === 'bn' ? 'আবেদন মুছে ফেলুন (Delete)' : 'Delete Application'}
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-rose-50 p-2 rounded border border-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span className="text-xs text-rose-900 font-bold">
                  {language === 'bn' ? 'নিশ্চিত মুছে ফেলতে চান?' : 'Confirm deletion?'}
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(application.id)}
                  className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded text-xs font-bold cursor-pointer"
                >
                  {language === 'bn' ? 'হ্যাঁ, মুছুন' : 'Yes, Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-slate-600 hover:underline cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs rounded-md shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                {language === 'bn' ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
