import React, { useRef, useState } from 'react';
import { Camera, Upload, Trash2, CheckCircle2, User, Image as ImageIcon } from 'lucide-react';
import { processImageFile, DEFAULT_AVATARS } from '../utils/imageUpload';
import { useLanguage } from '../context/LanguageContext';

interface PhotoUploadInputProps {
  currentPhotoUrl?: string;
  onPhotoChange: (photoDataUrl: string) => void;
  label?: string;
  hint?: string;
  type?: 'officer' | 'sailor' | 'admin';
  aspectRatio?: 'square' | 'passport';
}

export const PhotoUploadInput: React.FC<PhotoUploadInputProps> = ({
  currentPhotoUrl,
  onPhotoChange,
  label,
  hint,
  type = 'officer',
  aspectRatio = 'passport',
}) => {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessing(true);

    try {
      const compressedDataUrl = await processImageFile(file, 400, 480);
      onPhotoChange(compressedDataUrl);
    } catch (err: any) {
      setError(err?.message || (language === 'bn' ? 'ছবি প্রসেস করতে ব্যর্থ হয়েছে' : 'Failed to process image'));
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPhotoChange('');
  };

  const handleSetDefaultUniform = (defaultType: 'officer' | 'sailor' | 'admin') => {
    onPhotoChange(DEFAULT_AVATARS[defaultType]);
  };

  const displayPhoto = currentPhotoUrl || DEFAULT_AVATARS[type];

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 tracking-wide">
          {label}
        </label>
      )}

      <div className="flex flex-wrap items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
        {/* Photo Preview Container */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`relative group cursor-pointer overflow-hidden border-2 rounded-md shadow-sm transition-all ${
            currentPhotoUrl ? 'border-navy-600 bg-white ring-2 ring-navy-100' : 'border-dashed border-slate-300 bg-slate-100 hover:border-navy-500'
          } ${aspectRatio === 'passport' ? 'w-24 h-28' : 'w-20 h-20 rounded-full'}`}
          title={language === 'bn' ? 'ছবি আপলোড করতে ক্লিক করুন' : 'Click to upload photo'}
        >
          {displayPhoto ? (
            <img
              src={displayPhoto}
              alt="Photo preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
              <User className="w-8 h-8 stroke-1" />
            </div>
          )}

          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[11px] font-medium p-1 text-center">
            <Camera className="w-5 h-5 mb-1" />
            <span>{language === 'bn' ? 'পরিবর্তন' : 'Change'}</span>
          </div>

          {isProcessing && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[11px] text-navy-800 font-bold">
              {language === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
            </div>
          )}
        </div>

        {/* Action Buttons & Guidance */}
        <div className="flex-1 min-w-[200px] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/*"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-navy-800 hover:bg-navy-900 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {currentPhotoUrl ? t.changePhoto : t.uploadPhoto}
            </button>

            {currentPhotoUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.removePhoto}
              </button>
            )}
          </div>

          {/* Default Uniform Quick Selector */}
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <span className="font-medium text-slate-600">
              {language === 'bn' ? 'ডিফল্ট ইউনিফর্ম:' : 'Uniform preset:'}
            </span>
            <button
              type="button"
              onClick={() => handleSetDefaultUniform('officer')}
              className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[10px] font-medium transition-colors cursor-pointer"
            >
              {language === 'bn' ? 'অফিসার' : 'Officer'}
            </button>
            <button
              type="button"
              onClick={() => handleSetDefaultUniform('sailor')}
              className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[10px] font-medium transition-colors cursor-pointer"
            >
              {language === 'bn' ? 'নাবিক' : 'Sailor'}
            </button>
          </div>

          <p className="text-[11px] text-slate-500 leading-tight">
            {hint || t.applicantPhotoHint}
          </p>

          {error && (
            <p className="text-xs text-red-600 font-medium">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
