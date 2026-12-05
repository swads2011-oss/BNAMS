import React, { useState } from 'react';
import { UserRoleProfile } from '../types/navy';
import { Shield, KeyRound, AlertCircle, X, ChevronRight, UserPlus, User, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface LoginModalProps {
  accounts: UserRoleProfile[];
  onLogin: (account: UserRoleProfile) => void;
  onOpenRegister: () => void;
  onClose?: () => void;
  isMandatory?: boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  accounts,
  onLogin,
  onOpenRegister,
  onClose,
  isMandatory = false,
}) => {
  const { language, t } = useLanguage();
  // Strictly NO default prefilled credentials
  const [pNoInput, setPNoInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPNo = pNoInput.trim();
    const cleanPin = pinInput.trim();

    if (!cleanPNo) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে ব্যবহারকারীর নাম (P.No / O.No / ইউজারনেম) প্রদান করুন।'
          : 'Please enter username, P.No, or O.No.'
      );
      return;
    }

    if (!cleanPin) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে পাসওয়ার্ড প্রদান করুন।'
          : 'Please enter your password.'
      );
      return;
    }

    const matched = accounts.find(
      (acc) =>
        acc.pNo.toLowerCase() === cleanPNo.toLowerCase() ||
        acc.id.toLowerCase() === cleanPNo.toLowerCase()
    );

    if (!matched) {
      setErrorMsg(
        language === 'bn'
          ? `'${cleanPNo}' নম্বরের কোনো অ্যাকাউন্ট পাওয়া যায়নি। সঠিক ইউজার নেম লিখুন।'`
          : `Account '${cleanPNo}' not found. Please enter a valid username.`
      );
      return;
    }

    if (matched.pin && cleanPin !== matched.pin) {
      setErrorMsg(
        language === 'bn'
          ? 'ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।'
          : 'Incorrect password! Please enter the correct password.'
      );
      return;
    }

    setErrorMsg('');
    onLogin(matched);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 relative border-b border-slate-800">
          {!isMandatory && onClose && (
            <button
              onClick={onClose}
              className="absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-800 flex items-center justify-center text-amber-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">
                {language === 'bn' ? 'ব্যবহারকারী একাউন্টে প্রবেশ ও সুইচ' : 'User Account Login & Switch'}
              </h3>
              <p className="text-xs text-slate-300">
                {language === 'bn' ? 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম' : 'Bangladesh Navy Automation System'}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Manual input */}
          <form onSubmit={handleManualLogin} className="space-y-4" autoComplete="off">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.usernameLabel} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={pNoInput}
                  onChange={(e) => {
                    setPNoInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder={language === 'bn' ? 'admin বা পি.নং...' : 'admin or P.No...'}
                  className="w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold bg-white focus:ring-2 focus:ring-blue-800 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.passwordLabel} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder={language === 'bn' ? 'পাসওয়ার্ড লিখুন...' : 'Enter password...'}
                    className="w-full pl-3 pr-8 py-2 border rounded-lg text-xs font-mono text-slate-800 bg-white focus:ring-2 focus:ring-blue-800 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-amber-300" />
              {t.signInButton}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
