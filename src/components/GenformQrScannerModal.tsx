import React, { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  X,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Upload,
  Search,
  CheckCircle2,
  Printer,
  SwitchCamera,
  QrCode,
} from 'lucide-react';
import { OfficialGenformDocument } from '../types/navy';
import {
  getGenformMembers,
  toBengaliDigits,
} from '../utils/genformGenerator';
import {
  findMatchingGenformRecord,
  parseGenformQrPayload,
  ParsedGenformQrPayload,
} from '../utils/genformVerification';
import { cloudService } from '../services/cloudService';
import { formatDateDMY } from '../utils/dateHelper';
import { useLanguage } from '../context/LanguageContext';

interface GenformQrScannerModalProps {
  genforms: OfficialGenformDocument[];
  canViewFullDocument: (doc: OfficialGenformDocument) => boolean;
  onSelectGenform: (doc: OfficialGenformDocument) => void;
  onOpenVerificationView?: (doc: OfficialGenformDocument) => void;
  onClose: () => void;
}

function decodeQrBytesToText(code: ReturnType<typeof jsQR>): string {
  if (!code) return '';
  if (code.binaryData && code.binaryData.length > 0) {
    try {
      const decoded = new TextDecoder('utf-8', { fatal: true }).decode(
        new Uint8Array(code.binaryData)
      );
      if (decoded.trim()) return decoded;
    } catch {
      // fallback to jsQR string
    }
  }
  return code.data || '';
}

