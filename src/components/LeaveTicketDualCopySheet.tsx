import React from 'react';
import { LeaveTicketDocument } from '../types/navy';
import { LeaveTicketSingleCopy } from './LeaveTicketSingleCopy';
import { Scissors } from 'lucide-react';

interface LeaveTicketDualCopySheetProps {
  ticket: LeaveTicketDocument;
  isLastPage?: boolean;
}

/**
 * LeaveTicketDualCopySheet:
 * Renders exactly 2 identical copies of Bangladesh Navy Leave Ticket (এফ(এনএল)-২২ / ছুটির ছাড়পত্র)
 * on 1 portrait page (8.5in x 13.5in, Legal size) with center cutting line.
 */
export const LeaveTicketDualCopySheet: React.FC<LeaveTicketDualCopySheetProps> = ({
  ticket,
  isLastPage = false,
}) => {
  return (
    <div
      className={`leave-ticket-page-sheet genform-page-sheet bg-white text-black font-serif box-border mx-auto ${
        isLastPage ? 'print:break-after-avoid' : 'print:break-after-page'
      }`}
      style={{
        width: '7.5in',
        minHeight: '12.5in',
        maxHeight: '12.5in',
        padding: '0',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        pageBreakAfter: isLastPage ? 'auto' : 'always',
        breakAfter: isLastPage ? 'auto' : 'page',
      }}
    >
      {/* Top Copy (Copy 1) */}
      <div
        style={{ height: '5.8in', maxHeight: '5.8in', overflow: 'hidden' }}
        className="flex flex-col justify-start border border-black/30 p-2"
      >
        <LeaveTicketSingleCopy ticket={ticket} copyNumber={1} />
      </div>

      {/* Divider / Cutting line between Copy 1 and Copy 2 */}
      <div
        className="w-full flex items-center justify-between text-slate-500 tabular-nums text-[9px] select-none my-0.5 shrink-0"
        style={{ height: '0.4in' }}
      >
        <div className="flex-1 flex items-center gap-1.5">
          <Scissors className="w-3.5 h-3.5 text-slate-600 shrink-0 transform -rotate-90" />
          <div className="flex-1 border-b border-dashed border-slate-400"></div>
        </div>
        <div className="px-2.5 py-0.5 bg-slate-50 border border-dashed border-slate-300 rounded text-center shrink-0 text-[9px] font-sans font-medium text-slate-600">
          ✂️ কাটার স্থান / Cut Here for Separate Leave Tickets ✂️
        </div>
        <div className="flex-1 flex items-center gap-1.5">
          <div className="flex-1 border-b border-dashed border-slate-400"></div>
          <Scissors className="w-3.5 h-3.5 text-slate-600 shrink-0 transform rotate-90" />
        </div>
      </div>

      {/* Bottom Copy (Copy 2 - Identical) */}
      <div
        style={{ height: '5.8in', maxHeight: '5.8in', overflow: 'hidden' }}
        className="flex flex-col justify-start border border-black/30 p-2"
      >
        <LeaveTicketSingleCopy ticket={ticket} copyNumber={2} />
      </div>
    </div>
  );
};
