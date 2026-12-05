import React, { useState } from 'react';
import { BookOpen, Search, Copy, Check, X, Shield, ArrowRight } from 'lucide-react';

interface RulesGuideModalProps {
  onClose: () => void;
  onSelectClause?: (clauseText: string) => void;
}

interface RuleSection {
  number: number;
  title: string;
  category: string;
  clauses: { code: string; text: string }[];
}

const ALL_NAVY_RULES: RuleSection[] = [
  {
    number: 1,
    title: '1. ON TRANSFER (স্থায়ী বদলি আদেশ)',
    category: 'Transfer',
    clauses: [
      { code: 'a', text: 'Relinquished the duties of Commanding Officer/COMCHIT/COMBAN etc.' },
      { code: 'b', text: 'Proceeded to Join BNS ________ vide NHQ Letter/Signal _____________' },
      { code: 'c', text: 'Ceased to draw Command/Staff/Charge/Instructional Pay (as applicable).' },
      { code: 'd', text: 'Ceased to draw Entertainment Allowance/MLR (as applicable).' },
      { code: 'e', text: 'Continue to draw _________ pay.' },
      { code: 'f', text: '_____ Pay converted to _____ pay.' },
      { code: 'g', text: 'Cash TA paid and form “E” Issued.' },
      { code: 'h', text: 'Granted _____ days _____ leave as enroute.' },
      { code: 'j', text: 'Allowed ___ days joining time ________.' },
      { code: 'k', text: 'Family consisting to wife ___ Child/Children over 12/ ___ or below 12/ ___ and adult servant (if any) will follow/accompanied.' },
      { code: 'l', text: 'Family TA paid.' },
      { code: 'm', text: 'Cash TA for self and Family paid by _______' },
      { code: 'n', text: 'Govt married accommodation at ______ vacated/will be vacated later (as applicable).' },
      { code: 'p', text: 'Entitled to draw house rent allowance (as applicable).' },
      { code: 'dsc', text: 'FOR APPOINTED TO STAFF COURSE AT DSC&SC MIRPUR: Certified that the officer is likely to re-appoint to an appointment carrying identical or higher rate of Command/Staff/Charge/Instructional Pay on return from course.' }
    ]
  },
  {
    number: 2,
    title: '2. ON JOINING NEW BILLET (নতুন কর্মস্থলে দায়িত্ব গ্রহণ)',
    category: 'Joining',
    clauses: [
      { code: 'a', text: 'Joined Ex-BNS ______ vide GXO _______ Letter No _________' },
      { code: 'b', text: 'Assumed the duties of ___________' },
      { code: 'c', text: 'Entitled to draw ___________' },
      { code: 'd', text: 'Family consisting of wife _____ Child/Children over 12/ _____ or below 12/ ___ and adult servant (if any) will follow/accompanied.' },
      { code: 'e', text: 'Govt married accommodation at ________ allotted and occupied/not allotted.' },
      { code: 'f', text: 'Entitled to draw house rent allowance (as applicable).' }
    ]
  },
  {
    number: 3,
    title: '3. ON TEMPORARY DUTY (অস্থায়ী দায়িত্ব / TAD)',
    category: 'TAD',
    clauses: [
      { code: 'a', text: 'Proceeded on Ty duty to _____ by Air/Train/Road (as the case may be) vide NHQ Signal/Letter _____.' },
      { code: 'b', text: 'Advance Cash TA/DA and form “E” Issued.' },
      { code: 'c', text: 'Ceased to draw MLR/Messing Allowance (as applicable).' },
      { code: 'd', text: 'Govt/Pvt Transport availed/not availed.' }
    ]
  },
  {
    number: 4,
    title: '4. ON TEMPORARY DUTY TO BN SHIPS (নৌ জাহাজে অস্থায়ী দায়িত্ব)',
    category: 'TAD',
    clauses: [
      { code: 'a', text: 'Proceeded to join ty BNS ______ for _____ vide ______ Signal/Letter _________' },
      { code: 'b', text: 'Ceased to draw MLR/Messing Allowance (as applicable).' }
    ]
  },
  {
    number: 5,
    title: '5. ON RETURN FROM TEMPORARY DUTY (অস্থায়ী দায়িত্ব সমাপ্তে প্রত্যাবর্তন)',
    category: 'TAD',
    clauses: [
      { code: 'a', text: 'Re-joined Ex Ty-duty ________' },
      { code: 'b', text: 'Details of movements are as follows :' },
      { code: 'c', text: 'Entitled to draw MLR/Messing Allowance (as applicable).' },
      { code: 'd', text: 'Government Transport availed/not availed (as applicable).' }
    ]
  },
  {
    number: 6,
    title: '6. PROCEEDING ON LEAVE (ছুটি গমন আদেশ)',
    category: 'Leave',
    clauses: [
      { code: 'p_leave', text: 'Proceeded on _____ days BPL/PL of _____ and ____ days PL of _____ prefixing/suffixing _______ (if any) vide ______ Signal/Letter _____' },
      { code: 'station', text: 'Leave station ________' },
      { code: 'ltc', text: 'Free LTC ______ availed/not availed' },
      { code: 'mlr', text: 'Ceased to draw MLR/Messing allowance (if any).' },
      { code: 'cl', text: 'Proceeded on ______ days C/L prefixing/suffixing ______ (if any) vide Signal/Letter No __________' },
      { code: 'ex_bd', text: 'Availed ________ days P/L of _____ Ex-Bangladesh leave in _______. NHQ Signal/letter ________ refers.' },
      { code: 'rec_leave', text: 'Proceeded on ________ days recreation leave for the cycle _______ to _____ vide JSI 8/81 and 4/99.' },
      { code: 'sick', text: 'Proceeded on _____ days/Weeks leave on Medical Certificate vide Signal/Ltr _____. Ceased to draw MLR/Messing Allowance.' }
    ]
  },
  {
    number: 17,
    title: '17. ON MARRIAGE (বিবাহ ভাতার আবেদন ও নথিভুক্তিকরণ)',
    category: 'Marriage',
    clauses: [
      { code: 'a', text: 'Married to Miss _________ (not applicable for SD list officer).' },
      { code: 'b', text: 'D/O _________ a Bangladeshi National.' },
      { code: 'c', text: 'The Name after Marriage as Mrs _________.' },
      { code: 'd', text: 'Completed 26 years age on ________ and 06 years Commissioned service on ......' },
      { code: 'e', text: 'Entitled to draw married rates of pay and allowance.' }
    ]
  },
  {
    number: 20,
    title: '20. ON COMPLETION SPL COURSE (বিশেষ কোর্স সমাপ্তি - NDC / PSC / SPL)',
    category: 'Course',
    clauses: [
      { code: 'ndc', text: 'Successfully Completed the ______ National Defence Course from NDC Mirpur Dhaka. Authorised to use symbol "ndc" after name. NHQ letter _____ dated _____ refers.' },
      { code: 'psc', text: 'Successfully Completed the _____ Naval Staff Course from DSC&SC Mirpur Dhaka. Authorised to use symbol "psc" after name. NHQ letter _____ dated ____ refers.' },
      { code: 'spl', text: 'Successfully Completed Communication/Navigation/ASW/TAS/Long Gunnery/Supply & Secretariat Specialization Course and authorized to use symbol after name. Entitled to draw qualification pay.' }
    ]
  },
  {
    number: 21,
    title: '21. OCCUPATION/VACATION OF GOVERNMENT ACCOMMODATION (বাসস্থান)',
    category: 'Accommodation',
    clauses: [
      { code: 'a', text: 'Government Married accommodation at _____ allotted/vacated and occupied.' },
      { code: 'b', text: 'Ceased/Entitled to draw house rent allowance.' },
      { code: 'c', text: 'NBO letter ___ dated ____ refers.' }
    ]
  },
  {
    number: 24,
    title: '24. BIRTH OF CHILD (সন্তানের জন্ম নথিভুক্তিকরণ)',
    category: 'Family',
    clauses: [
      { code: 'a', text: '1st/2nd/3rd Child a son/daughter borne on _____ named as ______.' }
    ]
  },
  {
    number: 26,
    title: '26. LEAVE PENDING RETIREMENT (LPR) (অবসর প্রস্তুতিমূলক ছুটি)',
    category: 'Retirement',
    clauses: [
      { code: 'a', text: 'Proceeded on _____ days/months PL of _____ AM/PM ____ to AM/PM ______ and ____ days furlough (if any) AM/PM ____ to AM/PM ___ and _____ months accumulated leave on Completion of age/Service limit/voluntarily premature (as applicable) for retirement.' },
      { code: 'b', text: 'Struck off from duty wef AM/PM ____ .' },
      { code: 'c', text: 'On expiry of leave will be struck off strength & transferred to pension establishment wef AM/PM.' },
      { code: 'd', text: 'Certified that the officer would have continued to hold his present paid rank and appointment if he had not proceeded on leave pending retirement.' },
      { code: 'e', text: 'Will be placed on Retired list under normal rules.' },
      { code: 'f', text: 'Continue to draw Command/Charge/Staff/Instruction pay.' },
      { code: 'g', text: 'Entitled to draw TA for Self and family consisting of wife ___ Child/Children over 12/ ____ below 12/ ____ from _____ to ______.' },
      { code: 'h', text: 'Govt married accommodation at _____ vacated/will be vacated later.' }
    ]
  },
  {
    number: 27,
    title: '27. RETIRED / RELEASED (চূড়ান্ত অবসর ও অবমুক্তি)',
    category: 'Retirement',
    clauses: [
      { code: 'a', text: 'Retired/Released voluntarily/compulsory vide NR _____ prematurely due to no fault of officer vide NHQ letter ___ dated ____ and Ministry of Defence letter ____ dated____.' },
      { code: 'b', text: 'Struck off duty and struck off from strength & transferred to pension establishment wef AM/PM _____.' },
      { code: 'c', text: 'Will be placed on retired list under normal rules.' },
      { code: 'd', text: 'Continue to draw Command/Charge/Staff/Instruction pay.' }
    ]
  },
  {
    number: 29,
    title: '29. AWARDED OF PADAK (পদক প্রাপ্তি)',
    category: 'Awards',
    clauses: [
      { code: 'a', text: 'Awarded Parliamentary Election ____ Padak vide NHQ letter /Signal ______.' },
      { code: 'b', text: 'Awarded Jesthata Padak 1/2/3 vide NHQ letter ___.' }
    ]
  },
  {
    number: 33,
    title: '33. SHIPS SAIL FOR FOREIGN PORT (জাহাজের বিদেশ সফর)',
    category: 'Operations',
    clauses: [
      { code: 'a', text: 'Ships left Chittagong for Cruise abroad ___ vide NHQ letter ____.' },
      { code: 'b', text: 'Ship arrived at _______.' },
      { code: 'c', text: 'Entitled to draw pocket money.' },
      { code: 'd', text: 'Ship Sailed for Chittagong.' },
      { code: 'e', text: 'Ceased to draw pocket money.' },
      { code: 'f', text: 'Ship arrived Chittagong on completion of Cruise abroad.' },
      { code: 'g', text: 'Entitled to draw DA.' },
      { code: 'h', text: 'Ship arrived Bangladesh territory.' }
    ]
  }
];

