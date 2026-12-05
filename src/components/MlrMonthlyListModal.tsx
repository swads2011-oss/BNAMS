import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Application,
  MonthlyMlrSheetRecord,
  OfficialGenformDocument,
  StateEditHistoryEntry,
  UserRoleProfile,
} from '../types/navy';
import {
  MlrMemberRow,
  MlrPeriodEntry,
  MONTH_SHORT_EN,
  MONTH_FULL_BN,
  buildMonthlyMlrRows,
  calculateInclusiveDays,
  formatDotDateShort,
} from '../utils/mlrHelper';
import { formatDateDMY } from '../utils/dateHelper';
import {
  Printer,
  Download,
  Plus,
  Trash2,
  RotateCcw,
  X,
  FileSpreadsheet,
  CheckSquare,
  CheckCircle2,
  Save,
  Lock,
  CalendarCheck,
  AlertTriangle,
  Edit3,
  ShieldAlert,
} from 'lucide-react';
import { BulkMlrGenformModal } from './BulkMlrGenformModal';

interface MlrMonthlyListModalProps {
  accounts: UserRoleProfile[];
  genforms: OfficialGenformDocument[];
  applications: Application[];
  currentUser?: UserRoleProfile;
  mlrSheets?: MonthlyMlrSheetRecord[];
  onSaveMlrSheet?: (sheet: MonthlyMlrSheetRecord) => Promise<boolean> | void;
  onDeleteMlrSheet?: (sheetId: string) => Promise<boolean> | void;
  onIssueMlrGenforms?: (newGenforms: OfficialGenformDocument[]) => void;
  onClose: () => void;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const parseNumericDays = (val: string): number => {
  if (!val || val.trim() === '-' || val.trim() === '') return 0;
  const normalized = val.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const match = normalized.match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) || 0 : 0;
};

