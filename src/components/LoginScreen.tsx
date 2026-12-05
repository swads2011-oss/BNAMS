import React, { useState } from 'react';
import { UserRoleProfile } from '../types/navy';
import {
  Shield,
  KeyRound,
  AlertCircle,
  Lock,
  Globe,
  Eye,
  EyeOff,
  User,
  QrCode,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';
import navyBackgroundFleet from '../assets/images/navy_background_1791978565608.jpg';

interface LoginScreenProps {
  accounts: UserRoleProfile[];
  onLogin: (account: UserRoleProfile) => void;
  onOpenRegister?: () => void;
  onOpenVerifyGenform?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  accounts,
  onLogin,
  onOpenVerifyGenform,
}) => {
  const { language, toggleLanguage, t } = useLanguage();
  // Strictly NO default pre-filled credentials
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = usernameInput.trim();
    const cleanPassword = passwordInput.trim();

    if (!cleanUsername) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে আপনার ইউজার নেম (যেমন: admin বা পি.নং) প্রদান করুন।'
          : 'Please enter your username (e.g. admin or P.No).'
      );
      return;
    }

    if (!cleanPassword) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে আপনার পাসওয়ার্ড প্রদান করুন।'
          : 'Please enter your password.'
      );
      return;
    }

    // Match either by pNo or id (case-insensitive)
    const matched = accounts.find(
      (acc) =>
        acc.pNo.toLowerCase() === cleanUsername.toLowerCase() ||
        acc.id.toLowerCase() === cleanUsername.toLowerCase()
    );

    if (!matched) {
      setErrorMsg(
        language === 'bn'
          ? `'${cleanUsername}' নামের কোনো ব্যবহারকারী পাওয়া যায়নি। অনুগ্রহ করে সঠিক ইউজার নেম প্রদান করুন।`
          : `User '${cleanUsername}' not found. Please enter a valid username.`
      );
      return;
    }

    // Strict password match
    if (matched.pin && cleanPassword !== matched.pin) {
      setErrorMsg(
        language === 'bn'
          ? 'ভুল পাসওয়ার্ড! অনুগ্রহ করে সঠিক পাসওয়ার্ড প্রদান করুন।'
          : 'Incorrect password! Please enter the correct password.'
      );
      return;
    }

    // Successful authentication
    setErrorMsg('');
    onLogin(matched);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between text-slate-100 relative overflow-hidden font-sans">
      {/* Background with Bangladesh Navy Fleet (Warships, Submarine, Aircraft & Naval Training) */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-45 pointer-events-none"
        style={{
          backgroundImage: `url('${navyBackgroundFleet}')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/80 to-slate-950/90 pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/bn_navy_crest_1791619872028.jpg"
            alt="Bangladesh Navy Crest"
            className="w-10 h-10 object-contain rounded-full border border-amber-400/50 p-0.5 bg-slate-900 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
              {language === 'bn'
                ? 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম'
                : 'Bangladesh Navy Automation System'}
            </h1>
            <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-amber-400">
              {language === 'bn'
                ? 'Bangladesh Navy Automation System'
                : 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Language Switcher */}
          <button
            onClick={toggleLanguage}
            className="px-2.5 py-1 rounded bg-slate-900 border border-amber-500/40 text-amber-300 hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title={language === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>{language === 'bn' ? 'English' : 'বাংলা'}</span>
          </button>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
        <div className="w-full max-w-md bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-md space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-950 border border-blue-700 text-amber-400 mb-1">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Bangladesh Navy
            </h2>
            <p className="text-xs text-slate-300">
              {language === 'bn'
                ? 'সিস্টেমে প্রবেশের জন্য আপনার ইউজার নেম ও পাসওয়ার্ড প্রদান করুন'
                : 'Enter your authorized username and password to log in'}
            </p>
          </div>

          {/* Form - Absolutely NO default prefilled values */}
          <form onSubmit={handleLoginSubmit} className="space-y-4" autoComplete="off">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                {t.usernameLabel} <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder={language === 'bn' ? 'ইউজার নেম বা পি.নং লিখুন...' : 'Enter username or P.No...'}
                  className="w-full pl-3.5 pr-9 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono font-bold text-xs focus:ring-2 focus:ring-amber-400 focus:outline-none placeholder:text-slate-500 placeholder:font-normal"
                  required
                  autoFocus
                />
                <User className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                {t.passwordLabel} <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder={language === 'bn' ? 'পাসওয়ার্ড লিখুন...' : 'Enter password...'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs tracking-wider focus:ring-2 focus:ring-amber-400 focus:outline-none placeholder:text-slate-500 placeholder:tracking-normal"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-950/80 border border-rose-700/80 rounded-lg flex items-start gap-2.5 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              {t.signInButton}
            </button>
          </form>

          {onOpenVerifyGenform && (
            <button
              type="button"
              onClick={onOpenVerifyGenform}
              className="w-full py-2.5 px-3 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-amber-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              {language === 'bn'
                ? 'ডকুমেন্টের সত্যতা যাচাই করুন (Verify Document Authenticity)'
                : 'Verify Document Authenticity'}
            </button>
          )}

          <PWAInstallButton variant="login" />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-400">
        <p>© 2026 Bangladesh Navy. All rights reserved. Develop by Habib, LWTR</p>
      </footer>
    </div>
  );
};
