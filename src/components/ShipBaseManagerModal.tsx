import React, { useState } from 'react';
import {
  Ship,
  Search,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  RotateCcw,
  Building,
  Anchor,
  Shield,
} from 'lucide-react';
import {
  getSavedNavyUnits,
  saveNewNavyUnit,
  deleteSavedNavyUnit,
  resetNavyUnitsToDefault,
} from '../utils/navyUnits';
import { DEFAULT_NAVY_UNITS } from '../data/initialData';
import { useLanguage } from '../context/LanguageContext';

interface ShipBaseManagerModalProps {
  onClose: () => void;
  onUnitsUpdated?: (updatedUnits: string[]) => void;
}

export const ShipBaseManagerModal: React.FC<ShipBaseManagerModalProps> = ({
  onClose,
  onUnitsUpdated,
}) => {
  const { language, t } = useLanguage();
  const [units, setUnits] = useState<string[]>(() => getSavedNavyUnits());
  const [searchTerm, setSearchTerm] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const defaultSet = new Set(DEFAULT_NAVY_UNITS);

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newUnitName.trim();
    if (!trimmed) {
      setErrorMsg(language === 'bn' ? 'অনুগ্রহ করে জাহাজ বা ঘাঁটির নাম লিখুন।' : 'Please enter ship or base name.');
      return;
    }

    const updated = saveNewNavyUnit(trimmed);
    setUnits(updated);
    setNewUnitName('');
    setErrorMsg('');
    setSuccessMsg(language === 'bn' ? `"${trimmed}" সফলভাবে মেমোরিতে যুক্ত ও সংরক্ষিত হয়েছে!` : `"${trimmed}" added and saved successfully!`);
    if (onUnitsUpdated) onUnitsUpdated(updated);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleDeleteCustomUnit = (unitName: string) => {
    const updated = deleteSavedNavyUnit(unitName);
    setUnits(updated);
    if (onUnitsUpdated) onUnitsUpdated(updated);
  };

  const handleReset = () => {
    if (window.confirm(language === 'bn' ? 'আপনি কি সকল অতিরিক্ত জাহাজ/ঘাঁটি মুছে ডিফল্ট তালিকায় ফিরে যেতে চান?' : 'Reset to default ships & bases?')) {
      const def = resetNavyUnitsToDefault();
      setUnits(def);
      if (onUnitsUpdated) onUnitsUpdated(def);
    }
  };

  const filtered = units.filter((u) =>
    u.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden font-sans">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <Ship className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {t.shipsBasesTitle}
              </h3>
              <p className="text-xs text-slate-300">
                {t.shipsBasesSubtitle}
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

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 bg-slate-50">
          {/* Add New Unit Box */}
          <form
            onSubmit={handleAddUnit}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
          >
            <label className="block text-xs font-bold text-slate-800">
              {t.addNewShipBaseLabel} *
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newUnitName}
                onChange={(e) => {
                  setNewUnitName(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={t.shipBaseInputPlaceholder}
                className="flex-1 px-3 py-2 border rounded-lg text-xs bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs rounded-lg transition-colors shadow flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-300" />
                {t.addUnitBtn}
              </button>
            </div>

            {successMsg && (
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-2 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-tight">
              {t.unitSavedNotice}
            </p>
          </form>

          {/* Search & Unit Count */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={language === 'bn' ? 'জাহাজ বা ঘাঁটির নাম খুঁজুন...' : 'Search ship or base...'}
                className="w-full pl-9 pr-3 py-2 border rounded-lg text-xs bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-semibold text-slate-600 bg-slate-200/80 px-2.5 py-1 rounded">
                {language === 'bn' ? `মোট: ${units.length}টি` : `Total: ${units.length}`}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                title={t.resetDefaultUnits}
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">{language === 'bn' ? 'রিসেট' : 'Reset'}</span>
              </button>
            </div>
          </div>

          {/* List of Units */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {filtered.map((unit, idx) => {
              const isCustom = !defaultSet.has(unit);
              const isShip = unit.includes('বাঃ নৌঃ জাঃ') || unit.includes('বানৌজা') || unit.includes('BNS') || unit.includes('TUG');

              return (
                <div
                  key={idx}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded bg-slate-100 flex items-center justify-center text-blue-900 shrink-0">
                      {isShip ? (
                        <Anchor className="w-3.5 h-3.5 text-blue-900" />
                      ) : (
                        <Building className="w-3.5 h-3.5 text-slate-600" />
                      )}
                    </div>
                    <div className="truncate">
                      <span className="text-xs font-semibold text-slate-900 truncate block">
                        {unit}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isShip ? (language === 'bn' ? 'যুদ্ধজাহাজ / টহল ক্রাফট' : 'Ship / Vessel') : (language === 'bn' ? 'ঘাঁটি / সদর দপ্তর / প্রতিষ্ঠান' : 'Base / Establishment')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isCustom ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 font-mono">
                        {language === 'bn' ? 'কাস্টম যোগ' : 'Custom'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {language === 'bn' ? 'স্ট্যান্ডার্ড' : 'Standard'}
                      </span>
                    )}

                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomUnit(unit)}
                        className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        title={t.unitDeleteBtn}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-400">
                {language === 'bn' ? 'কোনো জাহাজ বা ঘাঁটি পাওয়া যায়নি' : 'No ships or bases found'}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-100 px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>{language === 'bn' ? 'নৌবাহিনী সাধারণ তথ্য ও পার্সোনেল প্রশাসন ডাটাবেজ' : 'Naval Personnel Management Database'}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-semibold cursor-pointer"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