export const MlrMonthlyListModal: React.FC<MlrMonthlyListModalProps> = ({
  accounts,
  genforms,
  applications,
  currentUser,
  mlrSheets = [],
  onSaveMlrSheet,
  onDeleteMlrSheet,
  onIssueMlrGenforms,
  onClose,
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [rankFilter, setRankFilter] = useState<'all' | 'officer' | 'sailor'>('all');
  const [onlyEligible, setOnlyEligible] = useState<boolean>(true);
  const [divisionTitle, setDivisionTitle] = useState<string>('COMSWADS STAFF DIVISION');
  const [reportDate, setReportDate] = useState<string>(formatDateDMY(new Date()));
  const [isBulkManagerOpen, setIsBulkManagerOpen] = useState<boolean>(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState<boolean>(false);
  const [isSavingSheet, setIsSavingSheet] = useState<boolean>(false);
  const [statusBannerMsg, setStatusBannerMsg] = useState<string | null>(null);
  const [adminEditContext, setAdminEditContext] = useState<{ sheetId: string; reason: string } | null>(null);
  const [isAdminReasonModalOpen, setIsAdminReasonModalOpen] = useState<boolean>(false);
  const [adminReasonInput, setAdminReasonInput] = useState<string>('');
  const [adminReasonError, setAdminReasonError] = useState<string>('');
  const [confirmSaveReason, setConfirmSaveReason] = useState<string>('');
  const [confirmSaveReasonError, setConfirmSaveReasonError] = useState<string>('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState<boolean>(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.pNo === 'admin';
  const isRegulatingOffice = currentUser?.role === 'regulating_office';
  const isApplicantUser =
    currentUser?.role === 'applicant_officer' || currentUser?.role === 'applicant_sailor';

  const canViewAllAndPrepareMlr = Boolean(currentUser) && (isRegulatingOffice || isAdmin);
  const canAccessMlrModal = canViewAllAndPrepareMlr || isApplicantUser;

  const canManageMlr =
    Boolean(onIssueMlrGenforms) && canViewAllAndPrepareMlr;

  const canEditAndApproveMlr = canViewAllAndPrepareMlr;

  const scopeRowsForUser = (rawRows: MlrMemberRow[]): MlrMemberRow[] => {
    if (canViewAllAndPrepareMlr) return rawRows;
    if (isApplicantUser && currentUser?.pNo) {
      const myPNo = currentUser.pNo.trim().toLowerCase();
      return rawRows.filter((r) => (r.pNo || '').trim().toLowerCase() === myPNo);
    }
    return [];
  };

  const sheetId = `mlr_${selectedYear}_${String(selectedMonth).padStart(2, '0')}_${rankFilter}`;
  const savedCloudSheet = canViewAllAndPrepareMlr
    ? mlrSheets.find((s) => s.id === sheetId)
    : mlrSheets.find(
        (s) =>
          s.month === selectedMonth &&
          s.year === selectedYear &&
          (s.rankFilter === 'all' || s.rankFilter === currentUser?.type)
      );
  const isSheetApproved = savedCloudSheet?.approvalStatus === 'approved';

  // Monthly preparation & saving is allowed only from 1st to 10th of the following month (Admin may override with reason)
  const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
  const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
  const isInPrepWindow =
    now.getFullYear() === nextYear &&
    now.getMonth() + 1 === nextMonth &&
    now.getDate() >= 1 &&
    now.getDate() <= 10;

  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isFutureMonth =
    selectedYear > now.getFullYear() ||
    (selectedYear === now.getFullYear() && selectedMonth > now.getMonth() + 1);
  const isCurrentOngoingMonth =
    selectedYear === now.getFullYear() && selectedMonth === now.getMonth() + 1;

  const isAdminEditingActive = isAdmin && adminEditContext?.sheetId === sheetId;
  const canPrepareCurrently = canEditAndApproveMlr && (isInPrepWindow || isAdmin);
  const isEditable = isSheetApproved
    ? isAdminEditingActive
    : canPrepareCurrently;

  const liveDataSignature = `${todayKey}||${genforms
    .map((g) => `${g.id}:${g.genformSlNo}:${g.signDate}:${g.mlrStatus || ''}:${g.mlrEffectiveDate || ''}`)
    .join('|')}||${applications
    .map((a) => `${a.id}:${a.status}:${a.details.startDate || ''}:${a.details.endDate || ''}`)
    .join('|')}||${accounts
    .map((a) => `${a.pNo}:${a.residenceType || ''}:${a.dutyPostingType || ''}:${a.serviceStatus || ''}`)
    .join('|')}`;

  const storageKey = `bn_mlr_list_v4_${selectedYear}_${selectedMonth}_${rankFilter}_${onlyEligible ? 'elig' : 'all'}`;

  const [rows, setRows] = useState<MlrMemberRow[]>(() => {
    if (savedCloudSheet && Array.isArray(savedCloudSheet.rows)) {
      return scopeRowsForUser(savedCloudSheet.rows);
    }
    if (canViewAllAndPrepareMlr) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.signature === liveDataSignature && Array.isArray(parsed.rows)) {
            return parsed.rows;
          }
        } catch {
          // fallback
        }
      }
    }
    return scopeRowsForUser(
      buildMonthlyMlrRows(
        accounts,
        genforms,
        applications,
        selectedMonth,
        selectedYear,
        rankFilter,
        onlyEligible
      )
    );
  });

  useEffect(() => {
    if (!canAccessMlrModal) return;
    document.body.classList.add('mlr-sheet-modal-open');
    return () => {
      document.body.classList.remove('mlr-sheet-modal-open');
    };
  }, [canAccessMlrModal]);

  // Re-load saved cloud sheet, local draft, or auto-built rows when month/year/filter or underlying data changes
  useEffect(() => {
    if (!canAccessMlrModal) {
      setRows([]);
      return;
    }
    if (savedCloudSheet && Array.isArray(savedCloudSheet.rows)) {
      setRows(scopeRowsForUser(savedCloudSheet.rows));
      if (savedCloudSheet.divisionTitle) setDivisionTitle(savedCloudSheet.divisionTitle);
      if (savedCloudSheet.reportDate) setReportDate(savedCloudSheet.reportDate);
      return;
    }
    if (canViewAllAndPrepareMlr) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.signature === liveDataSignature && Array.isArray(parsed.rows)) {
            setRows(parsed.rows);
            return;
          }
        } catch {
          // fallback
        }
      }
    }
    setRows(
      scopeRowsForUser(
        buildMonthlyMlrRows(
          accounts,
          genforms,
          applications,
          selectedMonth,
          selectedYear,
          rankFilter,
          onlyEligible
        )
      )
    );
  }, [canAccessMlrModal, canViewAllAndPrepareMlr, isApplicantUser, currentUser?.pNo, savedCloudSheet, storageKey, liveDataSignature, accounts, genforms, applications, selectedMonth, selectedYear, rankFilter, onlyEligible]);

  // Persist local edits for this month/year along with current Genform signature
  useEffect(() => {
    if (!isEditable || !canViewAllAndPrepareMlr) return;
    localStorage.setItem(storageKey, JSON.stringify({ signature: liveDataSignature, rows }));
  }, [isEditable, canViewAllAndPrepareMlr, storageKey, liveDataSignature, rows]);

  const handleRecalculateAuto = () => {
    if (!isEditable) return;
    const fresh = buildMonthlyMlrRows(
      accounts,
      genforms,
      applications,
      selectedMonth,
      selectedYear,
      rankFilter,
      onlyEligible
    );
    setRows(fresh);
  };

  const triggerStatusMessage = (msg: string) => {
    setStatusBannerMsg(msg);
    setTimeout(() => setStatusBannerMsg(null), 4000);
  };

  const buildSheetPayload = (
    status: 'draft' | 'approved',
    adminReason?: string
  ): MonthlyMlrSheetRecord => {
    const existingHistory: StateEditHistoryEntry[] = Array.isArray(savedCloudSheet?.editHistory)
      ? savedCloudSheet.editHistory
      : [];
    const trimmedReason = adminReason?.trim();
    const nextHistory =
      trimmedReason && isAdmin
        ? [
            {
              id: `mlr_edit_${Date.now()}`,
              editedByName: currentUser?.nameBn || 'সিস্টেম অ্যাডমিন',
              editedByPNo: currentUser?.pNo || 'admin',
              editedByRank: currentUser?.rankBn || currentUser?.rank || 'Admin',
              reason: trimmedReason,
              editedAt: new Date().toISOString(),
              actionType: 'edit' as const,
            },
            ...existingHistory,
          ]
        : existingHistory;

    return {
      id: sheetId,
      month: selectedMonth,
      year: selectedYear,
      rankFilter,
      divisionTitle,
      reportDate,
      rows,
      approvalStatus: status,
      approvedByName:
        status === 'approved'
          ? currentUser?.nameBn || savedCloudSheet?.approvedByName || 'নৌ কর্তৃপক্ষ'
          : undefined,
      approvedByRank:
        status === 'approved'
          ? currentUser?.rankBn || currentUser?.rank || savedCloudSheet?.approvedByRank || ''
          : undefined,
      approvedByPNo:
        status === 'approved'
          ? currentUser?.pNo || savedCloudSheet?.approvedByPNo || ''
          : undefined,
      approvedAt:
        status === 'approved'
          ? savedCloudSheet?.approvedAt || formatDateDMY(new Date())
          : undefined,
      updatedByName: currentUser?.nameBn || '',
      updatedAt: new Date().toISOString(),
      ...(nextHistory.length > 0 ? { editHistory: nextHistory } : {}),
      ...(trimmedReason && isAdmin
        ? { lastEditReason: trimmedReason }
        : savedCloudSheet?.lastEditReason
        ? { lastEditReason: savedCloudSheet.lastEditReason }
        : {}),
    };
  };

  const openSaveConfirmation = () => {
    const activeReason = adminEditContext?.sheetId === sheetId ? adminEditContext.reason : '';
    setConfirmSaveReason(activeReason);
    setConfirmSaveReasonError('');
    setConfirmSaveOpen(true);
  };

  const handleConfirmSaveSheet = async () => {
    if (!onSaveMlrSheet || !canEditAndApproveMlr) return;
    if (!isAdmin && (!isInPrepWindow || isSheetApproved)) return;

    const needsAdminReason = isAdmin && Boolean(savedCloudSheet || isAdminEditingActive);
    const finalReason = (confirmSaveReason || adminEditContext?.reason || '').trim();
    if (needsAdminReason && finalReason.length < 3) {
      setConfirmSaveReasonError('সংরক্ষিত তালিকা সংশোধন করে সংরক্ষণ করতে অ্যাডমিন এডিটের কারণ (কমপক্ষে ৩ অক্ষর) উল্লেখ করুন।');
      return;
    }

    setIsSavingSheet(true);
    try {
      await onSaveMlrSheet(buildSheetPayload('approved', needsAdminReason ? finalReason : undefined));
      triggerStatusMessage(
        `${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear}-এর MLR, TJRA ও LRA তালিকা চূড়ান্তভাবে সংরক্ষিত হয়েছে।`
      );
      setConfirmSaveOpen(false);
      setAdminEditContext(null);
      setConfirmSaveReason('');
      setConfirmSaveReasonError('');
    } finally {
      setIsSavingSheet(false);
    }
  };

  const handleStartAdminEdit = () => {
    setAdminReasonInput('');
    setAdminReasonError('');
    setIsAdminReasonModalOpen(true);
  };

  const handleConfirmAdminReasonUnlock = () => {
    if (adminReasonInput.trim().length < 3) {
      setAdminReasonError('সম্পাদনার জন্য অনুগ্রহ করে সুনির্দিষ্ট কারণ (কমপক্ষে ৩ অক্ষর) লিখুন।');
      return;
    }
    setAdminEditContext({ sheetId, reason: adminReasonInput.trim() });
    setIsAdminReasonModalOpen(false);
    triggerStatusMessage(
      `অ্যাডমিন সম্পাদনা মোড সক্রিয় হয়েছে (কারণ: ${adminReasonInput.trim()})। পরিবর্তন শেষে "সংরক্ষণ করুন" ক্লিক করুন।`
    );
  };

  const handleConfirmDeleteSheet = async () => {
    if (!isAdmin || !savedCloudSheet || !onDeleteMlrSheet) return;
    setIsSavingSheet(true);
    try {
      await onDeleteMlrSheet(savedCloudSheet.id);
      setIsDeleteConfirmOpen(false);
      setAdminEditContext(null);
      triggerStatusMessage(
        `${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear}-এর সংরক্ষিত তালিকা ডাটাবেজ থেকে মুছে ফেলা হয়েছে।`
      );
    } finally {
      setIsSavingSheet(false);
    }
  };

  const sortedSavedSheets = [...mlrSheets].sort((a, b) =>
    b.year !== a.year ? b.year - a.year : b.month - a.month
  );

  const monthHeaderCode = `${MONTH_SHORT_EN[selectedMonth - 1]} ${String(selectedYear).slice(-2)}`;
  const sheetHeadline = `MLR, TJRA &LRA LIST FOR THE MONTH OF ${monthHeaderCode}`;

  const updateRowField = (rowId: string, field: keyof MlrMemberRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  };

  const updatePeriodField = (
    rowId: string,
    periodId: string,
    field: keyof MlrPeriodEntry,
    value: string | number
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const updatedPeriods = r.periods.map((p) => {
          if (p.id !== periodId) return p;
          const next = { ...p, [field]: value };
          if (field === 'fromAm' || field === 'toPm') {
            const calc = calculateInclusiveDays(next.fromAm, next.toPm);
            if (calc > 0) next.days = calc;
          }
          return next;
        });
        return { ...r, periods: updatedPeriods };
      })
    );
  };

  const addPeriodToRow = (rowId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const newP: MlrPeriodEntry = {
          id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          gxsNoDate: `3736 Dt 16.${String(selectedMonth).padStart(2, '0')}.${String(selectedYear).slice(-2)}`,
          fromAm: formatDotDateShort(new Date(selectedYear, selectedMonth - 1, 16)),
          toPm: formatDotDateShort(new Date(selectedYear, selectedMonth, 0)),
          days: Math.max(0, new Date(selectedYear, selectedMonth, 0).getDate() - 15),
        };
        return { ...r, periods: [...r.periods, newP] };
      })
    );
  };

  const removePeriodFromRow = (rowId: string, periodId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        if (r.periods.length <= 1) return r;
        return { ...r, periods: r.periods.filter((p) => p.id !== periodId) };
      })
    );
  };

  const handleAddManualMember = () => {
    const mStr = String(selectedMonth).padStart(2, '0');
    const yShort = String(selectedYear).slice(-2);
    const totalMonthDays = new Date(selectedYear, selectedMonth, 0).getDate();
    const newRow: MlrMemberRow = {
      id: `mlr_manual_${Date.now()}`,
      pNo: '20160011',
      name: 'New Member',
      rank: 'LS',
      type: 'sailor',
      periods: [
        {
          id: `p_${Date.now()}_1`,
          gxsNoDate: `3108 Dt 01.${mStr}.${yShort}`,
          fromAm: `01.${mStr}.${yShort}`,
          toPm: `14.${mStr}.${yShort}`,
          days: 14,
        },
        {
          id: `p_${Date.now()}_2`,
          gxsNoDate: `3736 Dt 16.${mStr}.${yShort}`,
          fromAm: `16.${mStr}.${yShort}`,
          toPm: `${String(totalMonthDays).padStart(2, '0')}.${mStr}.${yShort}`,
          days: Math.max(1, totalMonthDays - 15),
        },
      ],
      totalLeave: '-',
      tjraGxsNoDate: '-',
      tjraFromAm: '-',
      tjraToPm: '-',
      tjraStation: '-',
      tjraDays: '-',
      lraDays: '-',
      remarks: '-',
    };
    setRows((prev) => [...prev, newRow]);
  };

  const handleDeleteMember = (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  };

  const getTotalDays = (row: MlrMemberRow) =>
    row.periods.reduce((sum, p) => sum + (Number(p.days) || 0), 0);

  const visibleRows = scopeRowsForUser(rows);

  /**
   * Builds exact A4 Landscape printable HTML matching MLR_LIST-_SEP-2026-_262ce8b1.pdf
   */
  const buildMlrStandaloneHtml = () => {
    const bodyRowsHtml =
      visibleRows.length === 0
        ? `<tr><td colspan="17" style="text-align:center;padding:18px;">No MLR eligible members found for ${escapeHtml(monthHeaderCode)}.</td></tr>`
        : visibleRows
            .map((row, idx) => {
              const span = Math.max(1, row.periods.length);
              const totalDays = getTotalDays(row);
              const totalDaysLabel = totalDays > 0 ? `${String(totalDays).padStart(2, '0')} Days` : '-';

              return row.periods
                .map((period, pIdx) => {
                  const daysLabel =
                    period.days > 0 ? `${String(period.days).padStart(2, '0')} Days` : '-';
                  if (pIdx === 0) {
                    return `<tr>
                      <td rowspan="${span}" style="text-align:center;">${idx + 1}.</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.pNo)}</td>
                      <td rowspan="${span}" style="text-align:left;">${escapeHtml(row.name)}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.rank)}</td>
                      <td style="text-align:center;">${escapeHtml(period.gxsNoDate)}</td>
                      <td style="text-align:center;">${escapeHtml(period.fromAm)}</td>
                      <td style="text-align:center;">${escapeHtml(period.toPm)}</td>
                      <td style="text-align:center;">${escapeHtml(daysLabel)}</td>
                      <td rowspan="${span}" style="text-align:center;font-weight:bold;">${escapeHtml(totalDaysLabel)}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.totalLeave || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.tjraGxsNoDate || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.tjraFromAm || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.tjraToPm || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.tjraStation || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.tjraDays || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.lraDays || '-')}</td>
                      <td rowspan="${span}" style="text-align:center;">${escapeHtml(row.remarks || '-')}</td>
                    </tr>`;
                  }
                  return `<tr>
                    <td style="text-align:center;">${escapeHtml(period.gxsNoDate)}</td>
                    <td style="text-align:center;">${escapeHtml(period.fromAm)}</td>
                    <td style="text-align:center;">${escapeHtml(period.toPm)}</td>
                    <td style="text-align:center;">${escapeHtml(daysLabel)}</td>
                  </tr>`;
                })
                .join('');
            })
            .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(sheetHeadline)}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 10mm 8mm 14mm 8mm;
      @bottom-center {
        content: counter(page);
        font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif;
        font-size: 10px;
      }
    }
    * { box-sizing: border-box; }
    body, table, th, td, p, div, span {
      font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif;
    }
    body {
      color: #000;
      background: #fff;
      margin: 0;
      padding: 0;
      font-size: 10px;
      line-height: 1.25;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-header {
      text-align: center;
      margin-bottom: 10px;
    }
    .doc-header h1 {
      margin: 0;
      font-size: 12px;
      font-weight: bold;
      text-decoration: underline;
    }
    .doc-header h2 {
      margin: 2px 0 0;
      font-size: 11.5px;
      font-weight: bold;
      text-decoration: underline;
    }
    .doc-header p {
      margin: 2px 0 0;
      font-size: 11.5px;
      font-weight: bold;
      text-decoration: underline;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    th, td {
      border: 1px solid #000;
      padding: 3px 4px;
      font-size: 9.5px;
      vertical-align: middle;
    }
    th {
      font-weight: bold;
      text-align: center;
      background: #fff;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>${escapeHtml(sheetHeadline)}</h1>
    <h2>${escapeHtml(divisionTitle)}</h2>
    <p>DATE: ${escapeHtml(reportDate)}</p>
  </div>

  <table>
    <thead>
      <tr>
        <th rowspan="2" style="width:26px;">Ser</th>
        <th rowspan="2" style="width:54px;">O No</th>
        <th rowspan="2" style="width:92px;">Name</th>
        <th rowspan="2" style="width:68px;">Rank</th>
        <th rowspan="2" style="width:72px;">GXS No &amp;<br/>Date</th>
        <th rowspan="2" style="width:52px;">From<br/>AM</th>
        <th rowspan="2" style="width:52px;">To<br/>PM</th>
        <th rowspan="2" style="width:48px;">Days</th>
        <th rowspan="2" style="width:48px;">Total<br/>Days</th>
        <th colspan="7">TJRA/ LRA</th>
        <th rowspan="2" style="width:54px;">Rmks</th>
      </tr>
      <tr>
        <th style="width:48px;">Total<br/>Leave</th>
        <th style="width:66px;">GXS, No &amp;<br/>Date</th>
        <th style="width:52px;">From<br/>AM</th>
        <th style="width:52px;">To<br/>PM</th>
        <th style="width:56px;">Station</th>
        <th style="width:36px;">TJRA<br/>Days</th>
        <th style="width:36px;">LRA<br/>Days</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRowsHtml}
    </tbody>
  </table>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    const html = buildMlrStandaloneHtml();
    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 1500);
        }, 300);
        return;
      }
    } catch {
      // Fallback
    }
    window.print();
  };

  const handleDownloadHtml = () => {
    const html = buildMlrStandaloneHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MLR_LIST_${MONTH_SHORT_EN[selectedMonth - 1]}_${selectedYear}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canAccessMlrModal) {
    return null;
  }

  const totalMlrDaysSum = visibleRows.reduce((sum, r) => sum + getTotalDays(r), 0);
  const totalTjraDaysSum = visibleRows.reduce((sum, r) => sum + parseNumericDays(r.tjraDays), 0);
  const totalLraDaysSum = visibleRows.reduce((sum, r) => sum + parseNumericDays(r.lraDays), 0);

  const modalContent = (
    <div
      id="mlr-sheet-portal"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white"
    >
      <div className="mlr-sheet-dialog bg-white rounded-xl shadow-2xl border border-slate-300 max-w-[1380px] w-full max-h-[95vh] flex flex-col overflow-hidden print:max-w-none print:max-h-none print:border-none print:shadow-none print:rounded-none">
        {/* Top Toolbar (Hidden in print) */}
        <div className="no-print px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-amber-300 flex items-center gap-2">
                <span>মাসিক রসদ ভাতা (MLR, TJRA &amp; LRA LIST) · A4 Landscape PDF</span>
                {isSheetApproved ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-extrabold">
                    অনুমোদিত ✓
                  </span>
                ) : savedCloudSheet ? (
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                    সংরক্ষিত খসড়া
                  </span>
                ) : null}
              </h3>
              <p className="text-[11px] text-slate-300">
                বাহিরে বসবাসকারী (নাবিক ও জাহাজস্থ কর্মকর্তা) অনুযায়ী মাসিক MLR, TJRA ও LRA দিনসংখ্যা এন্ট্রি, মাসিক অনুমোদন ও PDF এক্সপোর্ট
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageMlr && (
              <button
                type="button"
                onClick={() => setIsBulkManagerOpen(true)}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
                title="জাহাজ/ঘাঁটির বাহিরে বসবাসকারী সকলকে একত্রে বা টিক মার্ক দিয়ে MLR মঞ্জুর/বাতিল জেনফর্ম জারি করুন"
              >
                <CheckSquare className="w-3.5 h-3.5 text-amber-300" />
                MLR মঞ্জুর / বাতিল
              </button>
            )}
            {isEditable && (
              <>
                <button
                  type="button"
                  onClick={handleRecalculateAuto}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                  title="জেনফর্ম ও স্টেট অনুযায়ী স্বয়ংক্রিয়ভাবে পুনরায় হিসাব করুন"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  অটো রিফ্রেশ
                </button>
                <button
                  type="button"
                  onClick={handleAddManualMember}
                  className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  সদস্য যোগ
                </button>
              </>
            )}
            {canEditAndApproveMlr && onSaveMlrSheet && isEditable && (
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={openSaveConfirmation}
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs rounded-lg shadow flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ করুন
              </button>
            )}
            {isAdmin && onSaveMlrSheet && isSheetApproved && !isAdminEditingActive && (
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={handleStartAdminEdit}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                এডিট করুন (কারণ সহ)
              </button>
            )}
            {isAdmin && savedCloudSheet && onDeleteMlrSheet && (
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                মুছে ফেলুন
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF / প্রিন্ট
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              HTML
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 bg-rose-800 hover:bg-rose-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              বন্ধ
            </button>
          </div>
        </div>

        {/* Saved & Approved Monthly Sheets Database Selector (Regulating Office & Admin Only) */}
        {canViewAllAndPrepareMlr && sortedSavedSheets.length > 0 && (
          <div className="no-print px-5 py-2 bg-slate-800 text-slate-100 border-b border-slate-700 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-bold text-amber-300 flex items-center gap-1 shrink-0">
              <CalendarCheck className="w-3.5 h-3.5" />
              সংরক্ষিত ও অনুমোদিত মাসিক তালিকা:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {sortedSavedSheets.map((sheet) => {
                const isActive = sheet.id === sheetId;
                const rankLabel =
                  sheet.rankFilter === 'officer'
                    ? 'কর্মকর্তা'
                    : sheet.rankFilter === 'sailor'
                    ? 'নাবিক'
                    : 'সকল';
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(sheet.month);
                      setSelectedYear(sheet.year);
                      setRankFilter(sheet.rankFilter);
                    }}
                    className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                        : sheet.approvalStatus === 'approved'
                        ? 'bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200 border-emerald-700'
                        : 'bg-slate-900 hover:bg-slate-700 text-slate-200 border-slate-600'
                    }`}
                  >
                    <span>
                      {MONTH_FULL_BN[sheet.month - 1]} {sheet.year} ({rankLabel})
                    </span>
                    <span
                      className={`text-[9px] px-1 rounded font-bold ${
                        sheet.approvalStatus === 'approved'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-amber-500/30 text-amber-200'
                      }`}
                    >
                      {sheet.approvalStatus === 'approved' ? 'অনুমোদিত ✓' : 'খসড়া'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Approval / Prep Window / Read-Only / Feedback / Admin History Banner */}
        {(statusBannerMsg ||
          isSheetApproved ||
          !canEditAndApproveMlr ||
          !isInPrepWindow ||
          (savedCloudSheet?.editHistory && savedCloudSheet.editHistory.length > 0)) && (
          <div className="no-print px-5 py-2 border-b border-slate-200 bg-slate-50 flex flex-col gap-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {statusBannerMsg ? (
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{statusBannerMsg}</span>
                </div>
              ) : isSheetApproved ? (
                <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                  <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    এই মাসের MLR, TJRA ও LRA তালিকা <strong>স্থায়ীভাবে সংরক্ষিত ও অনুমোদিত</strong> — সংরক্ষণকারী:{' '}
                    <strong>
                      {savedCloudSheet?.approvedByRank} {savedCloudSheet?.approvedByName}
                    </strong>
                    {savedCloudSheet?.approvedAt ? ` (${savedCloudSheet.approvedAt})` : ''}। একবার সংরক্ষিত হলে পুনরায় এডিট করা যায় না (শুধুমাত্র অ্যাডমিন কারণ উল্লেখ করে সংশোধন বা মুছে ফেলতে পারবেন)।
                  </span>
                </div>
              ) : !canEditAndApproveMlr ? (
                <div className="flex items-center gap-2 text-blue-900 font-semibold">
                  <Lock className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>
                    {isFutureMonth
                      ? `ব্যক্তিগত MLR প্রদর্শনী: দিন অতিবাহিত না হওয়া পর্যন্ত আগাম কোনো মাসের (${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear}) MLR, TJRA বা LRA হিসাব দেখানো হয় না।`
                      : isCurrentOngoingMonth
                      ? `ব্যক্তিগত MLR প্রদর্শনী: আপনার নিজস্ব চলতি মাসের আজ (${formatDateDMY(now)}) পর্যন্ত অতিবাহিত দিনের MLR, TJRA ও LRA হিসাব প্রদর্শিত হচ্ছে (আগাম কোনো দিনের হিসাব দেখানো হয় না)। মাস শেষে পরবর্তী মাসের ১ হতে ১০ তারিখের মধ্যে চূড়ান্ত তালিকা প্রস্তুত হবে।`
                      : 'ব্যক্তিগত MLR প্রদর্শনী: এখানে শুধুমাত্র আপনার নিজস্ব মাসিক MLR, TJRA ও LRA তথ্য প্রদর্শিত হচ্ছে (অন্যান্য সদস্যদের তথ্য প্রদর্শন সীমাবদ্ধ)।'}
                  </span>
                </div>
              ) : !isInPrepWindow ? (
                <div className="flex items-center gap-2 text-rose-900 font-semibold">
                  <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    {isFutureMonth
                      ? `দিন অতিবাহিত না হওয়া পর্যন্ত ${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear} মাসের আগাম কোনো MLR, TJRA বা LRA দেখানো হবে না।`
                      : isCurrentOngoingMonth
                      ? `আজ (${formatDateDMY(now)}) পর্যন্ত সবার অতিবাহিত দিনের MLR, TJRA ও LRA হিসাব প্রদর্শিত হচ্ছে (আগাম দিন দেখানো হয় না)। ${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear} মাসের চূড়ান্ত তালিকা মাস শেষে পরবর্তী মাসের ১ হতে ১০ তারিখ (${MONTH_FULL_BN[nextMonth - 1]} ${nextYear})-এর মধ্যে প্রস্তুত ও সংরক্ষণ করতে পারবেন।`
                      : `${MONTH_FULL_BN[selectedMonth - 1]} ${selectedYear} মাসের চূড়ান্ত তালিকা শুধুমাত্র পরবর্তী মাসের ১ হতে ১০ তারিখ (${MONTH_FULL_BN[nextMonth - 1]} ${nextYear})-এর মধ্যে প্রস্তুত ও সংরক্ষণ করা যাবে।`}
                    {isAdmin ? ' (অ্যাডমিন হিসেবে আপনি সংরক্ষণ করতে পারবেন)' : ''}
                  </span>
                </div>
              ) : null}

              <div className="flex items-center gap-3 text-[11px] font-mono ml-auto">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-950 font-bold">
                  সদস্য: {visibleRows.length} জন
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-950 font-bold">
                  মোট MLR: {totalMlrDaysSum} দিন
                </span>
                <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-950 font-bold">
                  মোট TJRA: {totalTjraDaysSum} দিন
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-bold">
                  মোট LRA: {totalLraDaysSum} দিন
                </span>
              </div>
            </div>

            {savedCloudSheet?.editHistory && savedCloudSheet.editHistory.length > 0 && (
              <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] flex flex-wrap items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="font-bold">অ্যাডমিন সংশোধনের বিবরণ:</span>
                <span>
                  সর্বশেষ কারণ: <strong>{savedCloudSheet.lastEditReason || savedCloudSheet.editHistory[0]?.reason}</strong> · সংশোধনকারী:{' '}
                  {savedCloudSheet.editHistory[0]?.editedByRank} {savedCloudSheet.editHistory[0]?.editedByName} (
                  {formatDateDMY(savedCloudSheet.editHistory[0]?.editedAt?.slice(0, 10) || '')})
                  {savedCloudSheet.editHistory.length > 1
                    ? ` · মোট সংশোধন: ${savedCloudSheet.editHistory.length} বার`
                    : ''}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Filter & Header Settings Bar (Hidden in print) */}
        <div
          className={`no-print px-5 py-3 bg-slate-100 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 ${
            canViewAllAndPrepareMlr ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-3 text-xs`}
        >
          <div>
            <label className="block font-bold text-slate-700 mb-1">মাস নির্বাচন:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold"
            >
              {MONTH_FULL_BN.map((mBn, idx) => (
                <option key={mBn} value={idx + 1}>
                  {mBn} ({MONTH_SHORT_EN[idx]})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">সাল (Year):</label>
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value) || now.getFullYear())}
              className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">ডিভিশন / জাহাজ শিরোনাম:</label>
            <input
              type="text"
              value={divisionTitle}
              disabled={!isEditable}
              onChange={(e) => setDivisionTitle(e.target.value)}
              className="w-full p-1.5 border border-slate-300 rounded bg-white font-semibold disabled:bg-slate-200/60"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">রিপোর্টের তারিখ:</label>
            <input
              type="text"
              value={reportDate}
              disabled={!isEditable}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-full p-1.5 border border-slate-300 rounded bg-white font-mono disabled:bg-slate-200/60"
            />
          </div>

          {canViewAllAndPrepareMlr && (
            <div>
              <label className="block font-bold text-slate-700 mb-1">শ্রেণি ও MLR প্রাপ্যতা:</label>
              <div className="flex gap-1">
                <select
                  value={rankFilter}
                  onChange={(e) => setRankFilter(e.target.value as 'all' | 'officer' | 'sailor')}
                  className="flex-1 p-1.5 border border-slate-300 rounded bg-white font-semibold"
                >
                  <option value="all">কর্মকর্তা ও নাবিক</option>
                  <option value="sailor">নাবিক</option>
                  <option value="officer">কর্মকর্তা</option>
                </select>
                <button
                  type="button"
                  onClick={() => setOnlyEligible((prev) => !prev)}
                  className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                    onlyEligible
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                  title="শুধুমাত্র MLR প্রাপ্য সদস্য দেখাবে নাকি সকল আবেদনকারী"
                >
                  {onlyEligible ? 'শুধু প্রাপ্য' : 'সকল'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Totals & Save Instruction Strip when editable */}
        {!statusBannerMsg && isEditable && (
          <div className="no-print px-5 py-1.5 bg-teal-50/70 border-b border-teal-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-teal-950 font-semibold">
              <strong>সংরক্ষণ করুন:</strong> পরবর্তী মাসের ১ হতে ১০ তারিখের মধ্যে MLR, TJRA ও LRA এন্ট্রি সম্পন্ন করে <strong>&quot;সংরক্ষণ করুন&quot;</strong> বাটনে ক্লিক করে কনফার্ম করুন। একবার সংরক্ষণ করলে তা আর এডিট করা যাবে না।
            </span>
            <div className="flex items-center gap-2 font-mono font-bold">
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">
                মোট MLR: {totalMlrDaysSum} দিন
              </span>
              <span className="px-2 py-0.5 rounded bg-teal-100 border border-teal-300 text-teal-950">
                মোট TJRA: {totalTjraDaysSum} দিন
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-950">
                মোট LRA: {totalLraDaysSum} দিন
              </span>
            </div>
          </div>
        )}

        {/* Exact Tabular Preview & Inline Editor */}
        <div className="mlr-sheet-scroll flex-1 overflow-auto p-4 sm:p-6 bg-white print:p-0 print:overflow-visible">
          <div className="text-center mb-3">
            <h1 className="text-[13px] font-bold underline text-black">{sheetHeadline}</h1>
            <h2 className="text-[12px] font-bold underline text-black">{divisionTitle}</h2>
            <p className="text-[12px] font-bold underline text-black">DATE: {reportDate}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-[10px] text-black">
              <thead>
                <tr>
                  <th rowSpan={2} className="border border-black p-1 text-center w-8">Ser</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-16">O No</th>
                  <th rowSpan={2} className="border border-black p-1 text-center min-w-[100px]">Name</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-20">Rank</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-24">GXS No &amp;<br/>Date</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-16">From<br/>AM</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-16">To<br/>PM</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-14">Days</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-14">Total<br/>Days</th>
                  <th colSpan={7} className="border border-black p-1 text-center">TJRA/ LRA</th>
                  <th rowSpan={2} className="border border-black p-1 text-center w-16">Rmks</th>
                  {isEditable && (
                    <th rowSpan={2} className="no-print border border-black p-1 text-center w-16">এডিট</th>
                  )}
                </tr>
                <tr>
                  <th className="border border-black p-1 text-center w-16">Total<br/>Leave</th>
                  <th className="border border-black p-1 text-center w-20">GXS, No &amp;<br/>Date</th>
                  <th className="border border-black p-1 text-center w-16">From<br/>AM</th>
                  <th className="border border-black p-1 text-center w-16">To<br/>PM</th>
                  <th className="border border-black p-1 text-center w-16">Station</th>
                  <th className="border border-black p-1 text-center w-12 bg-teal-50 print:bg-transparent">TJRA<br/>Days</th>
                  <th className="border border-black p-1 text-center w-12 bg-amber-50 print:bg-transparent">LRA<br/>Days</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={isEditable ? 18 : 17} className="border border-black p-6 text-center text-slate-600 text-xs">
                      {isFutureMonth ? (
                        <>
                          দিন অতিবাহিত না হওয়া পর্যন্ত <strong>{MONTH_FULL_BN[selectedMonth - 1]} {selectedYear}</strong> মাসের আগাম কোনো MLR, TJRA বা LRA হিসাব প্রদর্শিত হয় না।
                        </>
                      ) : canViewAllAndPrepareMlr ? (
                        <>
                          এই মাসে আজ পর্যন্ত কোনো সদস্যের জন্য <strong>MLR Granted জেনফর্ম</strong> জারি করা হয়নি অথবা এই মাসে সমাপ্ত কোনো ছুটি পাওয়া যায়নি।
                          MLR মঞ্জুর করতে উপরে <strong>&quot;MLR মঞ্জুর / বাতিল&quot;</strong> বাটন ব্যবহার করুন অথবা উপরে <strong>&quot;সকল&quot;</strong> ক্লিক করুন।
                        </>
                      ) : (
                        <>
                          এই মাসে আজ পর্যন্ত আপনার নামে কোনো <strong>MLR Granted জেনফর্ম</strong> বা সমাপ্ত ছুটির তথ্য পাওয়া যায়নি।
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, idx) => {
                    const span = Math.max(1, row.periods.length);
                    const totalDays = getTotalDays(row);
                    const totalDaysLabel =
                      totalDays > 0 ? `${String(totalDays).padStart(2, '0')} Days` : '-';

                    return row.periods.map((period, pIdx) => (
                      <tr key={period.id}>
                        {pIdx === 0 && (
                          <>
                            <td rowSpan={span} className="border border-black p-1 text-center font-semibold">
                              {idx + 1}.
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center font-mono">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.pNo}
                                onChange={(e) => updateRowField(row.id, 'pNo', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.name}
                                onChange={(e) => updateRowField(row.id, 'name', e.target.value)}
                                className="w-full bg-transparent focus:bg-amber-50 outline-none font-medium"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.rank}
                                onChange={(e) => updateRowField(row.id, 'rank', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                              />
                            </td>
                          </>
                        )}

                        <td className="border border-black p-1 text-center">
                          <input
                            type="text"
                            readOnly={!isEditable}
                            value={period.gxsNoDate}
                            onChange={(e) => updatePeriodField(row.id, period.id, 'gxsNoDate', e.target.value)}
                            className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                          />
                        </td>
                        <td className="border border-black p-1 text-center">
                          <input
                            type="text"
                            readOnly={!isEditable}
                            value={period.fromAm}
                            onChange={(e) => updatePeriodField(row.id, period.id, 'fromAm', e.target.value)}
                            className="w-full text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                          />
                        </td>
                        <td className="border border-black p-1 text-center">
                          <input
                            type="text"
                            readOnly={!isEditable}
                            value={period.toPm}
                            onChange={(e) => updatePeriodField(row.id, period.id, 'toPm', e.target.value)}
                            className="w-full text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                          />
                        </td>
                        <td className="border border-black p-1 text-center">
                          <div className="flex items-center justify-center gap-0.5">
                            <input
                              type="number"
                              min="0"
                              max="31"
                              readOnly={!isEditable}
                              value={period.days}
                              onChange={(e) =>
                                updatePeriodField(row.id, period.id, 'days', Number(e.target.value) || 0)
                              }
                              className="w-8 text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                            />
                            <span>Days</span>
                          </div>
                        </td>

                        {pIdx === 0 && (
                          <>
                            <td rowSpan={span} className="border border-black p-1 text-center font-bold">
                              {totalDaysLabel}
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.totalLeave}
                                onChange={(e) => updateRowField(row.id, 'totalLeave', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.tjraGxsNoDate}
                                onChange={(e) => updateRowField(row.id, 'tjraGxsNoDate', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.tjraFromAm}
                                onChange={(e) => updateRowField(row.id, 'tjraFromAm', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.tjraToPm}
                                onChange={(e) => updateRowField(row.id, 'tjraToPm', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none font-mono"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.tjraStation}
                                onChange={(e) => updateRowField(row.id, 'tjraStation', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center bg-teal-50/70 print:bg-transparent">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.tjraDays}
                                onChange={(e) => updateRowField(row.id, 'tjraDays', e.target.value)}
                                placeholder="দিন"
                                title="কতদিন TJRA দেয়া হবে তা ম্যানুয়ালি লিখুন"
                                className="w-full text-center bg-transparent focus:bg-teal-100 outline-none font-mono font-bold text-teal-950"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center bg-amber-50/70 print:bg-transparent">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.lraDays}
                                onChange={(e) => updateRowField(row.id, 'lraDays', e.target.value)}
                                placeholder="দিন"
                                title="কতদিন LRA দেয়া হবে তা ম্যানুয়ালি লিখুন"
                                className="w-full text-center bg-transparent focus:bg-amber-100 outline-none font-mono font-bold text-amber-950"
                              />
                            </td>
                            <td rowSpan={span} className="border border-black p-1 text-center">
                              <input
                                type="text"
                                readOnly={!isEditable}
                                value={row.remarks}
                                onChange={(e) => updateRowField(row.id, 'remarks', e.target.value)}
                                className="w-full text-center bg-transparent focus:bg-amber-50 outline-none"
                              />
                            </td>
                          </>
                        )}

                        {isEditable && (
                          <td className="no-print border border-black p-1 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              {pIdx === 0 && (
                                <button
                                  type="button"
                                  onClick={() => addPeriodToRow(row.id)}
                                  className="p-0.5 text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                                  title="নতুন GXS সময়সীমা যোগ"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              )}
                              {row.periods.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removePeriodFromRow(row.id, period.id)}
                                  className="p-0.5 text-amber-700 hover:bg-amber-50 rounded cursor-pointer"
                                  title="এই সময়সীমা মুছুন"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                              {pIdx === 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMember(row.id)}
                                  className="p-0.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                  title="সদস্য তালিকা থেকে সরান"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ));
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* In-App "সংরক্ষণ করুন" Final Confirmation Dialog */}
      {confirmSaveOpen && (
        <div className="no-print fixed inset-0 z-[60] bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Save className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900">
                  সংরক্ষণ করুন — চূড়ান্ত নিশ্চিতকরণ ({MONTH_FULL_BN[selectedMonth - 1]} {selectedYear})
                </h4>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  <strong>সংরক্ষণ করুন:</strong> আপনি কি নিশ্চিত যে {MONTH_FULL_BN[selectedMonth - 1]} {selectedYear} মাসের MLR, TJRA ও LRA তালিকা চূড়ান্তভাবে সংরক্ষণ করতে চান?{' '}
                  <strong className="text-rose-700">একবার সংরক্ষণ করলে তা আর এডিট করা যাবে না</strong> — পরবর্তীকালে সকলে এটি স্থায়ীভাবে দেখতে ও প্রিন্ট করতে পারবেন।
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div>মোট সদস্য: <strong>{rows.length} জন</strong></div>
              <div>মোট MLR দিন: <strong>{totalMlrDaysSum} দিন</strong></div>
              <div className="text-teal-800">মোট TJRA দিন: <strong>{totalTjraDaysSum} দিন</strong></div>
              <div className="text-amber-800">মোট LRA দিন: <strong>{totalLraDaysSum} দিন</strong></div>
            </div>

            {isAdmin && (savedCloudSheet || isAdminEditingActive) && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg space-y-1.5">
                <label className="block font-bold text-amber-950">
                  অ্যাডমিন সংশোধনের কারণ (বাধ্যতামূলক) *
                </label>
                <textarea
                  rows={2}
                  value={confirmSaveReason}
                  onChange={(e) => setConfirmSaveReason(e.target.value)}
                  placeholder="সংরক্ষিত তালিকা পরিবর্তনের সুনির্দিষ্ট কারণ লিখুন..."
                  className="w-full p-2 border border-amber-300 rounded bg-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-700"
                />
                {confirmSaveReasonError && (
                  <p className="text-[11px] font-bold text-rose-700">{confirmSaveReasonError}</p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSaveOpen(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={handleConfirmSaveSheet}
                className="px-4 py-2 font-extrabold rounded-lg shadow cursor-pointer disabled:opacity-50 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                হ্যাঁ, সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reason Prompt Modal to Unlock Saved Sheet */}
      {isAdminReasonModalOpen && (
        <div className="no-print fixed inset-0 z-[60] bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900">
                  অ্যাডমিন সম্পাদনার কারণ উল্লেখ করুন
                </h4>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {MONTH_FULL_BN[selectedMonth - 1]} {selectedYear} মাসের সংরক্ষিত MLR, TJRA ও LRA তালিকা শুধুমাত্র অ্যাডমিন সংশোধন করতে পারবেন। পরিবর্তনের কারণ স্থায়ীভাবে রেকর্ডে সংরক্ষিত থাকবে।
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800">সংশোধনের সুনির্দিষ্ট কারণ *</label>
              <textarea
                rows={3}
                value={adminReasonInput}
                onChange={(e) => setAdminReasonInput(e.target.value)}
                placeholder="যেমন: বিলম্বিত জিএক্সএস/ছুটি সমন্বয়ের জন্য TJRA দিনসংখ্যা সংশোধন..."
                className="w-full p-2.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
              {adminReasonError && (
                <p className="text-[11px] font-bold text-rose-700">{adminReasonError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAdminReasonModalOpen(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmAdminReasonUnlock}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-lg shadow cursor-pointer"
              >
                এডিট শুরু করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Delete Sheet Confirmation Dialog */}
      {isDeleteConfirmOpen && savedCloudSheet && (
        <div className="no-print fixed inset-0 z-[60] bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-900">
                  সংরক্ষিত মাসিক তালিকা মুছে ফেলবেন?
                </h4>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  আপনি কি নিশ্চিত যে <strong>{MONTH_FULL_BN[selectedMonth - 1]} {selectedYear}</strong> মাসের সংরক্ষিত MLR, TJRA ও LRA তালিকাটি স্থায়ীভাবে মুছে ফেলতে চান?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={handleConfirmDeleteSheet}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-extrabold rounded-lg shadow cursor-pointer disabled:opacity-50"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {isBulkManagerOpen && currentUser && onIssueMlrGenforms && (
        <BulkMlrGenformModal
          accounts={accounts}
          genforms={genforms}
          currentUser={currentUser}
          onIssueGenforms={onIssueMlrGenforms}
          onClose={() => setIsBulkManagerOpen(false)}
        />
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
};
