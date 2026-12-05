import React, { useState, useMemo } from 'react';
import { UserRoleProfile } from '../types/navy';
import { BiodataSheetModal } from './BiodataSheetModal';
import {
  evaluateMlrEligibility,
  getDutyPostingLabelBn,
  getResidenceLabelBn,
} from '../utils/mlrHelper';
import { Search, FileText, Printer, X, Users, User } from 'lucide-react';

interface ApplicantsBiodataModalProps {
  personnelList: UserRoleProfile[];
  onClose: () => void;
}

export const ApplicantsBiodataModal: React.FC<ApplicantsBiodataModalProps> = ({
  personnelList,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'officer' | 'sailor'>('all');
  const [selectedPerson, setSelectedPerson] = useState<UserRoleProfile | null>(null);

  // Only applicant officers & sailors
  const applicantsOnly = useMemo(
    () =>
      personnelList.filter(
        (p) => p.role === 'applicant_officer' || p.role === 'applicant_sailor'
      ),
    [personnelList]
  );

  const filtered = useMemo(() => {
    return applicantsOnly.filter((p) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        p.pNo.toLowerCase().includes(q) ||
        p.nameBn?.toLowerCase().includes(q) ||
        p.nameEn?.toLowerCase().includes(q) ||
        p.rankBn?.toLowerCase().includes(q) ||
        p.baseUnitBn?.toLowerCase().includes(q)
      );
    });
  }, [applicantsOnly, typeFilter, searchTerm]);

  return (
    <>
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base">
                  সকল আবেদনকারীর সার্ভিস বায়োডাটা (PDF এক্সপোর্ট)
                </h3>
                <p className="text-xs text-slate-300">
                  আবেদনকারী কর্মকর্তা ও নাবিকদের বায়োডাটা অনুসন্ধান ও পিডিএফ আকারে সংরক্ষণ/প্রিন্ট করুন
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="পি/ও নম্বর, নাম, পদবি বা ইউনিট দিয়ে খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  typeFilter === 'all'
                    ? 'bg-blue-900 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                সকল ({applicantsOnly.length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('officer')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  typeFilter === 'officer'
                    ? 'bg-blue-900 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                কর্মকর্তা ({applicantsOnly.filter((p) => p.type === 'officer').length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('sailor')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  typeFilter === 'sailor'
                    ? 'bg-blue-900 text-white'
                    : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                নাবিক ({applicantsOnly.filter((p) => p.type === 'sailor').length})
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                কোনো আবেদনকারী সদস্য পাওয়া যায়নি।
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">পি.নং / ও.নং</th>
                      <th className="p-3">নাম ও পদবি</th>
                      <th className="p-3">ইউনিট ও কর্মস্থল</th>
                      <th className="p-3">বসবাস ও MLR প্রাপ্যতা</th>
                      <th className="p-3 text-right">বায়োডাটা PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filtered.map((person) => {
                      const mlr = evaluateMlrEligibility(person);
                      return (
                        <tr key={person.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-blue-950 whitespace-nowrap">
                            {person.type === 'officer' ? `P.${person.pNo}` : `O.${person.pNo}`}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 bg-slate-100 shrink-0 flex items-center justify-center">
                                {person.photoUrl ? (
                                  <img
                                    src={person.photoUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <User className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{person.nameBn}</div>
                                <div className="text-[11px] text-slate-600">
                                  {person.rankBn} · {person.branchBn}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-slate-700">
                            <div className="font-medium">{person.baseUnitBn?.split('(')[0]}</div>
                            <div className="text-[10.5px] text-slate-500">
                              {getDutyPostingLabelBn(person.dutyPostingType, person.baseUnitBn)}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-slate-800">
                              {getResidenceLabelBn(person.residenceType)}
                            </div>
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                                mlr.eligible
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              {mlr.eligible ? '✓ MLR প্রাপ্য' : '✗ MLR প্রযোজ্য নয়'}
                            </span>
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedPerson(person)}
                              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5 text-amber-300" />
                              <span>বায়োডাটা PDF</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedPerson && (
        <BiodataSheetModal
          person={selectedPerson}
          onClose={() => setSelectedPerson(null)}
        />
      )}
    </>
  );
};
