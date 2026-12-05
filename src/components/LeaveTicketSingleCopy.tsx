import React from 'react';
import { LeaveTicketDocument } from '../types/navy';

interface LeaveTicketSingleCopyProps {
  ticket: LeaveTicketDocument;
  copyNumber?: 1 | 2;
}

/**
 * LeaveTicketSingleCopy:
 * Exact 1-to-1 visual replication of Bangladesh Navy Leave Ticket (এফ(এনএল)-২২ / ছুটির ছাড়পত্র)
 * from Leave_Ticket_ce77e53c.pdf.
 */
export const LeaveTicketSingleCopy: React.FC<LeaveTicketSingleCopyProps> = ({
  ticket,
}) => {
  const isMorning = ticket.timeType === 'সকাল';

  return (
    <div className="leave-ticket-copy w-full bg-white text-black font-serif text-[11px] leading-relaxed flex flex-col justify-between box-border select-text h-full px-5 py-3">
      {/* 1. Top Right Reference */}
      <div className="w-full flex justify-end">
        <span className="font-serif font-bold text-xs tracking-tight">
          {ticket.formRefBn || 'এফ(এনএল)-২২'}
        </span>
      </div>

      {/* 2. Centered Header */}
      <div className="text-center space-y-0.5">
        <h2 className="text-base font-extrabold tracking-wide font-serif text-black">
          বাংলাদেশ নৌবাহিনী
        </h2>
        <h3 className="text-sm font-bold tracking-tight font-serif text-black">
          ছুটির ছাড়পত্র
        </h3>
        <div className="text-xs font-bold pt-0.5 flex items-center justify-center gap-1.5">
          <span>বাঃ নৌঃ জাঃ</span>
          <span className="border-b border-dotted border-black px-3 font-semibold">
            {ticket.shipOrBaseBn?.replace('বাঃ নৌঃ জাঃ', '').trim() || 'নির্ভীক'}
          </span>
        </div>
      </div>

      {/* 3. Body Text with Fillable Underlines */}
      <div className="space-y-1.5 pt-1 text-[11.5px] leading-relaxed text-black">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span>নাম</span>
          <span className="border-b border-dotted border-black flex-1 font-bold px-1 min-w-[140px]">
            {ticket.applicantNameBn}
          </span>
          <span>সরকারী সংখ্যা</span>
          <span className="border-b border-dotted border-black flex-1 tabular-nums font-bold px-1 min-w-[100px]">
            {ticket.applicantPNo}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span>পদবি</span>
          <span className="border-b border-dotted border-black font-semibold px-1 min-w-[120px]">
            {ticket.rankBn}
          </span>
          <span>কে ব্যক্তিগত কাজের জন্য</span>
          <span className="inline-flex items-center gap-1 font-bold">
            <span className={isMorning ? 'font-bold' : 'line-through text-slate-500'}>সকাল</span>
            <span>/</span>
            <span className={!isMorning ? 'font-bold' : 'line-through text-slate-500'}>বিকাল</span>
          </span>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-1">
          <span className="border-b border-dotted border-black font-bold px-1">
            {ticket.startDate}
          </span>
          <span>হতে</span>
          <span className="border-b border-dotted border-black font-bold px-1">
            {ticket.endDate}
          </span>
          <span>পর্যন্ত ছুটি দেওয়া হইল যাহাকে উক্ত দিন অথবা তার পূর্বে তাহার কর্মস্থল</span>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span>বাঃ নৌঃ জাঃ</span>
          <span className="border-b border-dotted border-black font-semibold px-2 min-w-[100px]">
            {ticket.shipOrBaseBn?.replace('বাঃ নৌঃ জাঃ', '').trim() || 'নির্ভীক'}
          </span>
          <span>তে ফেরত আসিতে হইবে। তার বয়স ও</span>
        </div>

        <div>
          <span>শারীরিক বর্ণনা পার্শ্বে বর্ণিত হইল।</span>
        </div>
      </div>

      {/* 4. Middle Section: Physical Description Table (Left) + Leave Summary (Right) */}
      <div className="grid grid-cols-12 gap-4 items-center pt-2">
        {/* Left Side: Box Table */}
        <div className="col-span-5">
          <table className="w-full border-collapse border border-black text-[10.5px]">
            <tbody>
              <tr>
                <td className="border border-black px-2 py-1 font-semibold w-16">বয়স</td>
                <td className="border border-black px-2 py-1 font-medium">{ticket.age || '২৯'} বছর</td>
              </tr>
              <tr>
                <td colSpan={2} className="border border-black px-2 py-0.5 text-center font-semibold bg-slate-50/50">
                  উচ্চতা
                </td>
              </tr>
              <tr>
                <td className="border border-black px-2 py-1 font-medium text-center">
                  ফুট {ticket.heightFeet || '৫'}
                </td>
                <td className="border border-black px-2 py-1 font-medium text-center">
                  ইঞ্চি {ticket.heightInches || '৬'}
                </td>
              </tr>
              <tr>
                <td className="border border-black px-2 py-1 font-semibold">জাতি</td>
                <td className="border border-black px-2 py-1 font-medium">{ticket.ethnicity || 'ইসলাম'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Right Side: Leave Summary & Report On */}
        <div className="col-span-7 flex flex-col justify-center space-y-1 pl-2">
          <div className="text-sm font-bold text-black font-serif">
            {ticket.leaveDays} দিন {ticket.leaveTypeBn || 'সুবিধাজনক ছুটি'}
          </div>
          <div className="text-[11px] font-semibold text-black">
            সাধারণ তথ্য নং-{ticket.genformSlNo} তারিখ: {ticket.genformDate}
          </div>
          <div className="text-[11.5px] font-bold text-red-600 font-serif">
            Report On{' '}
            <span className="border-b border-dotted border-red-600 pb-0.5 ml-1">
              {ticket.timeType || 'সকাল'} {ticket.reportOnDate}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Signatory Block */}
      <div className="flex flex-col items-start pt-2 pl-4 space-y-0.5">
        {/* Signature graphic / uploaded signature */}
        <div className="h-7 flex items-center mb-0.5">
          {ticket.signatureImageUrl ? (
            <img
              src={ticket.signatureImageUrl}
              alt="Signature"
              className="max-h-7 max-w-[120px] object-contain filter contrast-125"
            />
          ) : (
            <svg className="w-20 h-6 text-black" viewBox="0 0 100 35">
              <path
                d="M10,22 Q25,5 45,18 T75,8 Q90,20 75,28 T35,24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
          )}
        </div>

        <div className="font-semibold text-[11px] text-black">
          {ticket.signatoryRole || 'কমান্ডিং অফিসারের দস্তখত'}
        </div>

        <div className="w-full max-w-[280px] space-y-0.5 pt-0.5 text-[10.5px]">
          <div className="flex items-baseline gap-1">
            <span className="w-10 shrink-0">নাম</span>
            <span className="border-b border-dotted border-black flex-1 font-bold px-1">
              {ticket.signatoryName || 'মোঃ শরিফুল হক খান'}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="w-10 shrink-0">পদবি</span>
            <span className="border-b border-dotted border-black flex-1 font-semibold px-1">
              {ticket.signatoryRank || 'ক্যাপ্টেন বিএন'}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="w-10 shrink-0">তারিখ</span>
            <span className="border-b border-dotted border-black flex-1 tabular-nums font-medium px-1">
              {ticket.signDate}
            </span>
          </div>
        </div>
      </div>

      {/* 6. Bottom Notice */}
      <div className="text-center pt-2 pb-1 border-t border-slate-200 mt-1">
        <p className="text-[10px] text-slate-800 font-serif italic">
          (ছুটি শেষে যোগদানের সময় এই টিকিট রেগুলেটিং অফিসে হস্তান্তর করিতে হইবে)
        </p>
      </div>
    </div>
  );
};
