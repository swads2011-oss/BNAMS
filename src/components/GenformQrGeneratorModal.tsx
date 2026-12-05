import React, { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { OfficialGenformDocument } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';
import { getGenformMembers, toBengaliDigits } from '../utils/genformGenerator';
import {
  buildGenformVerificationUrl,
  computeGenformVerificationCode,
} from '../utils/genformVerification';
import { useLanguage } from '../context/LanguageContext';

interface GenformQrGeneratorModalProps {
  genform: OfficialGenformDocument;
  onOpenVerificationView: (genform: OfficialGenformDocument) => void;
  onClose: () => void;
}

export const GenformQrGeneratorModal: React.FC<GenformQrGeneratorModalProps> = ({
  genform,
  onOpenVerificationView,
  onClose,
}) => {
  const { language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const verificationUrl = useMemo(
    () => buildGenformVerificationUrl(genform),
    [genform]
  );

  const verificationCode = useMemo(
    () => computeGenformVerificationCode(genform),
    [genform]
  );

  const members = useMemo(() => getGenformMembers(genform), [genform]);

  const qrSvgData = useMemo(() => {
    try {
      const qr = QRCode.create(verificationUrl, { errorCorrectionLevel: 'M' });
      const size = qr.modules.size;
      let path = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (qr.modules.get(r, c)) {
            path += `M${c},${r}h1v1h-1z`;
          }
        }
      }
      return { size, path };
    } catch {
      return null;
    }
  }, [verificationUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback via temporary textarea
      const el = document.createElement('textarea');
      el.value = verificationUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadPng = async () => {
    try {
      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 520,
        margin: 3,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 560;
        canvas.height = 650;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 4;
        ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px Calibri, Nikosh, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BANGLADESH NAVY · GENFORM BN-238', canvas.width / 2, 48);

        ctx.drawImage(img, 40, 62, 480, 480);

        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(genform.genformSlNo, canvas.width / 2, 574);

        ctx.fillStyle = '#475569';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`VERIFY CODE: ${verificationCode}`, canvas.width / 2, 604);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        const safeSl = genform.genformSlNo.replace(/[^a-zA-Z0-9\u0980-\u09FF_-]/g, '_');
        link.download = `Genform_QR_${safeSl}.png`;
        link.href = pngUrl;
        link.click();

        setDownloadStatus(
          language === 'bn' ? 'QR PNG ডাউনলোড সম্পন্ন হয়েছে' : 'QR PNG downloaded'
        );
        setTimeout(() => setDownloadStatus(null), 2500);
      };
      img.src = qrDataUrl;
    } catch {
      setDownloadStatus(
        language === 'bn' ? 'PNG ডাউনলোড করা যায়নি' : 'Failed to export PNG'
      );
    }
  };

  const handleDownloadSvg = () => {
    if (!qrSvgData) return;
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="-2 -2 ${
      qrSvgData.size + 4
    } ${qrSvgData.size + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${
      qrSvgData.size + 4
    }" height="${qrSvgData.size + 4}" fill="#ffffff"/><path d="${
      qrSvgData.path
    }" fill="#0f172a"/></svg>`;
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeSl = genform.genformSlNo.replace(/[^a-zA-Z0-9\u0980-\u09FF_-]/g, '_');
    link.download = `Genform_QR_${safeSl}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadStatus(
      language === 'bn' ? 'QR SVG ডাউনলোড সম্পন্ন হয়েছে' : 'QR SVG downloaded'
    );
    setTimeout(() => setDownloadStatus(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-white">
                {language === 'bn'
                  ? 'জেনফর্ম QR কোড জেনারেটর ও যাচাই লিংক'
                  : 'Genform QR Code Generator & Verification Link'}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {language === 'bn'
                  ? 'এই QR কোড স্ক্যান করলে বা লিংকে প্রবেশ করলে নথির সত্যতা যাচাই ভিউ প্রদর্শিত হবে'
                  : 'Scanning this QR code opens the verification view to confirm document authenticity'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 bg-slate-50 text-xs">
          {/* QR Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row items-center gap-5 shadow-xs">
            <div className="flex flex-col items-center p-3 rounded-xl border-2 border-blue-950/20 bg-white shadow-xs shrink-0">
              {qrSvgData ? (
                <svg
                  width="180"
                  height="180"
                  viewBox={`-2 -2 ${qrSvgData.size + 4} ${qrSvgData.size + 4}`}
                  shapeRendering="crispEdges"
                  aria-label={`Verification QR for ${genform.genformSlNo}`}
                >
                  <rect
                    x="-2"
                    y="-2"
                    width={qrSvgData.size + 4}
                    height={qrSvgData.size + 4}
                    fill="#ffffff"
                  />
                  <path d={qrSvgData.path} fill="#0f172a" />
                </svg>
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-slate-400">
                  QR Unavailable
                </div>
              )}
              <span className="mt-1.5 font-mono font-bold text-blue-950 text-xs">
                {genform.genformSlNo}
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {verificationCode}
              </span>
            </div>

            <div className="flex-1 space-y-2.5 w-full">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                {language === 'bn'
                  ? 'অফিসিয়াল ভেরিফিকেশন লিংক সংযুক্ত'
                  : 'Official Verification Link Embedded'}
              </div>

              <div className="space-y-1 text-slate-700">
                <div>
                  <span className="text-slate-500">বিষয়:</span>{' '}
                  <strong className="text-slate-900">{genform.categoryTitleBn}</strong>
                </div>
                <div>
                  <span className="text-slate-500">সদস্য:</span>{' '}
                  <strong className="text-slate-900">
                    {members.length > 1
                      ? `যৌথ (${toBengaliDigits(members.length)} জন)`
                      : `${genform.nameBn || genform.nameEn} (${genform.pNo})`}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">জারির তারিখ ও স্বাক্ষর:</span>{' '}
                  <span className="font-semibold text-slate-800">
                    {formatDateDMY(genform.signDate)} · {genform.signatoryName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">জাহাজ / ঘাঁটি:</span>{' '}
                  <span className="font-semibold text-slate-800">{genform.shipOrBaseBn}</span>
                </div>
              </div>

              {/* Download QR Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  QR PNG ডাউনলোড
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-900" />
                  QR SVG
                </button>
              </div>
              {downloadStatus && (
                <div className="text-[11px] font-semibold text-emerald-700">
                  {downloadStatus}
                </div>
              )}
            </div>
          </div>

          {/* Direct Verification Link Box */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
            <label className="block font-bold text-slate-800 text-[11px]">
              {language === 'bn'
                ? 'ডকুমেন্ট সত্যতা যাচাই URL (Verification Link):'
                : 'Document Authenticity Verification URL:'}
            </label>
            <div className="flex items-stretch gap-2">
              <input
                type="text"
                readOnly
                value={verificationUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 font-mono text-[11px] text-slate-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                  copied
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied
                  ? language === 'bn'
                    ? 'কপি হয়েছে'
                    : 'Copied'
                  : language === 'bn'
                  ? 'লিংক কপি'
                  : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
            >
              {language === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVerificationView(genform);
              }}
              className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
              {language === 'bn'
                ? 'সত্যতা যাচাই ভিউতে খুলুন (Verify Page)'
                : 'Open Verification View'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
