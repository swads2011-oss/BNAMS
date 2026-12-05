import React, { useState } from 'react';
import { UserRoleProfile, Application } from '../types/navy';
import {
  Users,
  Search,
  UserPlus,
  KeyRound,
  Shield,
  FileText,
  Phone,
  Mail,
  CheckCircle2,
  Trash2,
  Edit3,
  Lock,
  Anchor,
  UserCheck,
  User,
  Camera,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BasePersonnelDirectoryProps {
  currentUser: UserRoleProfile;
  accounts: UserRoleProfile[];
  applications: Application[];
  onSwitchUser: (account: UserRoleProfile) => void;
  onOpenRegister: () => void;
  onEditAccount?: (account: UserRoleProfile) => void;
  onDeleteAccount?: (accountId: string) => void;
}

export const BasePersonnelDirectory: React.FC<BasePersonnelDirectoryProps> = ({
  currentUser,
  accounts,
  applications,
  onSwitchUser,
  onOpenRegister,
  onEditAccount,
  onDeleteAccount,
}) => {
  const { language, t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';

  if (!isAdmin) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200 my-8">
        <p className="text-rose-700 font-bold text-sm">
          {language === 'bn'
            ? 'ইউজার ও একাউন্টস মেন্যু শুধুমাত্র এডমিন আইডিতে সংরক্ষিত।'
            : 'Access Restricted: Users & Accounts is restricted to Admin ID.'}
        </p>
      </div>
    );
  }

  // Filter accounts
  const filtered = accounts.filter((acc) => {
    const matchesSearch =
      acc.nameBn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.pNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.rank.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.baseUnitBn.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterRole === 'all') return true;
    if (filterRole === 'commanding_officer') return acc.role === 'commanding_officer';
    if (filterRole === 'executive_officer') return acc.role === 'executive_officer';
    if (filterRole === 'divisional_officer')
      return (
        acc.role === 'divisional_officer_officers' ||
        acc.role === 'divisional_officer_sailors' ||
        acc.role === 'additional_divisional_officer' ||
        acc.role === 'staff_officer'
      );
    if (filterRole === 'supply_officer') return acc.role === 'supply_officer';
    if (filterRole === 'clothing_office') return acc.role === 'clothing_office';
    if (filterRole === 'regulating_office') return acc.role === 'regulating_office';
    if (filterRole === 'genform_cell')
      return (
        acc.role === 'genform_cell' ||
        acc.role === 'genform_cell_officers' ||
        acc.role === 'genform_cell_sailors'
      );
    if (filterRole === 'applicant')
      return acc.role === 'applicant_officer' || acc.role === 'applicant_sailor';

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-900" />
              {t.directoryTitle}
            </h2>
            {isAdmin && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                {language === 'bn' ? 'অ্যাডমিন মোড' : 'Admin Mode'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            {t.directorySubtitle}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={onOpenRegister}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white font-semibold text-xs rounded-lg transition-colors shadow-sm self-start md:self-auto cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-amber-300" />
            {t.addUserBtn}
          </button>
        )}
      </div>

      {/* Admin Notice Banner with Cloud Account Confirmation */}
      {isAdmin && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-blue-950 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-500" />
              {language === 'bn' ? 'সুপার অ্যাডমিন ক্ষমতা (Admin Privileges Active):' : 'Super Admin Privileges Active:'}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {language === 'bn' ? 'ক্লাউড অ্যাকাউন্ট সিঙ্ক সক্রিয় (Universal Cloud Access)' : 'Cloud Account Sync Active'}
            </span>
          </div>
          <p className="text-blue-900 leading-relaxed">
            {language === 'bn' 
              ? 'ক্লাউড ডেটাবেস সক্রিয়: আপনি বর্তমান কম্পিউটার থেকে এডমিন হিসেবে যে ইউজার আইডি বা আবেদন যোগ করবেন, তা সরাসরি কেন্দ্রীয় ক্লাউড সার্ভারে সংরক্ষিত হবে। ফলে যেকোনো কম্পিউটার, ল্যাপটপ বা মোবাইল ফোন হতে ঠিক জিমেইল আইডির মতো এক্সেস ও লগইন করা যাবে। ইউজার ও একাউন্টস মেন্যু শুধুমাত্র এডমিন আইডিতেই প্রদর্শিত হবে।'
              : 'Universal Cloud Database Active: Any user account or application created from this computer is saved to the central cloud server. Users can now access and log in from any computer or mobile device seamlessly like Gmail.'}
          </p>
        </div>
      )}

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={language === 'bn' ? 'ইউজারনেম / ব্যক্তিগত নং (P.No / O.No), নাম, পদবী, বা ঘাঁটি দিয়ে খুঁজুন...' : 'Search by username, P.No, name, rank, or unit...'}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs bg-slate-50/50 focus:bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 text-xs overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: `${t.roleFilterAll} (${accounts.length})` },
              {
                id: 'commanding_officer',
                label: `অধিনায়ক (${accounts.filter((a) => a.role === 'commanding_officer').length})`,
              },
              {
                id: 'executive_officer',
                label: `নির্বাহী কর্মকর্তা (${accounts.filter((a) => a.role === 'executive_officer').length})`,
              },
              {
                id: 'divisional_officer',
                label: `বিভাগীয় কর্মকর্তা (${accounts.filter((a) => a.role === 'divisional_officer_officers' || a.role === 'divisional_officer_sailors' || a.role === 'additional_divisional_officer' || a.role === 'staff_officer').length})`,
              },
              {
                id: 'supply_officer',
                label: `সরবরাহ কর্মকর্তা (${accounts.filter((a) => a.role === 'supply_officer').length})`,
              },
              {
                id: 'clothing_office',
                label: `ক্লোথিং অফিস (${accounts.filter((a) => a.role === 'clothing_office').length})`,
              },
              {
                id: 'regulating_office',
                label: `রেগুলেটিং অফিস (${accounts.filter((a) => a.role === 'regulating_office').length})`,
              },
              {
                id: 'genform_cell',
                label: `${t.roleFilterCell} (${accounts.filter((a) => a.role === 'genform_cell' || a.role === 'genform_cell_officers' || a.role === 'genform_cell_sailors').length})`,
              },
              {
                id: 'applicant',
                label: `${t.roleFilterApplicant} (${accounts.filter((a) => a.role === 'applicant_officer' || a.role === 'applicant_sailor').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterRole(tab.id)}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  filterRole === tab.id
                    ? 'bg-blue-900 text-white font-bold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Personnel Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((acc) => {
          const isUserAdmin = acc.role === 'admin' || acc.pNo === 'admin';
          const isUserCO = acc.role === 'commanding_officer';
          const isUserDO =
            acc.role === 'staff_officer' ||
            acc.role === 'divisional_officer_officers' ||
            acc.role === 'divisional_officer_sailors' ||
            acc.role === 'additional_divisional_officer' ||
            acc.role === 'executive_officer';
          const isUserSupply = acc.role === 'supply_officer' || acc.role === 'clothing_office';
          const isUserCell =
            acc.role === 'genform_cell' ||
            acc.role === 'genform_cell_officers' ||
            acc.role === 'genform_cell_sailors' ||
            acc.role === 'regulating_office';

          return (
            <div
              key={acc.id}
              className={`bg-white rounded-xl border p-5 shadow-sm space-y-3 transition-all hover:shadow-md ${
                isUserAdmin
                  ? 'border-amber-400/80 bg-amber-50/20'
                  : isUserCO
                  ? 'border-purple-300'
                  : isUserSupply
                  ? 'border-teal-300'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                {/* Photo Avatar */}
                <div 
                  onClick={() => onEditAccount && onEditAccount(acc)}
                  className="relative group w-14 h-16 rounded-lg overflow-hidden border-2 border-slate-300 bg-slate-100 shrink-0 shadow-sm cursor-pointer hover:border-blue-900 transition-colors"
                  title={language === 'bn' ? 'ছবি ও একাউন্ট পরিবর্তন করুন' : 'Edit photo and account'}
                >
                  {acc.photoUrl ? (
                    <img
                      src={acc.photoUrl}
                      alt={acc.nameBn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400">
                      <User className="w-6 h-6 stroke-1 text-slate-400" />
                      <span className="text-[9px] font-mono text-slate-500 font-bold">{acc.pNo.slice(-3)}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-4 h-4" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase font-mono ${
                        isUserAdmin
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : isUserCO
                          ? 'bg-purple-100 text-purple-900 border-purple-200'
                          : isUserSupply
                          ? 'bg-teal-100 text-teal-900 border-teal-200'
                          : isUserDO
                          ? 'bg-blue-100 text-blue-900 border-blue-200'
                          : isUserCell
                          ? 'bg-indigo-100 text-indigo-900 border-indigo-200'
                          : 'bg-emerald-100 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      {acc.roleTitleBn}
                    </span>
                    {currentUser.id === acc.id && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-amber-400">
                        {language === 'bn' ? 'বর্তমান ইউজার' : 'Current User'}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 mt-1 truncate">
                    {acc.rank} {language === 'bn' ? acc.nameBn : acc.nameEn}
                  </h3>
                  <div className="text-[11px] text-slate-500 font-mono truncate">
                    {language === 'bn' ? acc.nameEn : acc.nameBn}
                  </div>
                </div>
              </div>

              {/* Account Credentials Box */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-1 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-[11px]">{t.colPNo}:</span>
                  <span className="font-bold text-blue-950">{acc.pNo}</span>
                </div>
                {isAdmin && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500 text-[11px] flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-600" /> {t.colPin}:
                    </span>
                    <span className="font-bold text-amber-900 bg-amber-100/70 px-1.5 rounded">
                      {acc.pin}
                    </span>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">{language === 'bn' ? 'পদবি ও শাখা:' : 'Rank & Branch:'}</span>
                  <span className="font-medium text-slate-800">
                    {acc.rankBn} · {acc.branchBn}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">{language === 'bn' ? 'নিযুক্তি:' : 'Appointment:'}</span>
                  <span className="font-medium text-slate-800 truncate">{acc.appointmentBn}</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="text-slate-400 shrink-0">{language === 'bn' ? 'ঘাঁটি/জাহাজ:' : 'Base / Ship:'}</span>
                  <span className="font-medium text-slate-800 line-clamp-1">
                    {acc.baseUnitBn}
                  </span>
                </div>
                {(acc.payGrade || acc.basicPay) && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 shrink-0">{language === 'bn' ? 'গ্রেড ও বেতন:' : 'Grade & Pay:'}</span>
                    <span className="font-medium text-blue-900">
                      {acc.payGrade || `গ্রেড-${acc.payGradeNum}`}{acc.basicPay ? ` (৳ ${acc.basicPay})` : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSwitchUser(acc)}
                  className="px-2.5 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  title={language === 'bn' ? 'এই ব্যবহারকারীর অ্যাকাউন্টে তাৎক্ষণিক সুইচ করুন' : 'Switch to this account'}
                >
                  <KeyRound className="w-3 h-3 text-amber-600" />
                  {language === 'bn' ? 'সুইচ' : 'Switch'}
                </button>

                <div className="flex items-center gap-1.5">
                  {isAdmin && onEditAccount && (
                    <button
                      onClick={() => onEditAccount(acc)}
                      className="px-2 py-1.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title={language === 'bn' ? 'ইউজারের ছবি, পাসওয়ার্ড বা তথ্য সম্পাদনা করুন' : 'Edit user info & photo'}
                    >
                      <Edit3 className="w-3 h-3" />
                      {t.editUser}
                    </button>
                  )}

                  {isAdmin && onDeleteAccount && !isUserAdmin && (
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            language === 'bn'
                              ? `আপনি কি নিশ্চিত যে ইউজার "${acc.nameBn} (${acc.pNo})" মুছে ফেলতে চান?`
                              : `Are you sure you want to delete user "${acc.nameBn} (${acc.pNo})"?`
                          )
                        ) {
                          onDeleteAccount(acc.id);
                        }
                      }}
                      className="px-2 py-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title={language === 'bn' ? 'ইউজার অ্যাকাউন্ট মুছে ফেলুন' : 'Delete user'}
                    >
                      <Trash2 className="w-3 h-3" />
                      {t.deleteUser}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
