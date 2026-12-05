import React, { useRef, useState } from 'react';
import { Upload, Trash2, PenTool, CheckCircle2 } from 'lucide-react';
import { processImageFile } from '../utils/imageUpload';
import { useLanguage } from '../context/LanguageContext';

interface SignatureUploadInputProps {
  currentSignatureUrl?: string;
  onSignatureChange: (signatureDataUrl: string) => void;
  label?: string;
}

export const SignatureUploadInput: React.FC<SignatureUploadInputProps> = ({
  currentSignatureUrl,
  onSignatureChange,
  label,
}) => {
  const { language } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessing(true);

    try {
      // Signatures typically fit nicely within 500x200
      const compressedDataUrl = await processImageFile(file, 500, 200);
      onSignatureChange(compressedDataUrl);
    } catch (err: any) {
      setError(
        err?.message ||
          (language === 'bn'
            ? 'স্বাক্ষর ছবি প্রসেস করতে ত্রুটি হয়েছে'
            : 'Failed to process signature image')
      );
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSignatureChange('');
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-bold text-slate-800">
          {label}
        </label>
      )}

      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-center gap-3">
        {/* Signature Preview Canvas Box */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`relative group cursor-pointer w-48 h-16 rounded-md border-2 bg-white flex items-center justify-center p-1 overflow-hidden transition-all shadow-inner ${
            currentSignatureUrl
              ? 'border-blue-600 ring-2 ring-blue-100'
              : 'border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/30'
          }`}
          title={
            language === 'bn'
              ? 'স্বাক্ষর আপলোড করতে ক্লিক করুন'
              : 'Click to upload signature'
          }
        >
          {currentSignatureUrl ? (
            <img
              src={currentSignatureUrl}
              alt="Signature Preview"
              className="max-h-full max-w-full object-contain filter contrast-125"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 gap-0.5">
              <PenTool className="w-5 h-5 text-slate-400" />
              <span className="text-[10px] text-slate-500 font-medium">
                {language === 'bn' ? 'স্বাক্ষর নির্বাচন করুন' : 'Select signature image'}
              </span>
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[11px] font-bold text-blue-900">
              {language === 'bn' ? 'লোড হচ্ছে...' : 'Processing...'}
            </div>
          )}
        </div>

        {/* Buttons and Info */}
        <div className="flex-1 space-y-1.5 text-xs text-center sm:text-left">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-amber-300" />
              {currentSignatureUrl
                ? language === 'bn'
                  ? 'স্বাক্ষর পরিবর্তন'
                  : 'Change Signature'
                : language === 'bn'
                ? 'স্বাক্ষর আপলোড করুন'
                : 'Upload Signature'}
            </button>

            {currentSignatureUrl && (
              <button
                type="button"
                onClick={handleRemove}
                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {language === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-tight">
            {language === 'bn'
              ? 'জেনফর্ম ইস্যু কর্মকর্তার অফিসিয়াল বা স্ক্যানকৃত স্বাক্ষর ছবি (JPG / PNG) যুক্ত করুন। এটি বাঃ নৌঃ ২৩৮ ফর্মে সংযুক্ত হবে।'
              : 'Upload scanned or digital signature image (JPG/PNG) of Genform Issue Officer.'}
          </p>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
        </div>
      </div>
    </div>
  );
};
