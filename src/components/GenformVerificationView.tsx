import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Printer,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Users,
  Copy,
  Check,
  Loader2,
  QrCode,
} from 'lucide-react';
import { OfficialGenformDocument, UserRoleProfile } from '../types/navy';
import { cloudService } from '../services/cloudService';
import { formatDateDMY } from '../utils/dateHelper';
import {
  extractGenformCycleYear,
  getGenformMembers,
  toBengaliDigits,
} from '../utils/genformGenerator';
import {
  buildGenformVerificationUrl,
  computeGenformVerificationCode,
  findMatchingGenformRecord,
  parseGenformQrPayload,
} from '../utils/genformVerification';
import { useLanguage } from '../context/LanguageContext';

interface GenformVerificationViewProps {
  initialId?: string;
  initialSerial?: string;
  initialYear?: number;
  initialGenform?: OfficialGenformDocument | null;
  localGenforms: OfficialGenformDocument[];
  currentUser?: UserRoleProfile | null;
  canOpenFullDocument?: (doc: OfficialGenformDocument) => boolean;
  onOpenFullGenform?: (doc: OfficialGenformDocument) => void;
  onBackToPortal: () => void;
}

export const GenformVerificationView: React.FC<GenformVerificationViewProps> = ({
  initialId,
  initialSerial,
  initialYear,
  initialGenform = null,
  localGenforms,
  currentUser,
  canOpenFullDocument,
  onOpenFullGenform,
  onBackToPortal,
}) => {
  const { language } = useLanguage();

  const [lookupQuery, setLookupQuery] = useState<{
    id?: string;
    serial?: string;
    year?: number;
  }>({
    id: initialId,
    serial: initialSerial || initialGenform?.genformSlNo,
    year: initialYear || (initialGenform ? extractGenformCycleYear(initialGenform) : undefined),
  });

  const [manualInput, setManualInput] = useState(
    initialSerial || initialGenform?.genformSlNo || ''
  );
  const [verifiedDoc, setVerifiedDoc] = useState<OfficialGenformDocument | null>(
    initialGenform || null
  );
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [checkedAt, setCheckedAt] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Sync incoming query updates
  useEffect(() => {
    setLookupQuery({
      id: initialId,
      serial: initialSerial || initialGenform?.genformSlNo,
      year: initialYear || (initialGenform ? extractGenformCycleYear(initialGenform) : undefined),
    });
    if (initialSerial || initialGenform?.genformSlNo) {
      setManualInput(initialSerial || initialGenform?.genformSlNo || '');
    }
    if (initialGenform) {
      setVerifiedDoc(initialGenform);
    }
  }, [initialId, initialSerial, initialYear, initialGenform]);

  // Execute live verification against local registry + Firestore + Express API
  useEffect(() => {
    let cancelled = false;

    const runVerification = async () => {
      if (!lookupQuery.id && !lookupQuery.serial) {
        setVerifiedDoc(null);
        setCheckedAt(new Date().toLocaleTimeString());
        return;
      }

      setIsVerifying(true);
      try {
        const localHit = findMatchingGenformRecord(localGenforms, lookupQuery);
        if (localHit && !cancelled) {
          setVerifiedDoc(localHit);
        }

        const cloudHit = await cloudService.verifyGenform(lookupQuery);
        if (!cancelled) {
          setVerifiedDoc(cloudHit || localHit || null);
          setCheckedAt(new Date().toLocaleTimeString());
        }
      } finally {
        if (!cancelled) {
          setIsVerifying(false);
        }
      }
    };

    runVerification();
    return () => {
      cancelled = true;
    };
  }, [lookupQuery, localGenforms]);

  const handleManualCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    const parsed = parseGenformQrPayload(cleaned);
    setLookupQuery({
      id: parsed.id,
      serial: parsed.serial || cleaned,
      year: parsed.year,
    });
  };

  const verificationUrl = useMemo(
    () => (verifiedDoc ? buildGenformVerificationUrl(verifiedDoc) : ''),
    [verifiedDoc]
  );

  const verificationCode = useMemo(
    () => (verifiedDoc ? computeGenformVerificationCode(verifiedDoc) : ''),
    [verifiedDoc]
  );

  const members = useMemo(
    () => (verifiedDoc ? getGenformMembers(verifiedDoc) : []),
    [verifiedDoc]
  );

  const qrSvgData = useMemo(() => {
    if (!verificationUrl) return null;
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
    if (!verificationUrl) return;
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const canOpenFull =
    Boolean(verifiedDoc) &&
    Boolean(currentUser) &&
    Boolean(onOpenFullGenform) &&
    (canOpenFullDocument ? canOpenFullDocument(verifiedDoc!) : true);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col">
      {/* Official Verification Header */}
      <header className="bg-slate-950 text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/bn_navy_crest_1791619872028.jpg"
              alt="Bangladesh Navy Crest"
              className="w-10 h-10 object-contain rounded-full border border-amber-400/50 bg-slate-900 p-0.5 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                {language === 'bn'
                  ? 'বাংলাদেশ নৌবাহিনী · জেনফর্ম বাঃ নৌঃ ২৩৮ সত্যতা যাচাই'
                  : 'Bangladesh Navy · Genform BN-238 Authenticity Verification'}
              </h1>
              <p className="text-[11px] text-amber-300 font-mono">
                OFFICIAL DIGITAL REGISTRY VERIFICATION PORTAL
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToPortal}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
            {currentUser
              ? language === 'bn'
                ? 'মূল পোর্টালে ফিরুন'
                : 'Back to Portal'
              : language === 'bn'
              ? 'পোর্টালে লগইন করুন'
              : 'Sign In to Portal'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* Quick Lookup Bar */}
        <form
          onSubmit={handleManualCheck}
          className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 text-xs"
        >
          <div className="flex items-center gap-1.5 font-bold text-slate-800 shrink-0">
            <Search className="w-4 h-4 text-blue-900" />
            <span>
              {language === 'bn'
                ? 'জেনফর্ম ক্রমিক বা যাচাই লিংক:'
                : 'Serial No or Verification Link:'}
            </span>
          </div>
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="যেমন: O/1, নৌ/১ অথবা QR যাচাই URL..."
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isVerifying}
            className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            {isVerifying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            )}
            {language === 'bn' ? 'সত্যতা যাচাই করুন' : 'Verify Document'}
          </button>
        </form>

        {/* Verification Result Body */}
        {isVerifying && !verifiedDoc ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3 shadow-sm">
            <Loader2 className="w-8 h-8 text-blue-900 animate-spin mx-auto" />
            <div className="text-sm font-bold text-slate-800">
              {language === 'bn'
                ? 'অফিসিয়াল জেনফর্ম ডাটাবেজে নথির সত্যতা যাচাই করা হচ্ছে...'
                : 'Verifying document against official Genform registry...'}
            </div>
          </div>
        ) : verifiedDoc ? (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-md overflow-hidden">
            {/* Authentic Status Banner */}
            <div className="bg-emerald-700 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base">
                    {language === 'bn'
                      ? 'যাচাইকৃত ও বৈধ অফিসিয়াল জেনফর্ম (AUTHENTIC / VERIFIED)'
                      : 'Verified Authentic Official Genform BN-238'}
                  </div>
                  <div className="text-[11px] text-emerald-100 mt-0.5">
                    {language === 'bn'
                      ? 'এই নথিটি বাংলাদেশ নৌবাহিনীর ডিজিটাল জেনফর্ম রেজিস্ট্রিতে সক্রিয়ভাবে নিবন্ধিত আছে'
                      : 'Document record confirmed active in Bangladesh Navy digital registry'}
                    {checkedAt ? ` · যাচাই সময়: ${checkedAt}` : ''}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-lg bg-white text-emerald-950 font-mono font-extrabold text-sm shadow-xs">
                  {verifiedDoc.genformSlNo}
                </span>
                <div className="text-[10px] font-mono text-emerald-100 mt-1">
                  SEAL: {verificationCode}
                </div>
              </div>
            </div>

            {/* Verified Details Grid */}
            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    ফর্ম ও ক্রমিক পরিচিতি
                  </div>
                  <div className="text-sm font-extrabold text-blue-950 font-mono">
                    {verifiedDoc.formNoBn || 'বাঃ নৌঃ -২৩৮'} · {verifiedDoc.genformSlNo}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    ফর্ম রেফারেন্স: {verifiedDoc.formRefBn || 'এফ(পিএ)-২৩'}
                  </div>
                  {verifiedDoc.annualCycle && (
                    <div className="text-[11px] text-slate-600">
                      বাৎসরিক চক্র: {verifiedDoc.annualCycle}
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    বিষয় ও কার্যকরী সময়
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {verifiedDoc.categoryTitleBn}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    কার্যকর: {verifiedDoc.effectiveDateTime}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    জাহাজ / ঘাঁটি: <strong>{verifiedDoc.shipOrBaseBn}</strong>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    স্বাক্ষরকারী কর্তৃপক্ষ
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {verifiedDoc.signatoryName}
                  </div>
                  <div className="text-[11px] text-slate-700">
                    {verifiedDoc.signatoryRank} ({verifiedDoc.signatoryRole})
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    স্বাক্ষরের তারিখ: {formatDateDMY(verifiedDoc.signDate)}
                  </div>
                </div>
              </div>

              {/* Members Section */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-900" />
                    <span>
                      অন্তর্ভুক্ত নৌসদস্য ({toBengaliDigits(members.length)} জন)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {verifiedDoc.prefixType === 'O/' ? 'কর্মকর্তা (Officer)' : 'নাবিক (Sailor)'}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 bg-white">
                  {members.map((m, idx) => (
                    <div
                      key={`${m.pNo}_${idx}`}
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-slate-400">
                          {toBengaliDigits(idx + 1)}.
                        </span>
                        <span className="font-bold text-slate-900">
                          {m.nameBn || m.nameEn}
                        </span>
                        <span className="text-slate-600">
                          ({m.rankBn || m.rankEn})
                        </span>
                      </div>
                      <span className="font-mono font-bold text-blue-950 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded text-[11px]">
                        পি/ও: {m.pNo}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Official Paragraphs + QR Link */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                <div className="md:col-span-3 bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-blue-950 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-900" />
                    <span>জেনফর্মের জারিকৃত আদেশ / অনুচ্ছেদসমূহ</span>
                  </div>
                  <div className="space-y-1.5 text-slate-800 leading-relaxed">
                    {verifiedDoc.paragraphs.map((para, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <span className="font-bold text-blue-950 shrink-0">
                          {toBengaliDigits(i + 1)}.
                        </span>
                        <span>{para}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {qrSvgData && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center gap-2">
                    <div className="text-[10px] font-bold text-slate-600 flex items-center gap-1">
                      <QrCode className="w-3 h-3 text-blue-900" />
                      <span>QR যাচাই কোড</span>
                    </div>
                    <svg
                      width="110"
                      height="110"
                      viewBox={`-2 -2 ${qrSvgData.size + 4} ${qrSvgData.size + 4}`}
                      shapeRendering="crispEdges"
                      aria-label={`Verification QR ${verifiedDoc.genformSlNo}`}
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
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedLink ? (
                        <Check className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-600" />
                      )}
                      {copiedLink ? 'লিংক কপি হয়েছে' : 'যাচাই লিংক কপি'}
                    </button>
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>
                    ডিজিটাল সত্যতা নিশ্চিতকৃত · ফর্ম বাঃ নৌঃ ২৩৮
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canOpenFull && onOpenFullGenform ? (
                    <button
                      type="button"
                      onClick={() => onOpenFullGenform(verifiedDoc)}
                      className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-300" />
                      সম্পূর্ণ জেনফর্ম (২ কপি) প্রিন্ট / দেখুন
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onBackToPortal}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {currentUser ? 'পোর্টালে ফিরে যান' : 'সম্পূর্ণ কপি দেখতে লগইন করুন'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border-2 border-rose-400 shadow-md overflow-hidden">
            <div className="bg-rose-700 text-white px-5 py-4 flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <div className="font-extrabold text-sm sm:text-base">
                  {language === 'bn'
                    ? 'সতর্কতা: যাচাইকৃত জেনফর্ম পাওয়া যায়নি (UNVERIFIED)'
                    : 'Alert: Official Genform Record Not Found'}
                </div>
                <div className="text-[11px] text-rose-100">
                  {language === 'bn'
                    ? 'প্রদত্ত ক্রমিক নম্বর বা QR লিংকের সাথে সক্রিয় অফিসিয়াল জেনফর্ম রেজিস্ট্রির কোনো নথি মেলেনি।'
                    : 'No active Form BN-238 document matched the scanned QR link or serial number.'}
                </div>
              </div>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-950 space-y-1">
                <div>
                  <strong>অনুসন্ধানকৃত ক্রমিক নং:</strong>{' '}
                  <span className="font-mono font-bold">
                    {lookupQuery.serial || lookupQuery.id || 'নির্দিষ্ট করা হয়নি'}
                  </span>
                </div>
                {lookupQuery.year && (
                  <div>
                    <strong>বাৎসরিক চক্র:</strong>{' '}
                    <span className="font-mono">{toBengaliDigits(lookupQuery.year)}</span>
                  </div>
                )}
              </div>
              <p className="text-slate-600 leading-relaxed">
                সম্ভাব্য কারণ: জেনফর্মটি এখনো জারি হয়নি, অ্যাডমিন কর্তৃক বাতিল/মুছে ফেলা হয়েছে, অথবা QR/ক্রমিক নম্বরটি সঠিক নয়।
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
