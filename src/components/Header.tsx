import React, { useState } from 'react';
import { UserRoleProfile } from '../types/navy';
import { Users, Plus, LogOut, KeyRound, Shield, User, Globe, Camera, PenTool, Receipt, Calculator, Stamp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';

export type MainTabType = 'dashboard' | 'applications' | 'new_app' | 'ta_da' | 'ta_da_manual' | 'archive' | 'directory' | 'logs';

interface HeaderProps {
  currentTab: MainTabType;
  onTabChange: (tab: MainTabType) => void;
  currentUser: UserRoleProfile;
  accounts: UserRoleProfile[];
  onUserChange: (user: UserRoleProfile) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenRegister: () => void;
  onOpenRules: () => void;
  onOpenBasesManager?: () => void;
  onOpenPhotoModal?: () => void;
  onOpenDirectGenform?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onTabChange,
  currentUser,
  accounts,
  onUserChange,
  onOpenLogin,
  onLogout,
  onOpenRegister,
  onOpenRules,
  onOpenBasesManager,
  onOpenPhotoModal,
  onOpenDirectGenform,
}) => {
  const { language, toggleLanguage, t } = useLanguage();
  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const isApplicant =
    currentUser.role === 'applicant_officer' ||
    currentUser.role === 'applicant_sailor';

  return (
    <header className="no-print sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* Role & Base Status Sub-bar */}
      <div className="bg-slate-900 text-slate-300 px-4 sm:px-8 py-1.5 text-xs flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase font-mono tracking-wider text-amber-400 font-bold">
            {language === 'bn'
              ? 'বাংলাদেশ নৌবাহিনী অটোমেশন সিস্টেম'
              : 'BANGLADESH NAVY AUTOMATION SYSTEM'}
          </span>
        </div>

        {/* Quick User Switcher, Language Toggle & Logout */}
        <div className="flex items-center gap-3">
          {/* User badge with photo avatar */}
          <div 
            onClick={onOpenPhotoModal}
            className="flex items-center gap-2 text-[11px] cursor-pointer hover:opacity-90 transition-opacity"
            title={language === 'bn' ? 'প্রোফাইল ছবি পরিবর্তন করতে ক্লিক করুন' : 'Click to manage profile photo'}
          >
            <div className="relative w-6 h-6 rounded-full overflow-hidden border border-amber-400/80 bg-slate-800 shrink-0">
              {currentUser.photoUrl ? (
                <img
                  src={currentUser.photoUrl}
                  alt={currentUser.nameBn}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-amber-300 font-bold text-[10px]">
                  {currentUser.rank.slice(0, 2)}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1">
              <span className="text-slate-400 hidden md:inline">
                {language === 'bn' ? 'লগইন:' : 'User:'}
              </span>
              <span className="font-bold text-amber-300">
                {currentUser.rank} {language === 'bn' ? currentUser.nameBn.split(',')[0] : currentUser.nameEn.split(',')[0]}
              </span>
              <span className="text-slate-400 font-mono text-[10px]">
                ({currentUser.type === 'officer' ? 'P.' : 'O.'}{currentUser.pNo})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-2">
            {/* Signature & Profile Button */}
            {onOpenPhotoModal && (
              <button
                onClick={onOpenPhotoModal}
                className="px-2 py-0.5 rounded bg-blue-900/80 hover:bg-blue-800 text-blue-200 border border-blue-500/50 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                title={language === 'bn' ? 'ব্যবহারকারীর স্বাক্ষর ও প্রোফাইল ছবি আপলোড/পরিবর্তন' : 'Manage Signature & Profile'}
              >
                <PenTool className="w-3 h-3 text-amber-300" />
                <span>{language === 'bn' ? 'স্বাক্ষর ও প্রোফাইল' : 'Signature'}</span>
              </button>
            )}

            {/* PWA Install App Button (automatically hides when installed/standalone) */}
            <PWAInstallButton variant="header" />

            {/* Language Switcher Button */}
            <button
              onClick={toggleLanguage}
              className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={language === 'bn' ? 'Switch to English' : 'বাংলা ভাষায় পরিবর্তন করুন'}
            >
              <Globe className="w-3 h-3 text-amber-400" />
              <span>{language === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>

            {isAdmin && onOpenBasesManager && (
              <button
                onClick={onOpenBasesManager}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] hidden md:flex items-center gap-1 transition-colors cursor-pointer"
                title={language === 'bn' ? 'নৌবাহিনীর সকল জাহাজ ও ঘাঁটির তালিকা এবং নতুন সংযোজন' : 'Navy Ships and Bases Management'}
              >
                {t.shipsAndBases}
              </button>
            )}

            <button
              onClick={onOpenLogin}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
              title={language === 'bn' ? 'অন্য ব্যবহারকারীর একাউন্টে সুইচ করুন' : 'Switch user'}
            >
              <KeyRound className="w-3 h-3 text-amber-400" />
              <span>{language === 'bn' ? 'সুইচ' : 'Switch'}</span>
            </button>

            <button
              onClick={onLogout}
              className="px-2.5 py-0.5 rounded bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-800 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={language === 'bn' ? 'বর্তমান সেশন হতে লগআউট করুন' : 'Log out of portal'}
            >
              <LogOut className="w-3 h-3 text-rose-400" />
              <span>{t.logout}</span>
            </button>

            {(currentUser.role === 'admin' || currentUser.pNo === 'admin') && (
              <button
                onClick={onOpenRegister}
                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] hidden sm:inline transition-colors cursor-pointer"
                title={language === 'bn' ? 'অ্যাডমিন থেকে নতুন ইউজার তৈরি করুন' : 'Admin: Create new user'}
              >
                {t.addNewAccount}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Top Bar Contract: Zone 1 (Wordmark) - Zone 2 (Nav Links) - Zone 3 (1 Primary Action) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-6 h-16">
        {/* Zone 1: Single text wordmark with Navy crest */}
        <div
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 group"
        >
          <img
            src="/src/assets/images/bn_navy_crest_1791619872028.jpg"
            alt="Bangladesh Navy"
            className="w-9 h-9 object-contain rounded-full border border-amber-400/50 bg-slate-950 p-0.5"
            referrerPolicy="no-referrer"
          />
          <div>
            <span className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-blue-900 transition-colors">
              {t.appTitle}
            </span>
            <span className="block text-[10px] font-mono tracking-wider uppercase text-slate-500">
              {t.appSubtitle}
            </span>
          </div>
        </div>

        {/* Zone 2: Clean single-line text links */}
        <nav className="hidden lg:flex items-center gap-4 text-[13px] font-medium text-slate-600">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer ${
              currentTab === 'dashboard'
                ? 'text-blue-900 font-bold border-b-2 border-blue-900'
                : ''
            }`}
          >
            {t.tabDashboard}
          </button>
          <button
            onClick={() => onTabChange('applications')}
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer ${
              currentTab === 'applications'
                ? 'text-blue-900 font-bold border-b-2 border-blue-900'
                : ''
            }`}
          >
            {t.tabApplications}
          </button>
          {isApplicant && (
            <>
              <button
                onClick={() => onTabChange('ta_da')}
                className={`whitespace-nowrap shrink-0 transition-colors px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                  currentTab === 'ta_da'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'bg-amber-50 text-amber-950 hover:bg-amber-100 border border-amber-200 font-semibold'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 text-amber-700" />
                {language === 'bn' ? 'TA/DA (স্বয়ংক্রিয়)' : 'TA/DA (Auto)'}
              </button>
              <button
                onClick={() => onTabChange('ta_da_manual')}
                className={`whitespace-nowrap shrink-0 transition-colors px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                  currentTab === 'ta_da_manual'
                    ? 'bg-blue-900 text-amber-300 font-bold shadow-xs'
                    : 'bg-blue-50 text-blue-950 hover:bg-blue-100 border border-blue-200 font-semibold'
                }`}
              >
                <Calculator className="w-3.5 h-3.5 text-blue-700" />
                {language === 'bn' ? 'ম্যানুয়াল TA/DA' : 'Manual TA/DA'}
              </button>
            </>
          )}
          <button
            onClick={() => onTabChange('archive')}
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer ${
              currentTab === 'archive'
                ? 'text-blue-900 font-bold border-b-2 border-blue-900'
                : ''
            }`}
          >
            {t.tabArchive}
          </button>
          {isAdmin && (
            <button
              onClick={() => onTabChange('directory')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer ${
                currentTab === 'directory'
                  ? 'text-blue-900 font-bold border-b-2 border-blue-900'
                  : ''
              }`}
            >
              {t.tabDirectory}
            </button>
          )}
          {isAdmin && onOpenBasesManager && (
            <button
              onClick={onOpenBasesManager}
              className="whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer"
            >
              {t.shipsAndBases}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => onTabChange('logs')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer flex items-center gap-1 ${
                currentTab === 'logs'
                  ? 'text-amber-600 font-bold border-b-2 border-amber-600'
                  : 'text-amber-700 font-semibold'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-amber-600" />
              {language === 'bn' ? 'ব্রাউজিং লগ (Admin)' : 'Audit Logs'}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={onOpenRules}
              className="whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors py-1 cursor-pointer"
            >
              {t.rulesGuide}
            </button>
          )}
        </nav>

        {/* Zone 3: Primary Actions (New Application & TA/DA ONLY for Applicants) */}
        <div className="flex items-center gap-2 shrink-0">
          {isApplicant && (
            <>
              <button
                onClick={() => onTabChange('ta_da')}
                className={`hidden sm:flex lg:hidden px-3 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-sm items-center gap-1.5 cursor-pointer ${
                  currentTab === 'ta_da'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-400 hover:bg-amber-500 text-slate-950'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                {language === 'bn' ? 'TA/DA বিল' : 'TA/DA'}
              </button>
              <button
                onClick={() => onTabChange('ta_da_manual')}
                className={`hidden sm:flex lg:hidden px-3 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-sm items-center gap-1.5 cursor-pointer ${
                  currentTab === 'ta_da_manual'
                    ? 'bg-blue-950 text-amber-300'
                    : 'bg-blue-900 hover:bg-blue-950 text-white'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                {language === 'bn' ? 'ম্যানুয়াল TA/DA' : 'Manual TA/DA'}
              </button>
            </>
          )}
          {isApplicant && (
            <button
              onClick={() => onTabChange('new_app')}
              className="px-3.5 py-2 text-xs font-bold text-white bg-blue-900 rounded-lg hover:bg-blue-950 transition-colors whitespace-nowrap shrink-0 shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              {t.tabNewApp}
            </button>
          )}
          {onOpenDirectGenform && (
            <button
              onClick={onOpenDirectGenform}
              className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-500 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 shadow-sm flex items-center gap-1.5 cursor-pointer"
              title="আবেদন ছাড়াই সরাসরি একক, একাধিক বা যৌথ জেনফর্ম জারি করুন"
            >
              <Stamp className="w-3.5 h-3.5 text-slate-950" />
              {language === 'bn' ? 'তাৎক্ষণিক জেনফর্ম জারি' : 'Direct Genform'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav links */}
      <div className="lg:hidden border-t border-slate-200 px-3 py-2 flex items-center justify-around text-xs font-medium text-slate-700 bg-slate-50 overflow-x-auto gap-2">
        <button
          onClick={() => onTabChange('dashboard')}
          className={`py-1 whitespace-nowrap ${currentTab === 'dashboard' ? 'text-blue-900 font-bold' : ''}`}
        >
          {t.tabDashboard}
        </button>
        <button
          onClick={() => onTabChange('applications')}
          className={`py-1 whitespace-nowrap ${currentTab === 'applications' ? 'text-blue-900 font-bold' : ''}`}
        >
          {t.tabApplications}
        </button>
        {isApplicant && (
          <>
            <button
              onClick={() => onTabChange('ta_da')}
              className={`px-2 py-1 rounded whitespace-nowrap font-bold ${
                currentTab === 'ta_da' ? 'bg-amber-500 text-slate-950' : 'text-amber-800 bg-amber-50'
              }`}
            >
              {language === 'bn' ? 'TA/DA (অটো)' : 'TA/DA'}
            </button>
            <button
              onClick={() => onTabChange('ta_da_manual')}
              className={`px-2 py-1 rounded whitespace-nowrap font-bold ${
                currentTab === 'ta_da_manual' ? 'bg-blue-900 text-amber-300' : 'text-blue-900 bg-blue-50'
              }`}
            >
              {language === 'bn' ? 'ম্যানুয়াল TA/DA' : 'Manual TA/DA'}
            </button>
          </>
        )}
        <button
          onClick={() => onTabChange('archive')}
          className={`py-1 whitespace-nowrap ${currentTab === 'archive' ? 'text-blue-900 font-bold' : ''}`}
        >
          {t.tabArchive}
        </button>
        {onOpenDirectGenform && (
          <button
            onClick={onOpenDirectGenform}
            className="px-2.5 py-1 rounded whitespace-nowrap font-bold bg-amber-500 text-slate-950 flex items-center gap-1 cursor-pointer"
          >
            <Stamp className="w-3 h-3" />
            {language === 'bn' ? 'জেনফর্ম জারি' : 'Direct Genform'}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => onTabChange('directory')}
            className={`py-1 whitespace-nowrap ${currentTab === 'directory' ? 'text-blue-900 font-bold' : ''}`}
          >
            {t.tabDirectory}
          </button>
        )}
        {isAdmin && onOpenBasesManager && (
          <button onClick={onOpenBasesManager} className="py-1 whitespace-nowrap">
            {t.shipsAndBases}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => onTabChange('logs')}
            className={`py-1 whitespace-nowrap font-bold text-amber-700 ${currentTab === 'logs' ? 'text-amber-600 underline' : ''}`}
          >
            {language === 'bn' ? 'ব্রাউজিং লগ' : 'Logs'}
          </button>
        )}
        {isAdmin && (
          <button onClick={onOpenRules} className="py-1 whitespace-nowrap">
            {t.rulesGuide}
          </button>
        )}
      </div>
    </header>
  );
};