export const GenformQrScannerModal: React.FC<GenformQrScannerModalProps> = ({
  genforms,
  canViewFullDocument,
  onSelectGenform,
  onOpenVerificationView,
  onClose,
}) => {
  const { language } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraStatus, setCameraStatus] = useState<
    'starting' | 'active' | 'error' | 'paused'
  >('starting');
  const [cameraErrorMsg, setCameraErrorMsg] = useState<string>('');
  const [manualSerialInput, setManualSerialInput] = useState('');

  const [scanResult, setScanResult] = useState<{
    parsed: ParsedGenformQrPayload;
    matchedDoc: OfficialGenformDocument | null;
    scannedAt: string;
  } | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const verifySerial = useCallback(
    async (rawPayloadText: string) => {
      const parsed = parseGenformQrPayload(rawPayloadText);
      const localMatched = findMatchingGenformRecord(genforms, {
        id: parsed.id,
        serial: parsed.serial,
        year: parsed.year,
      });

      stopCamera();
      setCameraStatus('paused');
      setScanResult({
        parsed,
        matchedDoc: localMatched,
        scannedAt: new Date().toLocaleTimeString(),
      });

      if (!localMatched && (parsed.id || parsed.serial)) {
        const cloudMatched = await cloudService.verifyGenform({
          id: parsed.id,
          serial: parsed.serial,
          year: parsed.year,
        });
        if (cloudMatched) {
          setScanResult({
            parsed,
            matchedDoc: cloudMatched,
            scannedAt: new Date().toLocaleTimeString(),
          });
        }
      }
    },
    [genforms, stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setScanResult(null);
    setCameraErrorMsg('');
    setCameraStatus('starting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setCameraErrorMsg(
        language === 'bn'
          ? 'এই ব্রাউজারে সরাসরি ক্যামেরা অ্যাক্সেস সমর্থিত নয়। অনুগ্রহ করে QR কোডের ছবি আপলোড করুন অথবা নিচে ক্রমিক নং লিখে যাচাই করুন।'
          : 'Camera access is unavailable in this browser. Upload a QR image or verify manually below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('active');

      let lastScanTs = 0;
      const scanLoop = (timestamp: number) => {
        if (!videoRef.current || !canvasRef.current || !streamRef.current) return;

        if (timestamp - lastScanTs >= 120) {
          lastScanTs = timestamp;
          const video = videoRef.current;
          if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'attemptBoth',
              });
              if (code) {
                const text = decodeQrBytesToText(code);
                if (text.trim()) {
                  verifySerial(text);
                  return;
                }
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanLoop);
      };

      rafRef.current = requestAnimationFrame(scanLoop);
    } catch (err: any) {
      stopCamera();
      setCameraStatus('error');
      const errName = err?.name || '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraErrorMsg(
          language === 'bn'
            ? 'ক্যামেরা ব্যবহারের অনুমতি প্রদান করা হয়নি। ব্রাউজার থেকে ক্যামেরার অনুমতি দিন অথবা QR ছবি আপলোড / ক্রমিক নং লিখে যাচাই করুন।'
            : 'Camera permission was denied. Allow camera access or upload a QR image below.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraErrorMsg(
          language === 'bn'
            ? 'এই ডিভাইসে কোনো সক্রিয় ক্যামেরা পাওয়া যায়নি। QR কোডের ছবি আপলোড করুন অথবা ক্রমিক নং লিখে যাচাই করুন।'
            : 'No camera device found. Upload a QR image or verify manually below.'
        );
      } else {
        setCameraErrorMsg(
          language === 'bn'
            ? 'ক্যামেরা চালু করতে সমস্যা হয়েছে। QR কোডের ছবি আপলোড বা ক্রমিক নং লিখে যাচাই করতে পারেন।'
            : 'Unable to start camera. You can upload a QR image or verify by serial number.'
        );
      }
    }
  }, [facingMode, language, stopCamera, verifySerial]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleImageFileScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code) {
          const decoded = decodeQrBytesToText(code);
          if (decoded.trim()) {
            verifySerial(decoded);
            return;
          }
        }
        stopCamera();
        setCameraStatus('paused');
        setScanResult({
          parsed: { isVerificationLink: false, serial: '', raw: file.name },
          matchedDoc: null,
          scannedAt: new Date().toLocaleTimeString(),
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualSerialInput.trim();
    if (!cleaned) return;
    verifySerial(cleaned);
  };

  const matchedMembers = scanResult?.matchedDoc
    ? getGenformMembers(scanResult.matchedDoc)
    : [];
  const canOpenFull = scanResult?.matchedDoc
    ? canViewFullDocument(scanResult.matchedDoc)
    : false;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-white">
                {language === 'bn'
                  ? 'প্রিন্টেড জেনফর্ম QR কোড সত্যতা যাচাই'
                  : 'Printed Genform QR Authenticity Scanner'}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {language === 'bn'
                  ? 'বাঃ নৌঃ ২৩৮ ফর্মের QR কোড স্ক্যান করে তাৎক্ষণিক ক্রমিক নং ও ডিজিটাল রেকর্ড যাচাই করুন'
                  : 'Scan the QR code on printed BN-238 forms to verify the unique serial number against official records'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 bg-slate-50">
          {/* Hidden offscreen canvas for jsQR decoding */}
          <canvas ref={canvasRef} className="hidden" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageFileScan}
            className="hidden"
          />

          {/* Camera Feed Viewport OR Verification Result */}
          {scanResult ? (
            <div className="space-y-4">
              {scanResult.matchedDoc ? (
                <div className="bg-white rounded-xl border-2 border-emerald-500 shadow-sm overflow-hidden">
                  <div className="bg-emerald-700 text-white px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-amber-300" />
                      <div>
                        <div className="font-extrabold text-sm">
                          {language === 'bn'
                            ? 'যাচাইকৃত ও বৈধ অফিসিয়াল জেনফর্ম (Authentic)'
                            : 'Verified Authentic Official Genform'}
                        </div>
                        <div className="text-[11px] text-emerald-100">
                          {language === 'bn'
                            ? 'ডিজিটাল আর্কাইভের সাথে নথিটি হুবহু মিলেছে'
                            : 'Serial number confirmed in official digital archive'}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-xs bg-white text-emerald-900 px-2.5 py-1 rounded-md">
                      {scanResult.matchedDoc.genformSlNo}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-500 font-semibold block">
                          জেনফর্ম ক্রমিক ও চক্র:
                        </span>
                        <div className="font-mono font-bold text-blue-950 text-sm mt-0.5">
                          {scanResult.matchedDoc.genformSlNo}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {scanResult.matchedDoc.annualCycle ||
                            `স্বাক্ষর তারিখ: ${formatDateDMY(scanResult.matchedDoc.signDate)}`}
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-500 font-semibold block">
                          জারিকারী জাহাজ / ঘাঁটি ও স্বাক্ষরকারী:
                        </span>
                        <div className="font-bold text-slate-900 mt-0.5">
                          {scanResult.matchedDoc.signatoryName}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {scanResult.matchedDoc.signatoryRank} · {scanResult.matchedDoc.shipOrBaseBn}
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50/70 p-3 rounded-lg border border-blue-200">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-bold text-blue-950">
                          বিষয়: {scanResult.matchedDoc.categoryTitleBn}
                        </span>
                        <span className="text-[11px] font-mono text-slate-600">
                          কার্যকর: {scanResult.matchedDoc.effectiveDateTime} · তারিখ:{' '}
                          {formatDateDMY(scanResult.matchedDoc.signDate)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-700 space-y-1">
                        {scanResult.matchedDoc.paragraphs.slice(0, 3).map((p, i) => (
                          <div key={i}>
                            <strong>{toBengaliDigits(i + 1)}.</strong> {p}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-800 mb-1.5">
                        অন্তর্ভুক্ত সদস্য ({toBengaliDigits(matchedMembers.length)} জন):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {matchedMembers.slice(0, 8).map((m, idx) => (
                          <span
                            key={`${m.pNo}_${idx}`}
                            className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-medium text-slate-800"
                          >
                            {m.pNo} · {m.nameBn || m.nameEn} ({m.rankBn || m.rankEn})
                          </span>
                        ))}
                        {matchedMembers.length > 8 && (
                          <span className="px-2 py-1 text-[11px] text-slate-500 font-semibold">
                            + আরও {toBengaliDigits(matchedMembers.length - 8)} জন
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {language === 'bn' ? 'আরেকটি স্ক্যান করুন' : 'Scan Another'}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        {onOpenVerificationView && (
                          <button
                            type="button"
                            onClick={() => {
                              const doc = scanResult.matchedDoc!;
                              stopCamera();
                              onClose();
                              onOpenVerificationView(doc);
                            }}
                            className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                            {language === 'bn'
                              ? 'যাচাই ভিউতে খুলুন'
                              : 'Verification View'}
                          </button>
                        )}

                        {canOpenFull ? (
                          <button
                            type="button"
                            onClick={() => {
                              const doc = scanResult.matchedDoc!;
                              stopCamera();
                              onClose();
                              onSelectGenform(doc);
                            }}
                            className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-amber-300" />
                            {language === 'bn'
                              ? 'সম্পূর্ণ জেনফর্ম দেখুন ও প্রিন্ট'
                              : 'Open Full Genform'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {language === 'bn'
                              ? 'ক্রমিক নং আর্কাইভে বৈধ প্রমাণিত হয়েছে'
                              : 'Verified valid in registry'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl border-2 border-rose-400 shadow-sm overflow-hidden">
                  <div className="bg-rose-700 text-white px-4 py-3 flex items-center gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <div className="font-extrabold text-sm">
                        {language === 'bn'
                          ? 'সতর্কতা: যাচাইকৃত জেনফর্ম পাওয়া যায়নি'
                          : 'Unverified / Record Not Found'}
                      </div>
                      <div className="text-[11px] text-rose-100">
                        {language === 'bn'
                          ? 'স্ক্যানকৃত তথ্যের সাথে অফিসিয়াল আর্কাইভের কোনো জেনফর্ম মেলেনি'
                          : 'No official Genform matches the scanned serial number'}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3 text-xs">
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-900 space-y-1">
                      <div>
                        <strong>শনাক্তকৃত ক্রমিক নং:</strong>{' '}
                        <span className="font-mono font-bold">
                          {scanResult.parsed.serial ||
                            (language === 'bn' ? 'কোনো বৈধ QR কোড পড়া যায়নি' : 'Unreadable QR')}
                        </span>
                      </div>
                      {scanResult.parsed.raw && scanResult.parsed.raw !== scanResult.parsed.serial && (
                        <div className="text-[11px] text-rose-700 break-all">
                          স্ক্যান ডাটা: {scanResult.parsed.raw}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {language === 'bn' ? 'পুনরায় স্ক্যান করুন' : 'Try Scanning Again'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Camera Box */}
              <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-700 aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${
                    cameraStatus === 'active' ? 'opacity-100' : 'opacity-20'
                  }`}
                />

                {/* Scanning Reticle Overlay */}
                {cameraStatus === 'active' && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 sm:w-56 sm:h-56 relative">
                      <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-amber-400 rounded-tl-lg" />
                      <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-amber-400 rounded-tr-lg" />
                      <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-amber-400 rounded-bl-lg" />
                      <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-amber-400 rounded-br-lg" />
                      <div className="w-full h-0.5 bg-amber-400/80 shadow-[0_0_8px_#fbbf24] absolute top-1/2 -translate-y-1/2 animate-pulse" />
                    </div>
                    <div className="absolute bottom-3 px-3 py-1 rounded-full bg-slate-950/75 text-amber-300 text-[11px] font-semibold border border-amber-400/30">
                      {language === 'bn'
                        ? 'জেনফর্মের QR কোড ফ্রেমের ভেতরে ধরুন...'
                        : 'Align printed Genform QR code inside the frame...'}
                    </div>
                  </div>
                )}

                {cameraStatus === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 text-xs">
                    <Camera className="w-7 h-7 text-amber-400 animate-pulse" />
                    <span>
                      {language === 'bn'
                        ? 'ক্যামেরা চালু হচ্ছে...'
                        : 'Starting camera...'}
                    </span>
                  </div>
                )}

                {cameraStatus === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white gap-3">
                    <Camera className="w-8 h-8 text-amber-400" />
                    <p className="text-xs text-slate-200 max-w-md leading-relaxed">
                      {cameraErrorMsg}
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'পুনরায় ক্যামেরা চালু করুন' : 'Retry Camera'}
                    </button>
                  </div>
                )}
              </div>

              {/* Camera Toolbar: Switch Camera & Upload Image */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) =>
                        prev === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <SwitchCamera className="w-3.5 h-3.5 text-blue-900" />
                    {language === 'bn'
                      ? facingMode === 'environment'
                        ? 'ফ্রন্ট ক্যামেরা ব্যবহার করুন'
                        : 'ব্যাক ক্যামেরা ব্যবহার করুন'
                      : 'Switch Camera'}
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-amber-300" />
                    {language === 'bn' ? 'QR ছবি আপলোড করে যাচাই' : 'Scan from QR Image'}
                  </button>
                </div>

                <span className="text-[11px] text-slate-500 font-mono">
                  {language === 'bn'
                    ? `আর্কাইভে মোট নথি: ${toBengaliDigits(genforms.length)}টি`
                    : `Registry records: ${genforms.length}`}
                </span>
              </div>
            </div>
          )}

          {/* Manual Serial Verification Fallback */}
          <form
            onSubmit={handleManualVerify}
            className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs"
          >
            <div className="flex items-center gap-1.5 text-slate-700 font-bold shrink-0">
              <Search className="w-3.5 h-3.5 text-blue-900" />
              <span>
                {language === 'bn' ? 'ম্যানুয়াল ক্রমিক যাচাই:' : 'Manual Serial Check:'}
              </span>
            </div>
            <input
              type="text"
              value={manualSerialInput}
              onChange={(e) => setManualSerialInput(e.target.value)}
              placeholder="যেমন: O/1 বা নৌ/১..."
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg font-mono text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-800"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer shrink-0"
            >
              {language === 'bn' ? 'সত্যতা যাচাই' : 'Verify Serial'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
