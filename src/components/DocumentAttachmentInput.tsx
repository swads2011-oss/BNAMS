import React, { useRef, useState } from 'react';
import { AttachedDocument } from '../types/navy';
import {
  Paperclip,
  Upload,
  FileText,
  FileImage,
  FileCode,
  Trash2,
  ExternalLink,
  Plus,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface DocumentAttachmentInputProps {
  attachedDocs: string[];
  attachedFilesData?: AttachedDocument[];
  onChange: (docs: string[], filesData: AttachedDocument[]) => void;
  label?: string;
  helperText?: string;
  readOnly?: boolean;
}

export const DocumentAttachmentInput: React.FC<DocumentAttachmentInputProps> = ({
  attachedDocs,
  attachedFilesData = [],
  onChange,
  label,
  helperText,
  readOnly = false,
}) => {
  const { language } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [manualDocName, setManualDocName] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsReading(true);
    setErrorMessage('');

    const newFiles: AttachedDocument[] = [];
    const newDocNames: string[] = [];

    Array.from(files).forEach((file) => {
      // Limit file size to 15MB to prevent memory issues
      if (file.size > 15 * 1024 * 1024) {
        setErrorMessage(
          language === 'bn'
            ? `"${file.name}" ফাইলটির আকার ১৫MB-এর বেশি। অনুগ্রহ করে ছোট ফাইল আপলোড করুন।`
            : `File "${file.name}" exceeds 15MB size limit.`
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const attachedDoc: AttachedDocument = {
          id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: file.name,
          size: file.size,
          sizeFormatted: formatFileSize(file.size),
          type: file.type,
          dataUrl,
          uploadedAt: new Date().toISOString(),
        };

        newFiles.push(attachedDoc);
        newDocNames.push(file.name);

        if (newFiles.length === files.length) {
          const mergedFiles = [...attachedFilesData, ...newFiles];
          const mergedNames = [...attachedDocs, ...newDocNames];
          onChange(mergedNames, mergedFiles);
          setIsReading(false);
        }
      };

      reader.onerror = () => {
        setErrorMessage(
          language === 'bn' ? 'ফাইলটি পড়তে ত্রুটি হয়েছে।' : 'Error reading file.'
        );
        setIsReading(false);
      };

      reader.readAsDataURL(file);
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddManualName = () => {
    const trimmed = manualDocName.trim();
    if (!trimmed) return;

    if (!attachedDocs.includes(trimmed)) {
      const mergedNames = [...attachedDocs, trimmed];
      const virtualDoc: AttachedDocument = {
        id: `manual_${Date.now()}`,
        name: trimmed,
        sizeFormatted: 'অনুলিপি রেফারেন্স',
        uploadedAt: new Date().toISOString(),
      };
      onChange(mergedNames, [...attachedFilesData, virtualDoc]);
    }
    setManualDocName('');
  };

  const handleRemove = (index: number) => {
    const targetName = attachedDocs[index];
    const nextDocs = attachedDocs.filter((_, idx) => idx !== index);
    const nextFiles = attachedFilesData.filter(
      (f, idx) => idx !== index && f.name !== targetName
    );
    onChange(nextDocs, nextFiles);
  };

  const handleViewDocument = (doc: AttachedDocument | string) => {
    if (typeof doc === 'string') {
      const found = attachedFilesData.find((f) => f.name === doc);
      if (found && found.dataUrl) {
        openDataUrl(found.dataUrl, found.name);
      }
      return;
    }
    if (doc.dataUrl) {
      openDataUrl(doc.dataUrl, doc.name);
    }
  };

  const openDataUrl = (dataUrl: string, name: string) => {
    const win = window.open();
    if (win) {
      win.document.write(
        `<html><head><title>${name}</title><style>body{margin:0;background:#1e293b;display:flex;align-items:center;justify-content:center;height:100vh;}</style></head><body><embed src="${dataUrl}" width="100%" height="100%" /></body></html>`
      );
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext || '')) {
      return <FileImage className="w-4 h-4 text-emerald-600" />;
    }
    if (['pdf'].includes(ext || '')) {
      return <FileText className="w-4 h-4 text-rose-600" />;
    }
    return <FileCode className="w-4 h-4 text-blue-600" />;
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Paperclip className="w-4 h-4 text-blue-900" />
          {label ||
            (language === 'bn'
              ? 'আবেদনের স্বপক্ষে দলিলাদি ও প্রত্যয়ন সংযুক্তকরণ'
              : 'Supporting Document Attachments')}
        </label>
        <span className="text-[11px] font-mono text-slate-500">
          ({attachedDocs.length}টি নথি সংযুক্ত)
        </span>
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500 leading-relaxed">{helperText}</p>
      )}

      {/* Upload Controls (If not readonly) */}
      {!readOnly && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Upload Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isReading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-amber-300" />
              {isReading
                ? (language === 'bn' ? 'ফাইল লোড হচ্ছে...' : 'Loading files...')
                : (language === 'bn' ? 'দলিলাদি আপলোড করুন (PDF, ছবি, ফাইল)' : 'Upload Supporting Files')}
            </button>

            {/* Manual reference text input */}
            <div className="flex-1 flex gap-1.5">
              <input
                type="text"
                value={manualDocName}
                onChange={(e) => setManualDocName(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'অথবা নথিপত্র/চিঠির রেফারেন্স লিখুন (যেমন: নিকাহনামা / নৌসদ পত্র)...'
                    : 'Or enter document reference title...'
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddManualName();
                  }
                }}
                className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-slate-50/50 focus:bg-white focus:ring-1 focus:ring-blue-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddManualName}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"
              >
                যুক্ত করুন
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="p-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* List of Attached Documents */}
      {attachedDocs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {attachedDocs.map((docName, idx) => {
            const fileData = attachedFilesData.find((f) => f.name === docName);
            const hasDataUrl = Boolean(fileData?.dataUrl);

            return (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors text-xs"
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <span className="shrink-0">{getFileIcon(docName)}</span>
                  <div className="min-w-0">
                    <div
                      className="font-medium text-slate-900 truncate"
                      title={docName}
                    >
                      {docName}
                    </div>
                    {fileData?.sizeFormatted && (
                      <span className="text-[10px] text-slate-500 font-mono block">
                        {fileData.sizeFormatted}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {hasDataUrl && (
                    <button
                      type="button"
                      onClick={() => handleViewDocument(fileData!)}
                      className="p-1 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded transition-colors cursor-pointer"
                      title="নথি প্রদর্শন করুন (View Document)"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-100 rounded transition-colors cursor-pointer"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-400">
          কোনো দলিল বা প্রত্যয়ন সংযুক্ত করা হয়নি। স্বপক্ষে প্রয়োজনীয় ফাইল আপলোড করতে উপরে ক্লিক করুন।
        </div>
      )}
    </div>
  );
};