export const RulesGuideModal: React.FC<RulesGuideModalProps> = ({ onClose, onSelectClause }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const categories = ['All', 'Transfer', 'Leave', 'Marriage', 'Retirement', 'TAD', 'Course', 'Accommodation'];

  const filteredRules = ALL_NAVY_RULES.filter((section) => {
    const matchesCategory = selectedCategory === 'All' || section.category === selectedCategory;
    const matchesSearch =
      section.title.toLowerCase().includes(search.toLowerCase()) ||
      section.clauses.some((c) => c.text.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
    if (onSelectClause) {
      onSelectClause(text);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">
                ISSUE OF GENFORM - বাংলাদেশ নৌবাহিনী সাধারণ তথ্য নির্দেশিকা
              </h3>
              <p className="text-xs text-slate-300">
                অফিসিয়াল নীতিমালার সকল ৩৩টি অনুচ্ছেদ ও অনুমোদিত ফরম্যাটিং ক্লজ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ক্লজ বা কীওয়ার্ড অনুসন্ধান করুন (যেমন: Transfer, Leave, Marriage, LPR, Padak)..."
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-md whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-blue-900 text-white font-semibold'
                    : 'bg-white border text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Rules Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {filteredRules.map((section) => (
            <div
              key={section.number}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm"
            >
              <div className="px-4 py-2.5 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-xs text-blue-950 font-sans">
                  {section.title}
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 bg-white border rounded text-slate-600">
                  {section.category}
                </span>
              </div>

              <div className="divide-y divide-slate-100 p-2">
                {section.clauses.map((clause, idx) => {
                  const clauseId = `${section.number}_${clause.code}_${idx}`;
                  const isCopied = copiedIndex === clauseId;

                  return (
                    <div
                      key={idx}
                      className="p-2.5 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors rounded"
                    >
                      <div className="flex items-start gap-2.5 text-xs text-slate-800">
                        <span className="font-bold text-blue-900 font-mono w-5 shrink-0">
                          {clause.code}.
                        </span>
                        <span className="leading-relaxed font-sans">{clause.text}</span>
                      </div>

                      <button
                        onClick={() => handleCopy(clause.text, clauseId)}
                        className={`p-1.5 rounded text-xs flex items-center gap-1 shrink-0 transition-colors ${
                          isCopied
                            ? 'bg-emerald-100 text-emerald-800 font-bold'
                            : 'bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-900'
                        }`}
                        title="ক্লজ কপি করুন"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span className="text-[11px]">কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span className="text-[11px]">ক্লজ কপি</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredRules.length === 0 && (
            <div className="text-center py-12 text-slate-500 text-xs">
              কোনো মিল পাওয়া যায়নি। অন্য কোনো কীওয়ার্ড দিয়ে অনুসন্ধান করুন।
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>বাংলাদেশ নৌবাহিনী সাধারণ তথ্য সংকলন (BN Form 238 Regulations)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 text-white rounded-md text-xs hover:bg-slate-700"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
