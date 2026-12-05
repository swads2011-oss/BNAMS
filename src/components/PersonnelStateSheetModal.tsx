import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { DailyPersonnelStateRecord, UserRoleProfile } from '../types/navy';
import { formatDateDMY } from '../utils/dateHelper';

export type StateSheetMode = 'detailed' | 'shortcut';
export type PersonnelTypeFilter = 'all' | 'officer' | 'sailor' | 'separate';

interface PersonnelStateSheetModalProps {
  personnelList: UserRoleProfile[];
  livePersonnelList?: UserRoleProfile[];
  dailyStates?: DailyPersonnelStateRecord[];
  initialStateFilter?: string;
  initialMode?: StateSheetMode;
  initialPersonnelType?: PersonnelTypeFilter;
  reportDate?: string;
  onClose: () => void;
}

export type StateCategoryKey =
  | 'all'
  | 'absent'
  | 'all_absent'
  | 'leave'
  | 'ty_duty'
  | 'break_out'
  | 'awol'
  | 'hospital'
  | 'custody'
  | 'present';

interface StateMeta {
  key: StateCategoryKey;
  titleBn: string;
  titleEn: string;
  sheetHeaderBn: string;
  sheetHeaderEn: string;
  statusLabelBn: string;
}

const STATE_CONFIG: Record<StateCategoryKey, StateMeta> = {
  all: {
    key: 'all',
    titleBn: 'সার্বিক দৈনিক পার্সোনেল স্টেট',
    titleEn: 'Overall Daily Personnel State',
    sheetHeaderBn: 'সার্বিক দৈনিক পার্সোনেল রোল ও উপস্থিতি স্টেট শীট',
    sheetHeaderEn: 'DAILY OVERALL PERSONNEL MUSTER & STATE SHEET (A4 LANDSCAPE)',
    statusLabelBn: 'সকল স্টেট',
  },
  absent: {
    key: 'absent',
    titleBn: 'অনুপস্থিত সদস্যদের স্টেট',
    titleEn: 'Absent Personnel State',
    sheetHeaderBn: 'অনুপস্থিত সদস্যদের দৈনিক স্টেট শীট (ABSENT REPORT)',
    sheetHeaderEn: 'DAILY STATE SHEET OF ABSENT PERSONNEL (A4 LANDSCAPE)',
    statusLabelBn: 'অনুপস্থিত (Absent)',
  },
  all_absent: {
    key: 'all_absent',
    titleBn: 'সকল অনুপস্থিত ও বাইরে থাকা স্টেট',
    titleEn: 'All Non-Present / Away Personnel State',
    sheetHeaderBn: 'কর্মস্থলের বাইরে ও অনুপস্থিত সকল সদস্যদের সমন্বিত স্টেট শীট',
    sheetHeaderEn: 'CONSOLIDATED STATE SHEET OF ALL ABSENT / AWAY PERSONNEL',
    statusLabelBn: 'সকল অনুপস্থিত/বাইরে',
  },
  leave: {
    key: 'leave',
    titleBn: 'ছুটিতে গমনকৃত সদস্যদের স্টেট',
    titleEn: 'Personnel on Leave State',
    sheetHeaderBn: 'ছুটিতে গমনকৃত সদস্যদের দৈনিক স্টেট শীট',
    sheetHeaderEn: 'DAILY STATE SHEET OF PERSONNEL ON LEAVE (PL/CASUAL/SICK)',
    statusLabelBn: 'ছুটিতে (On Leave)',
  },
  ty_duty: {
    key: 'ty_duty',
    titleBn: 'অস্থায়ী কর্তব্যের স্টেট (টিএডি)',
    titleEn: 'Personnel on Temporary Duty State',
    sheetHeaderBn: 'অস্থায়ী কর্তব্যে নিয়োজিত সদস্যদের দৈনিক স্টেট শীট',
    sheetHeaderEn: 'DAILY STATE SHEET OF PERSONNEL ON TEMPORARY DUTY (TY DUTY / TAD)',
    statusLabelBn: 'অস্থায়ী কর্তব্যে (Ty Duty)',
  },
  break_out: {
    key: 'break_out',
    titleBn: 'অবৈধ ঘাঁটি ত্যাগের স্টেট',
    titleEn: 'Breaking Out Personnel State',
    sheetHeaderBn: 'অবৈধভাবে ঘাঁটি ত্যাগকারী সদস্যদের স্টেট শীট',
    sheetHeaderEn: 'STATE SHEET OF PERSONNEL BREAKING OUT OF SHIP/BASE',
    statusLabelBn: 'অবৈধ ঘাঁটি ত্যাগ (Breaking Out)',
  },
  awol: {
    key: 'awol',
    titleBn: 'পলায়নকৃত সদস্যদের স্টেট (AWOL)',
    titleEn: 'AWOL / Deserter Personnel State',
    sheetHeaderBn: 'পলায়নকৃত সদস্যদের স্টেট শীট (AWOL / DESERTER LIST)',
    sheetHeaderEn: 'STATE SHEET OF ABSENT WITHOUT LEAVE (AWOL) / DESERTERS',
    statusLabelBn: 'পলায়ন (AWOL)',
  },
  hospital: {
    key: 'hospital',
    titleBn: 'হাসপাতালে ভর্তিকৃত সদস্যদের স্টেট',
    titleEn: 'Hospitalized Personnel State',
    sheetHeaderBn: 'হাসপাতালে চিকিৎসাধীন সদস্যদের দৈনিক স্টেট শীট',
    sheetHeaderEn: 'DAILY STATE SHEET OF HOSPITALIZED / SICK PERSONNEL (CMH)',
    statusLabelBn: 'হাসপাতালে ভর্তি (Hospitalized)',
  },
  custody: {
    key: 'custody',
    titleBn: 'কাস্টডিতে আটক সদস্যদের স্টেট',
    titleEn: 'Personnel in Custody State',
    sheetHeaderBn: 'কাস্টডিতে আটক বা নজরদারিতে থাকা সদস্যদের স্টেট শীট',
    sheetHeaderEn: 'STATE SHEET OF PERSONNEL IN NAVAL CUSTODY / CLOSE ARREST',
    statusLabelBn: 'কাস্টডিতে আটক (Custody)',
  },
  present: {
    key: 'present',
    titleBn: 'কর্মস্থলে উপস্থিত সদস্যদের স্টেট',
    titleEn: 'Personnel Present on Duty State',
    sheetHeaderBn: 'কর্মস্থলে নিয়মিত উপস্থিত সদস্যদের দৈনিক স্টেট শীট',
    sheetHeaderEn: 'DAILY STATE SHEET OF PERSONNEL PRESENT ON DUTY',
    statusLabelBn: 'কর্মস্থলে উপস্থিত (Present)',
  },
};

interface BreakdownStats {
  total: number;
  present: number;
  totalAbsent: number;
  absent: number;
  leave: number;
  leavePercent: string;
  presentPercent: string;
  tyDuty: number;
  breakOut: number;
  awol: number;
  hospital: number;
  custody: number;
}

const calcPct = (part: number, total: number): string =>
  total > 0 ? ((part / total) * 100).toFixed(1) : '0.0';

const computeBreakdown = (list: UserRoleProfile[]): BreakdownStats => {
  const countStatus = (st: string) =>
    list.filter((p) => (p.serviceStatus || 'present') === st).length;
  const total = list.length;
  const present = countStatus('present');
  const leave = countStatus('leave');
  return {
    total,
    present,
    totalAbsent: total - present,
    absent: countStatus('absent'),
    leave,
    leavePercent: calcPct(leave, total),
    presentPercent: calcPct(present, total),
    tyDuty: countStatus('ty_duty'),
    breakOut: countStatus('break_out'),
    awol: countStatus('awol'),
    hospital: countStatus('hospital'),
    custody: countStatus('custody'),
  };
};

const ABSENCE_REASON_ROWS = [
  { label: 'অনুপস্থিত (Absent - বিনা অনুমতিতে অনুপস্থিত)', key: 'absent' as const },
  { label: 'ছুটিতে (On Leave - PL / Casual / Sick)', key: 'leave' as const },
  { label: 'অস্থায়ী কর্তব্যে (Temporary Duty / TAD)', key: 'tyDuty' as const },
  { label: 'অবৈধভাবে ঘাঁটি ত্যাগ (Breaking Out)', key: 'breakOut' as const },
  { label: 'পলায়নকৃত (AWOL / Deserter)', key: 'awol' as const },
  { label: 'হাসপাতালে ভর্তি (Hospitalized / CMH)', key: 'hospital' as const },
  { label: 'কাস্টডিতে আটক (Custody / Close Arrest)', key: 'custody' as const },
];

const getLocalTodayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const PersonnelStateSheetModal: React.FC<PersonnelStateSheetModalProps> = ({
  personnelList,
  livePersonnelList,
  dailyStates = [],
  initialStateFilter = 'all',
  initialMode = 'detailed',
  initialPersonnelType = 'all',
  reportDate,
  onClose,
}) => {
  const todayIso = getLocalTodayIso();
  const [activeReportDate, setActiveReportDate] = useState<string>(reportDate || todayIso);
  const [sheetMode, setSheetMode] = useState<StateSheetMode>(initialMode);
  const [selectedState, setSelectedState] = useState<StateCategoryKey>(
    (initialStateFilter as StateCategoryKey) in STATE_CONFIG
      ? (initialStateFilter as StateCategoryKey)
      : 'all'
  );
  const [personnelTypeFilter, setPersonnelTypeFilter] =
    useState<PersonnelTypeFilter>(initialPersonnelType);
  const [copied, setCopied] = useState(false);

  // Add body class so @media print isolates ONLY this clean tabular A4 Landscape sheet portal
  useEffect(() => {
    document.body.classList.add('state-sheet-modal-open');
    return () => {
      document.body.classList.remove('state-sheet-modal-open');
    };
  }, []);

  const sortedDailyStates = useMemo(
    () => [...dailyStates].sort((a, b) => b.date.localeCompare(a.date)),
    [dailyStates]
  );

  const isTodayActive = activeReportDate === todayIso;
  const activeDailyRecord = useMemo(
    () => dailyStates.find((d) => d.date === activeReportDate || d.id === activeReportDate),
    [dailyStates, activeReportDate]
  );

  const effectivePersonnelList: UserRoleProfile[] = useMemo(() => {
    const baseLive = livePersonnelList || personnelList;
    if (isTodayActive) return baseLive;

    if (activeDailyRecord) {
      return activeDailyRecord.records.map((rec) => {
        const liveMatch = baseLive.find(
          (p) => p.pNo.toLowerCase() === rec.pNo.toLowerCase()
        );
        return {
          ...(liveMatch || {
            id: `snap_${rec.pNo}`,
            pNo: rec.pNo,
            nameBn: rec.nameBn,
            nameEn: rec.nameEn,
            rank: rec.rank,
            rankBn: rec.rankBn,
            rankEn: rec.rankEn || rec.rank,
            type: rec.type,
            branchBn: rec.branchBn,
            branchEn: rec.branchBn,
            appointmentBn: rec.appointmentBn || '',
            baseUnitBn: rec.baseUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
            phone: '',
            email: '',
            pin: '',
            role: rec.type === 'officer' ? 'applicant_officer' : 'applicant_sailor',
            roleTitleBn: rec.type === 'officer' ? 'কর্মকর্তা' : 'নাবিক',
            joinedDate: '',
            badge: rec.rank,
          }),
          nameBn: rec.nameBn,
          nameEn: rec.nameEn,
          rank: rec.rank,
          rankBn: rec.rankBn,
          type: rec.type,
          branchBn: rec.branchBn,
          appointmentBn: rec.appointmentBn ?? liveMatch?.appointmentBn ?? '',
          baseUnitBn: rec.baseUnitBn ?? liveMatch?.baseUnitBn ?? 'বাঃ নৌঃ জাঃ নির্ভীক',
          residenceType: rec.residenceType ?? liveMatch?.residenceType,
          dutyPostingType: rec.dutyPostingType ?? liveMatch?.dutyPostingType,
          photoUrl: rec.photoUrl ?? liveMatch?.photoUrl,
          serviceStatus: rec.serviceStatus || 'present',
          statusRemarks: rec.statusRemarks || '',
          statusIncidentDate: rec.statusIncidentDate || '',
          statusGxoRef: rec.statusGxoRef || '',
          statusUpdatedAt: rec.statusUpdatedAt,
          statusUpdatedBy: rec.statusUpdatedBy,
        };
      });
    }

    // Fallback when opened without dailyStates for the initial passed date
    if (dailyStates.length === 0 && reportDate && activeReportDate === reportDate) {
      return personnelList;
    }

    return [];
  }, [isTodayActive, activeDailyRecord, livePersonnelList, personnelList, dailyStates.length, reportDate, activeReportDate]);

  const officersAll = useMemo(
    () => effectivePersonnelList.filter((p) => p.type === 'officer'),
    [effectivePersonnelList]
  );
  const sailorsAll = useMemo(
    () => effectivePersonnelList.filter((p) => p.type === 'sailor'),
    [effectivePersonnelList]
  );

  // Scoped base list by rank category filter ('separate' counts across all for filters)
  const rankScopedList = useMemo(() => {
    if (personnelTypeFilter === 'officer') return officersAll;
    if (personnelTypeFilter === 'sailor') return sailorsAll;
    return effectivePersonnelList;
  }, [effectivePersonnelList, officersAll, sailorsAll, personnelTypeFilter]);

  const filterByStateKey = (list: UserRoleProfile[]) =>
    list.filter((p) => {
      const status = p.serviceStatus || 'present';
      if (selectedState === 'all_absent') {
        return status !== 'present';
      }
      if (selectedState !== 'all') {
        return status === selectedState;
      }
      return true;
    });

  const filteredPersonnel = useMemo(
    () => filterByStateKey(rankScopedList),
    [rankScopedList, selectedState]
  );

  // Determine the sections to render/print:
  // - If 'separate': 2 sections (Page 1: Officers Only, Page 2: Sailors Only)
  // - If 'officer': 1 section (Officers Only)
  // - If 'sailor': 1 section (Sailors Only)
  // - If 'all': 1 section (Combined All Personnel)
  const sheetSections = useMemo(() => {
    if (personnelTypeFilter === 'separate') {
      return [
        {
          id: 'officers',
          scopeType: 'officer' as const,
          scopeTagBn: 'শুধুমাত্র কর্মকর্তা (OFFICERS)',
          scopeTagEn: 'OFFICERS ONLY',
          baseList: officersAll,
          filteredList: filterByStateKey(officersAll),
        },
        {
          id: 'sailors',
          scopeType: 'sailor' as const,
          scopeTagBn: 'শুধুমাত্র নাবিক (SAILORS)',
          scopeTagEn: 'SAILORS ONLY',
          baseList: sailorsAll,
          filteredList: filterByStateKey(sailorsAll),
        },
      ];
    }
    if (personnelTypeFilter === 'officer') {
      return [
        {
          id: 'officers',
          scopeType: 'officer' as const,
          scopeTagBn: 'শুধুমাত্র কর্মকর্তা (OFFICERS)',
          scopeTagEn: 'OFFICERS ONLY',
          baseList: officersAll,
          filteredList: filterByStateKey(officersAll),
        },
      ];
    }
    if (personnelTypeFilter === 'sailor') {
      return [
        {
          id: 'sailors',
          scopeType: 'sailor' as const,
          scopeTagBn: 'শুধুমাত্র নাবিক (SAILORS)',
          scopeTagEn: 'SAILORS ONLY',
          baseList: sailorsAll,
          filteredList: filterByStateKey(sailorsAll),
        },
      ];
    }
    return [
      {
        id: 'all',
        scopeType: 'all' as const,
        scopeTagBn: 'সকল সদস্য (কর্মকর্তা ও নাবিক)',
        scopeTagEn: 'ALL PERSONNEL (OFFICERS & SAILORS)',
        baseList: effectivePersonnelList,
        filteredList: filterByStateKey(effectivePersonnelList),
      },
    ];
  }, [personnelTypeFilter, officersAll, sailorsAll, effectivePersonnelList, selectedState]);

  const currentMeta = STATE_CONFIG[selectedState] || STATE_CONFIG.all;
  const todayStr = formatDateDMY(activeReportDate);
  const nowTime = !isTodayActive
    ? formatDateDMY(activeReportDate)
    : new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const buildStandaloneSheetHtml = (isWordDoc = false) => {
    const escapeHtml = (str: string) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const renderSectionHtml = (
      sec: (typeof sheetSections)[number],
      secIndex: number,
      totalSections: number
    ) => {
      const scopeStats = computeBreakdown(sec.baseList);
      const offStats = computeBreakdown(sec.baseList.filter((p) => p.type === 'officer'));
      const sailStats = computeBreakdown(sec.baseList.filter((p) => p.type === 'sailor'));

      const prefixLabel =
        sec.scopeType === 'officer'
          ? 'কর্মকর্তাদের '
          : sec.scopeType === 'sailor'
          ? 'নাবিকদের '
          : '';
      const prefixLabelEn =
        sec.scopeType === 'officer'
          ? 'OFFICERS '
          : sec.scopeType === 'sailor'
          ? 'SAILORS '
          : '';

      const headerTitleBn =
        sheetMode === 'shortcut'
          ? `${prefixLabel}দৈনিক পার্সোনেল শর্টকাট সংখ্যাসারণী স্টেট (১ পৃষ্ঠা)`
          : `${prefixLabel}${currentMeta.sheetHeaderBn}`;
      const headerTitleEn =
        sheetMode === 'shortcut'
          ? `${prefixLabelEn}DAILY PERSONNEL SHORTCUT NUMERIC SUMMARY STATE (A4 LANDSCAPE)`
          : `${prefixLabelEn}${currentMeta.sheetHeaderEn}`;

      const shortcutRowsHtml =
        sec.scopeType === 'all'
          ? `
            <tr>
              <td><strong>কর্মকর্তা (Officers)</strong></td>
              <td style="text-align:center;font-weight:bold;">${offStats.total}</td>
              <td style="text-align:center;font-weight:bold;">${offStats.present} (${offStats.presentPercent}%)</td>
              <td style="text-align:center;font-weight:bold;">${offStats.totalAbsent}</td>
              <td style="text-align:center;">${offStats.absent}</td>
              <td style="text-align:center;">${offStats.leave}</td>
              <td style="text-align:center;font-weight:bold;">${offStats.leavePercent}%</td>
              <td style="text-align:center;">${offStats.tyDuty}</td>
              <td style="text-align:center;">${offStats.breakOut}</td>
              <td style="text-align:center;">${offStats.awol}</td>
              <td style="text-align:center;">${offStats.hospital}</td>
              <td style="text-align:center;">${offStats.custody}</td>
            </tr>
            <tr>
              <td><strong>নাবিক (Sailors)</strong></td>
              <td style="text-align:center;font-weight:bold;">${sailStats.total}</td>
              <td style="text-align:center;font-weight:bold;">${sailStats.present} (${sailStats.presentPercent}%)</td>
              <td style="text-align:center;font-weight:bold;">${sailStats.totalAbsent}</td>
              <td style="text-align:center;">${sailStats.absent}</td>
              <td style="text-align:center;">${sailStats.leave}</td>
              <td style="text-align:center;font-weight:bold;">${sailStats.leavePercent}%</td>
              <td style="text-align:center;">${sailStats.tyDuty}</td>
              <td style="text-align:center;">${sailStats.breakOut}</td>
              <td style="text-align:center;">${sailStats.awol}</td>
              <td style="text-align:center;">${sailStats.hospital}</td>
              <td style="text-align:center;">${sailStats.custody}</td>
            </tr>
          `
          : `
            <tr>
              <td><strong>${escapeHtml(sec.scopeTagBn)}</strong></td>
              <td style="text-align:center;font-weight:bold;">${scopeStats.total}</td>
              <td style="text-align:center;font-weight:bold;">${scopeStats.present} (${scopeStats.presentPercent}%)</td>
              <td style="text-align:center;font-weight:bold;">${scopeStats.totalAbsent}</td>
              <td style="text-align:center;">${scopeStats.absent}</td>
              <td style="text-align:center;">${scopeStats.leave}</td>
              <td style="text-align:center;font-weight:bold;">${scopeStats.leavePercent}%</td>
              <td style="text-align:center;">${scopeStats.tyDuty}</td>
              <td style="text-align:center;">${scopeStats.breakOut}</td>
              <td style="text-align:center;">${scopeStats.awol}</td>
              <td style="text-align:center;">${scopeStats.hospital}</td>
              <td style="text-align:center;">${scopeStats.custody}</td>
            </tr>
          `;

      const shortcutBodyHtml = `
        <div style="font-size:11px;font-weight:bold;margin-bottom:4px;text-decoration:underline;">
          সারণি-১: ${escapeHtml(sec.scopeTagBn)} — উপস্থিতি, ছুটি (%) ও অনুপস্থিতির সংখ্যাসারণী
        </div>
        <table style="margin-bottom:10px;">
          <thead>
            <tr>
              <th style="width:14%;">সদস্যের শ্রেণি</th>
              <th style="text-align:center;">মোট জনবল</th>
              <th style="text-align:center;">উপস্থিত (%)</th>
              <th style="text-align:center;">মোট অনুপস্থিত</th>
              <th style="text-align:center;">অনুপস্থিত (Absent)</th>
              <th style="text-align:center;">ছুটিতে (Leave)</th>
              <th style="text-align:center;">ছুটির হার (%)</th>
              <th style="text-align:center;">টিএডি (Ty Duty)</th>
              <th style="text-align:center;">ঘাঁটি ত্যাগ</th>
              <th style="text-align:center;">পলায়ন (AWOL)</th>
              <th style="text-align:center;">হাসপাতাল</th>
              <th style="text-align:center;">কাস্টডি</th>
            </tr>
          </thead>
          <tbody>
            ${shortcutRowsHtml}
          </tbody>
          <tfoot>
            <tr style="border-top:2px solid #000;font-weight:bold;">
              <td><strong>সর্বমোট</strong></td>
              <td style="text-align:center;">${scopeStats.total}</td>
              <td style="text-align:center;">${scopeStats.present} (${scopeStats.presentPercent}%)</td>
              <td style="text-align:center;">${scopeStats.totalAbsent}</td>
              <td style="text-align:center;">${scopeStats.absent}</td>
              <td style="text-align:center;">${scopeStats.leave}</td>
              <td style="text-align:center;">${scopeStats.leavePercent}%</td>
              <td style="text-align:center;">${scopeStats.tyDuty}</td>
              <td style="text-align:center;">${scopeStats.breakOut}</td>
              <td style="text-align:center;">${scopeStats.awol}</td>
              <td style="text-align:center;">${scopeStats.hospital}</td>
              <td style="text-align:center;">${scopeStats.custody}</td>
            </tr>
          </tfoot>
        </table>

        <div style="font-size:11px;font-weight:bold;margin-bottom:4px;text-decoration:underline;">
          সারণি-২: অনুপস্থিতি ও ছুটির কারণভিত্তিক শতাংশ (%) সারসংক্ষেপ
        </div>
        <table>
          <thead>
            <tr>
              <th style="width:45px;text-align:center;">ক্রঃ নং</th>
              <th>অনুপস্থিতি / ছুটির কারণ</th>
              ${
                sec.scopeType === 'all'
                  ? '<th style="text-align:center;width:100px;">কর্মকর্তা (জন)</th><th style="text-align:center;width:100px;">নাবিক (জন)</th>'
                  : ''
              }
              <th style="text-align:center;width:110px;">মোট সংখ্যা (জন)</th>
              <th style="text-align:center;width:110px;">শতকরা হার (%)</th>
            </tr>
          </thead>
          <tbody>
            ${ABSENCE_REASON_ROWS.map((row, i) => {
              const offVal = offStats[row.key];
              const sailVal = sailStats[row.key];
              const totVal = scopeStats[row.key];
              const pct = calcPct(totVal, scopeStats.total);
              return `
                <tr>
                  <td style="text-align:center;">${i + 1}</td>
                  <td>${escapeHtml(row.label)}</td>
                  ${
                    sec.scopeType === 'all'
                      ? `<td style="text-align:center;">${offVal}</td><td style="text-align:center;">${sailVal}</td>`
                      : ''
                  }
                  <td style="text-align:center;font-weight:bold;">${totVal}</td>
                  <td style="text-align:center;font-weight:bold;">${pct}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr style="border-top:2px solid #000;font-weight:bold;">
              <td colspan="2" style="text-align:right;">সর্বমোট অনুপস্থিত / বাইরে (এবং ছুটিতে: ${scopeStats.leave} জন / ${scopeStats.leavePercent}%):</td>
              ${
                sec.scopeType === 'all'
                  ? `<td style="text-align:center;">${offStats.totalAbsent} জন</td><td style="text-align:center;">${sailStats.totalAbsent} জন</td>`
                  : ''
              }
              <td style="text-align:center;">${scopeStats.totalAbsent} জন</td>
              <td style="text-align:center;">${calcPct(scopeStats.totalAbsent, scopeStats.total)}%</td>
            </tr>
          </tfoot>
        </table>
      `;

      const tableRows =
        sec.filteredList.length === 0
          ? `<tr><td colspan="9" style="text-align:center;padding:20px;font-style:italic;">উক্ত স্টেট ক্যাটাগরিতে বর্তমানে কোনো সদস্য অন্তর্ভুক্ত নেই। (No personnel listed under this state)</td></tr>`
          : sec.filteredList
              .map((person, index) => {
                const isSailor = person.type === 'sailor';
                const formattedPNo = isSailor ? `নৌ/ ${person.pNo}` : `P.No ${person.pNo}`;
                const statusKey = (person.serviceStatus || 'present') as StateCategoryKey;
                const stateLabel = STATE_CONFIG[statusKey]?.statusLabelBn || 'কর্মস্থলে উপস্থিত';
                const remarks =
                  person.statusRemarks ||
                  (statusKey === 'present'
                    ? 'উপস্থিত'
                    : 'রেগুলেটিং অফিস কর্তৃক স্টেট চিহ্নিত');
                return `
                  <tr>
                    <td style="text-align:center;">${index + 1}</td>
                    <td style="font-weight:bold;white-space:nowrap;">${escapeHtml(formattedPNo)}</td>
                    <td style="white-space:nowrap;">${escapeHtml(person.rankBn || person.rank)}</td>
                    <td><strong>${escapeHtml(person.nameBn)}</strong><br/><span style="font-size:9.5px;">${escapeHtml(person.nameEn)}</span></td>
                    <td>${escapeHtml(person.branchBn)}${person.appointmentBn ? `<br/><span style="font-size:9.5px;">(${escapeHtml(person.appointmentBn)})</span>` : ''}</td>
                    <td style="text-align:center;font-weight:bold;">${escapeHtml(stateLabel)}</td>
                    <td style="text-align:center;white-space:nowrap;">${person.statusIncidentDate ? escapeHtml(formatDateDMY(person.statusIncidentDate)) : '-'}</td>
                    <td>${escapeHtml(person.statusGxoRef || '-')}</td>
                    <td>${escapeHtml(remarks)}</td>
                  </tr>
                `;
              })
              .join('');

      const detailedBodyHtml = `
        <table>
          <thead>
            <tr>
              <th style="text-align:center;width:34px;">ক্রঃ নং</th>
              <th>নৌ / পি.নং</th>
              <th>পদবি</th>
              <th>নৌ সদস্যের নাম</th>
              <th>শাখা ও নিযুক্তি</th>
              <th style="text-align:center;">বর্তমান স্টেট</th>
              <th style="text-align:center;">কার্যকর তারিখ</th>
              <th>আদেশ / জিএক্সও</th>
              <th>মন্তব্য / বিস্তারিত বিবরণ</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4" style="text-align:right;font-weight:bold;">তালিকাভুক্ত সংখ্যা:</td>
              <td colspan="5" style="font-weight:bold;">
                ${sec.filteredList.length} জন (${escapeHtml(currentMeta.titleBn)}) · মোট জনবল: ${scopeStats.total} জন | উপস্থিত: ${scopeStats.present} জন (${scopeStats.presentPercent}%) | ছুটিতে: ${scopeStats.leave} জন (${scopeStats.leavePercent}%)
              </td>
            </tr>
          </tfoot>
        </table>
      `;

      const breakStyle =
        secIndex < totalSections - 1 && !isWordDoc
          ? 'page-break-after: always; break-after: page;'
          : '';
      const wordBreak =
        secIndex < totalSections - 1 && isWordDoc
          ? '<br clear="all" style="page-break-before:always" />'
          : '';

      return `
        <div style="${breakStyle}">
          <div class="header">
            <div style="font-size:10.5px;font-weight:bold;">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · প্রতিরক্ষা মন্ত্রণালয়</div>
            <div style="font-size:15px;font-weight:bold;">বাংলাদেশ নৌবাহিনী (BANGLADESH NAVY)</div>
            <div style="font-size:12px;font-weight:bold;">বাঃ নৌঃ জাঃ নির্ভীক · রেগুলেটিং অফিস (REGULATING OFFICE)</div>
            <div class="title-box">
              <div style="font-size:14px;font-weight:bold;">${escapeHtml(headerTitleBn)}</div>
              <div style="font-size:9.5px;font-weight:bold;">${escapeHtml(headerTitleEn)}</div>
            </div>
            <div class="meta">
              <span>শ্রেণি: <u>${escapeHtml(sec.scopeTagBn)}</u></span>
              <span>কিসের স্টেট: <u>${sheetMode === 'shortcut' ? 'শর্টকাট সংখ্যা স্টেট' : escapeHtml(currentMeta.titleBn)}</u></span>
              <span>তারিখ ও সময়: ${escapeHtml(todayStr)} (${escapeHtml(nowTime)})</span>
              <span>মোট: ${scopeStats.total} | উপস্থিত: ${scopeStats.present} (${scopeStats.presentPercent}%) | ছুটিতে: ${scopeStats.leave} জন (${scopeStats.leavePercent}%)</span>
            </div>
          </div>
          ${sheetMode === 'shortcut' ? shortcutBodyHtml : detailedBodyHtml}
          <p style="font-size:9.5px;font-style:italic;margin-top:6px;">
            * বাঃ নৌঃ জাঃ নির্ভীক এর রেগুলেটিং অফিস কর্তৃক অফিশিয়াল রেকর্ড ও রোল কলের তথ্যের ভিত্তিতে প্রস্তুত ও প্রতিপাদিত (A4 Landscape)।
          </p>
          <div class="footer-sigs">
            <div class="sig-col"><strong>প্রস্তুতকারী</strong><br/>রেগুলেটিং রাইটার / চিফ পিও (রেগ)<br/>বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: ${escapeHtml(todayStr)}</div>
            <div class="sig-col"><strong>রেগুলেটিং অফিসার</strong><br/>লেফটেন্যান্ট কমান্ডার / লেফটেন্যান্ট, বিএন<br/>বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: ${escapeHtml(todayStr)}</div>
            <div class="sig-col"><strong>নির্বাহী কর্মকর্তা (XO)</strong><br/>কমান্ডার / লেঃ কমান্ডার, বিএন<br/>বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: ${escapeHtml(todayStr)}</div>
          </div>
        </div>
        ${wordBreak}
      `;
    };

    const wordXml = isWordDoc
      ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->`
      : '';

    return `<!DOCTYPE html>
<html lang="bn" ${isWordDoc ? 'xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"' : ''}>
<head>
  <meta charset="utf-8" />
  <title>নৌ পার্সোনেল স্টেট শীট (${escapeHtml(todayStr)})</title>
  ${wordXml}
  <style>
    @page { size: A4 landscape; margin: 9mm 10mm; }
    @page Section1 { size: 11.69in 8.27in; mso-page-orientation: landscape; margin: 0.35in 0.4in; }
    div.Section1 { page: Section1; }
    * { box-sizing: border-box; }
    body, table, th, td, p, div, span { font-family: 'Calibri', 'Nikosh', 'NikoshBAN', 'Noto Sans Bengali', 'Noto Serif Bengali', sans-serif; mso-ascii-font-family: Calibri; mso-hansi-font-family: Calibri; mso-cs-font-family: Nikosh; mso-bidi-font-family: Nikosh; }
    body { color: #000; background: #fff; margin: 0; padding: 6px; font-size: 10.5px; }
    .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 6px; margin-bottom: 8px; }
    .title-box { display: inline-block; border: 2px solid #000; padding: 4px 18px; margin: 4px 0; }
    .meta { display: flex; justify-content: space-between; font-size: 10px; font-weight: bold; margin-top: 4px; flex-wrap: wrap; gap: 6px; }
    table { width: 100%; border-collapse: collapse; border: 2px solid #000; font-size: 10px; }
    th, td { border: 1px solid #000; padding: 4px 5px; vertical-align: middle; text-align: left; }
    th { background: #fff; font-weight: bold; }
    tr { page-break-inside: avoid; }
    .footer-sigs { display: flex; justify-content: space-between; margin-top: ${sheetMode === 'shortcut' ? '24px' : '34px'}; text-align: center; font-size: 10.5px; page-break-inside: avoid; }
    .sig-col { width: 30%; border-top: 1px solid #000; padding-top: 4px; }
  </style>
</head>
<body>
<div class="Section1">
  ${sheetSections.map((sec, idx) => renderSectionHtml(sec, idx, sheetSections.length)).join('')}
</div>
</body>
</html>`;
  };

  const handlePrint = () => {
    try {
      const htmlContent = buildStandaloneSheetHtml(false);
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
        doc.write(htmlContent);
        doc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            window.print();
          }
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          }, 1500);
        }, 250);
        return;
      }
    } catch {
      // fallback
    }
    window.print();
  };

  const fileSuffix =
    personnelTypeFilter === 'officer'
      ? 'Officers'
      : personnelTypeFilter === 'sailor'
      ? 'Sailors'
      : personnelTypeFilter === 'separate'
      ? 'Officers_And_Sailors_Separate'
      : 'All';

  const handleDownloadWordDoc = () => {
    const htmlContent = buildStandaloneSheetHtml(true);
    const blob = new Blob(['\uFEFF' + htmlContent], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Navy_State_${sheetMode}_${fileSuffix}_${todayStr.replace(/\//g, '-')}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPrintableHtml = () => {
    const htmlContent = buildStandaloneSheetHtml(false);
    const blob = new Blob(['\uFEFF' + htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Navy_State_${sheetMode}_${fileSuffix}_${todayStr.replace(/\//g, '-')}_Print.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTable = () => {
    const offStats = computeBreakdown(officersAll);
    const sailStats = computeBreakdown(sailorsAll);
    const totStats = computeBreakdown(rankScopedList);

    if (sheetMode === 'shortcut') {
      const headers = [
        'শ্রেণি',
        'মোট জনবল',
        'উপস্থিত (%)',
        'মোট অনুপস্থিত',
        'অনুপস্থিত (Absent)',
        'ছুটিতে',
        'ছুটির হার (%)',
        'টিএডি',
        'অবৈধ ঘাঁটি ত্যাগ',
        'পলায়ন',
        'হাসপাতাল',
        'কাস্টডি',
      ];
      const toRow = (label: string, s: BreakdownStats) =>
        [
          label,
          s.total,
          `${s.present} (${s.presentPercent}%)`,
          s.totalAbsent,
          s.absent,
          s.leave,
          `${s.leavePercent}%`,
          s.tyDuty,
          s.breakOut,
          s.awol,
          s.hospital,
          s.custody,
        ].join('\t');

      const rows =
        personnelTypeFilter === 'officer'
          ? [toRow('কর্মকর্তা', offStats)]
          : personnelTypeFilter === 'sailor'
          ? [toRow('নাবিক', sailStats)]
          : [toRow('কর্মকর্তা', offStats), toRow('নাবিক', sailStats), toRow('সর্বমোট', totStats)];

      const tsvContent =
        `দৈনিক পার্সোনেল শর্টকাট সংখ্যাসারণী স্টেট (${fileSuffix})\nতারিখ: ${todayStr} ${nowTime}\n\n` +
        [headers.join('\t'), ...rows].join('\n');
      navigator.clipboard.writeText(tsvContent).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
      return;
    }

    const headers = [
      'ক্রঃ নং',
      'নৌ/ব্যক্তিগত নং',
      'পদবি',
      'নাম (বাংলা)',
      'নাম (ইংরেজি)',
      'শাখা',
      'নিযুক্তি',
      'বর্তমান স্টেট',
      'কার্যকর তারিখ',
      'রেফারেন্স/GXO',
      'মন্তব্য',
    ];
    const rows = filteredPersonnel.map((p, index) => {
      const isSailor = p.type === 'sailor';
      const pNoFormatted = isSailor ? `নৌ/ ${p.pNo}` : `P.No ${p.pNo}`;
      const statusKey = (p.serviceStatus || 'present') as StateCategoryKey;
      const stateLabel = STATE_CONFIG[statusKey]?.statusLabelBn || 'কর্মস্থলে উপস্থিত';
      const incDate = p.statusIncidentDate ? formatDateDMY(p.statusIncidentDate) : '-';
      const refGxo = p.statusGxoRef || '-';
      const remarks =
        p.statusRemarks || (statusKey === 'present' ? 'উপস্থিত' : 'স্টেট চিহ্নিত');

      return [
        (index + 1).toString(),
        pNoFormatted,
        p.rankBn || p.rank || '',
        p.nameBn || '',
        p.nameEn || '',
        p.branchBn || '',
        p.appointmentBn || '',
        stateLabel,
        incDate,
        refGxo,
        remarks,
      ].join('\t');
    });

    const tsvContent =
      `${currentMeta.sheetHeaderBn} (${fileSuffix})\nতারিখ: ${todayStr} ${nowTime} | ছুটির হার: ${totStats.leavePercent}%\n\n` +
      [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard.writeText(tsvContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleExportCSV = () => {
    const offStats = computeBreakdown(officersAll);
    const sailStats = computeBreakdown(sailorsAll);
    const totStats = computeBreakdown(rankScopedList);

    if (sheetMode === 'shortcut') {
      const headers = [
        'Category',
        'Total Strength',
        'Present',
        'Present %',
        'Total Away',
        'Absent',
        'On Leave',
        'Leave %',
        'Ty Duty',
        'Breaking Out',
        'AWOL',
        'Hospitalized',
        'Custody',
      ];
      const toCsv = (label: string, s: BreakdownStats) =>
        [
          label,
          s.total,
          s.present,
          `${s.presentPercent}%`,
          s.totalAbsent,
          s.absent,
          s.leave,
          `${s.leavePercent}%`,
          s.tyDuty,
          s.breakOut,
          s.awol,
          s.hospital,
          s.custody,
        ].join(',');
      const rows =
        personnelTypeFilter === 'officer'
          ? [toCsv('Officers', offStats)]
          : personnelTypeFilter === 'sailor'
          ? [toCsv('Sailors', sailStats)]
          : [toCsv('Officers', offStats), toCsv('Sailors', sailStats), toCsv('Total', totStats)];

      const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Navy_Shortcut_State_${fileSuffix}_${todayStr.replace(/\//g, '-')}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = [
      'Sl No',
      'Official / P.No',
      'Rank',
      'Name (Bn)',
      'Name (En)',
      'Branch',
      'Appointment',
      'Current State',
      'Incident Date',
      'GXO Reference',
      'Remarks',
    ];
    const rows = filteredPersonnel.map((p, index) => {
      const isSailor = p.type === 'sailor';
      const pNoFormatted = isSailor ? `নৌ/${p.pNo}` : `P.No ${p.pNo}`;
      const statusKey = (p.serviceStatus || 'present') as StateCategoryKey;
      const stateLabel = STATE_CONFIG[statusKey]?.statusLabelBn || 'Present';
      const incDate = p.statusIncidentDate ? formatDateDMY(p.statusIncidentDate) : '';
      const refGxo = p.statusGxoRef ? `"${p.statusGxoRef.replace(/"/g, '""')}"` : '';
      const remarks = p.statusRemarks ? `"${p.statusRemarks.replace(/"/g, '""')}"` : '';
      return [
        index + 1,
        `"${pNoFormatted}"`,
        `"${p.rankBn || p.rank || ''}"`,
        `"${p.nameBn || ''}"`,
        `"${p.nameEn || ''}"`,
        `"${p.branchBn || ''}"`,
        `"${p.appointmentBn || ''}"`,
        `"${stateLabel}"`,
        `"${incDate}"`,
        refGxo,
        remarks,
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Navy_Detailed_State_${selectedState}_${fileSuffix}_${todayStr.replace(/\//g, '-')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const modalContent = (
    <div
      id="state-sheet-portal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <div className="state-sheet-dialog bg-white text-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[96vh] flex flex-col overflow-hidden border border-slate-300">
        {/* Interactive Top Control Bar - Strictly Hidden in Print */}
        <div className="no-print bg-slate-900 text-white p-4 border-b border-slate-800 flex flex-col gap-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-amber-400">
                অফিসিয়াল পার্সোনেল স্টেট শীট প্রস্তুত ও প্রিন্ট · A4 Landscape (গ্রাফিক্স ব্যতীত)
              </h2>
              <p className="text-xs text-slate-300">
                কর্মকর্তা ও নাবিক আলাদা আলাদা বা পৃথক পৃষ্ঠায় প্রিন্ট করুন · ছুটির শতকরা হার (%) সহ A4 Landscape ফরম্যাট
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg shadow flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>প্রিন্ট করুন (A4 Landscape)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadWordDoc}
                className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg border border-blue-500 transition-colors cursor-pointer"
              >
                <span>Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPrintableHtml}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg border border-emerald-500 transition-colors cursor-pointer"
              >
                <span>প্রিন্ট ফাইল (.html)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyTable}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors cursor-pointer"
              >
                <span>{copied ? 'কপি হয়েছে!' : 'টেবিল কপি'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors cursor-pointer"
              >
                <span>Excel (CSV)</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-rose-800 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>

          {/* Row 0: Date-Based State Extraction Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-amber-300">
                তারিখ অনুযায়ী স্টেট বের করুন:
              </span>
              <input
                type="date"
                value={activeReportDate}
                max={todayIso}
                onChange={(e) => {
                  if (e.target.value) setActiveReportDate(e.target.value);
                }}
                className="px-2.5 py-1 rounded bg-slate-800 border border-slate-600 text-white font-mono text-xs"
              />
              {sortedDailyStates.length > 0 && (
                <select
                  value={activeReportDate}
                  onChange={(e) => {
                    if (e.target.value) setActiveReportDate(e.target.value);
                  }}
                  className="px-2.5 py-1 rounded bg-slate-800 border border-slate-600 text-white text-xs"
                >
                  {!sortedDailyStates.some((d) => d.date === todayIso) && (
                    <option value={todayIso}>আজ ({formatDateDMY(todayIso)} — চলমান)</option>
                  )}
                  {sortedDailyStates.map((ds) => (
                    <option key={ds.id} value={ds.date}>
                      {formatDateDMY(ds.date)} (কর্মকর্তা {ds.summary.officersPresent}/
                      {ds.summary.officersTotal} · নাবিক {ds.summary.sailorsPresent}/
                      {ds.summary.sailorsTotal})
                    </option>
                  ))}
                </select>
              )}
              {!isTodayActive && (
                <button
                  type="button"
                  onClick={() => setActiveReportDate(todayIso)}
                  className="px-2.5 py-1 bg-blue-700 hover:bg-blue-600 text-white rounded text-[11px] font-bold cursor-pointer"
                >
                  আজকের তারিখ
                </button>
              )}
            </div>
            <div className="text-[11px]">
              {isTodayActive ? (
                <span className="px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-200 border border-emerald-700 font-semibold">
                  তারিখ: {todayStr} (আজকের রোল)
                </span>
              ) : activeDailyRecord ? (
                <span className="px-2 py-0.5 rounded bg-indigo-900/70 text-indigo-200 border border-indigo-700 font-semibold">
                  তারিখ: {todayStr} (সংরক্ষিত স্টেট)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-rose-900/80 text-rose-200 border border-rose-700 font-semibold">
                  {todayStr} তারিখে সংরক্ষিত স্টেট পাওয়া যায়নি
                </span>
              )}
            </div>
          </div>

          {/* Row 1: Two-Mode Selector + Officer/Sailor Separate Print Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-amber-300">স্টেট ধরন:</span>
              <button
                type="button"
                onClick={() => setSheetMode('detailed')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  sheetMode === 'detailed'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                ১ম। বিস্তারিত স্টেট (সদস্য তালিকা)
              </button>
              <button
                type="button"
                onClick={() => setSheetMode('shortcut')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  sheetMode === 'shortcut'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                ২য়। শর্টকাট স্টেট (শুধুমাত্র সংখ্যা · ১ পৃষ্ঠা)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-blue-300">প্রিন্ট শ্রেণি:</span>
              <button
                type="button"
                onClick={() => setPersonnelTypeFilter('officer')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  personnelTypeFilter === 'officer'
                    ? 'bg-blue-500 text-white shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                শুধুমাত্র কর্মকর্তা ({officersAll.length})
              </button>
              <button
                type="button"
                onClick={() => setPersonnelTypeFilter('sailor')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  personnelTypeFilter === 'sailor'
                    ? 'bg-blue-500 text-white shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                শুধুমাত্র নাবিক ({sailorsAll.length})
              </button>
              <button
                type="button"
                onClick={() => setPersonnelTypeFilter('separate')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  personnelTypeFilter === 'separate'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
                title="পৃষ্ঠা ১-এ কর্মকর্তা ও পৃষ্ঠা ২-এ নাবিকদের আলাদা আলাদা স্টেট প্রিন্ট"
              >
                আলাদা আলাদা ২ পৃষ্ঠায় (কর্মকর্তা + নাবিক)
              </button>
              <button
                type="button"
                onClick={() => setPersonnelTypeFilter('all')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  personnelTypeFilter === 'all'
                    ? 'bg-slate-600 text-white shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                সকল সমন্বিত ({effectivePersonnelList.length})
              </button>
            </div>
          </div>

          {/* Row 2: State Category Switcher (shown in Detailed Mode) */}
          {sheetMode === 'detailed' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 pr-1">স্টেট নির্বাচন:</span>
              {(
                [
                  'all',
                  'absent',
                  'all_absent',
                  'leave',
                  'ty_duty',
                  'break_out',
                  'awol',
                  'hospital',
                  'custody',
                  'present',
                ] as StateCategoryKey[]
              ).map((stKey) => {
                const meta = STATE_CONFIG[stKey];
                const count =
                  stKey === 'all'
                    ? rankScopedList.length
                    : stKey === 'all_absent'
                    ? rankScopedList.filter((p) => (p.serviceStatus || 'present') !== 'present').length
                    : rankScopedList.filter((p) => (p.serviceStatus || 'present') === stKey).length;

                const isSelected = selectedState === stKey;

                return (
                  <button
                    key={stKey}
                    type="button"
                    onClick={() => setSelectedState(stKey)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 font-bold shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {meta.titleBn} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Printable Sheet Preview: PURE TABLE, STRICTLY NO GRAPHICS (A4 Landscape) */}
        <div className="state-sheet-scroll flex-1 overflow-y-auto p-6 sm:p-8 bg-white text-black font-serif space-y-10 print:space-y-0">
          {sheetSections.map((sec, secIdx) => {
            const scopeStats = computeBreakdown(sec.baseList);
            const offStats = computeBreakdown(sec.baseList.filter((p) => p.type === 'officer'));
            const sailStats = computeBreakdown(sec.baseList.filter((p) => p.type === 'sailor'));

            const prefixBn =
              sec.scopeType === 'officer'
                ? 'কর্মকর্তাদের '
                : sec.scopeType === 'sailor'
                ? 'নাবিকদের '
                : '';
            const prefixEn =
              sec.scopeType === 'officer'
                ? 'OFFICERS '
                : sec.scopeType === 'sailor'
                ? 'SAILORS '
                : '';

            return (
              <div
                key={sec.id}
                className={
                  secIdx < sheetSections.length - 1
                    ? 'state-separate-section-1 pb-8 border-b-4 border-dashed border-slate-300 print:border-none print:pb-0'
                    : ''
                }
              >
                {sheetSections.length > 1 && (
                  <div className="no-print mb-2 px-3 py-1 bg-slate-900 text-amber-300 text-xs font-sans font-bold rounded flex justify-between">
                    <span>পৃষ্ঠা {secIdx + 1} / {sheetSections.length}: {sec.scopeTagBn}</span>
                    <span>A4 Landscape</span>
                  </div>
                )}

                {/* Top Sheet Header */}
                <div className="text-center space-y-1 pb-3 mb-3 border-b-2 border-black">
                  <div className="text-xs uppercase tracking-widest font-sans font-bold text-black">
                    গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · প্রতিরক্ষা মন্ত্রণালয়
                  </div>
                  <div className="text-base font-bold text-black tracking-wide">
                    বাংলাদেশ নৌবাহিনী (BANGLADESH NAVY)
                  </div>
                  <div className="text-xs font-semibold text-black">
                    বাঃ নৌঃ জাঃ নির্ভীক · রেগুলেটিং অফিস (REGULATING OFFICE)
                  </div>

                  <div className="pt-1">
                    <div className="inline-block border-2 border-black px-6 py-1 my-1">
                      <h1 className="text-sm sm:text-base font-extrabold text-black font-sans uppercase tracking-tight">
                        {sheetMode === 'shortcut'
                          ? `${prefixBn}দৈনিক পার্সোনেল শর্টকাট সংখ্যাসারণী স্টেট (১ পৃষ্ঠা)`
                          : `${prefixBn}${currentMeta.sheetHeaderBn}`}
                      </h1>
                      <div className="text-[10px] font-bold text-black font-mono tracking-wider">
                        {sheetMode === 'shortcut'
                          ? `${prefixEn}DAILY PERSONNEL SHORTCUT NUMERIC SUMMARY STATE (A4 LANDSCAPE)`
                          : `${prefixEn}${currentMeta.sheetHeaderEn}`}
                      </div>
                    </div>
                  </div>

                  {/* Metadata Bar Including Leave Percentage */}
                  <div className="flex flex-wrap items-center justify-between text-xs font-sans font-semibold pt-1.5 px-1 text-black gap-2">
                    <div>
                      <span>পদবি শ্রেণি: </span>
                      <span className="font-bold underline">{sec.scopeTagBn}</span>
                    </div>
                    <div>
                      <span>কিসের স্টেট: </span>
                      <span className="font-bold underline">
                        {sheetMode === 'shortcut' ? 'শর্টকাট সংখ্যাসারণী স্টেট' : currentMeta.titleBn}
                      </span>
                    </div>
                    <div>
                      <span>তারিখ ও সময়: </span>
                      <span className="font-bold font-mono">
                        {todayStr} ({nowTime})
                      </span>
                    </div>
                    <div className="font-mono font-bold">
                      মোট: {scopeStats.total} | উপস্থিত: {scopeStats.present} ({scopeStats.presentPercent}%) | ছুটিতে: {scopeStats.leave} জন ({scopeStats.leavePercent}%)
                    </div>
                  </div>
                </div>

                {sheetMode === 'shortcut' ? (
                  /* ================= MODE 2: SHORTCUT STATE (1-PAGE NUMERIC SUMMARY) ================= */
                  <div className="space-y-4 font-sans text-black">
                    <div>
                      <div className="text-xs font-bold underline mb-1.5">
                        সারণি-১: {sec.scopeTagBn} — উপস্থিতি, ছুটি (%) ও অনুপস্থিতির সংখ্যাসারণী (শুধুমাত্র সংখ্যা)
                      </div>
                      <table className="w-full border-collapse border-2 border-black text-xs text-black">
                        <thead>
                          <tr className="border-b-2 border-black bg-white">
                            <th className="border border-black p-1.5 text-left font-bold">সদস্যের শ্রেণি</th>
                            <th className="border border-black p-1.5 text-center font-bold">মোট জনবল</th>
                            <th className="border border-black p-1.5 text-center font-bold">উপস্থিত (%)</th>
                            <th className="border border-black p-1.5 text-center font-bold">মোট অনুপস্থিত</th>
                            <th className="border border-black p-1.5 text-center font-bold">অনুপস্থিত (Absent)</th>
                            <th className="border border-black p-1.5 text-center font-bold">ছুটিতে (Leave)</th>
                            <th className="border border-black p-1.5 text-center font-bold">ছুটির হার (%)</th>
                            <th className="border border-black p-1.5 text-center font-bold">টিএডি (Ty Duty)</th>
                            <th className="border border-black p-1.5 text-center font-bold">ঘাঁটি ত্যাগ</th>
                            <th className="border border-black p-1.5 text-center font-bold">পলায়ন (AWOL)</th>
                            <th className="border border-black p-1.5 text-center font-bold">হাসপাতাল</th>
                            <th className="border border-black p-1.5 text-center font-bold">কাস্টডি</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sec.scopeType === 'all' ? (
                            <>
                              <tr>
                                <td className="border border-black p-1.5 font-bold">কর্মকর্তা (Officers)</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{offStats.total}</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">
                                  {offStats.present} ({offStats.presentPercent}%)
                                </td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{offStats.totalAbsent}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.absent}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.leave}</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{offStats.leavePercent}%</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.tyDuty}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.breakOut}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.awol}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.hospital}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{offStats.custody}</td>
                              </tr>
                              <tr>
                                <td className="border border-black p-1.5 font-bold">নাবিক (Sailors)</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{sailStats.total}</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">
                                  {sailStats.present} ({sailStats.presentPercent}%)
                                </td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{sailStats.totalAbsent}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.absent}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.leave}</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{sailStats.leavePercent}%</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.tyDuty}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.breakOut}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.awol}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.hospital}</td>
                                <td className="border border-black p-1.5 text-center font-mono">{sailStats.custody}</td>
                              </tr>
                            </>
                          ) : (
                            <tr>
                              <td className="border border-black p-1.5 font-bold">{sec.scopeTagBn}</td>
                              <td className="border border-black p-1.5 text-center font-mono font-bold">{scopeStats.total}</td>
                              <td className="border border-black p-1.5 text-center font-mono font-bold">
                                {scopeStats.present} ({scopeStats.presentPercent}%)
                              </td>
                              <td className="border border-black p-1.5 text-center font-mono font-bold">{scopeStats.totalAbsent}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.absent}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.leave}</td>
                              <td className="border border-black p-1.5 text-center font-mono font-bold">{scopeStats.leavePercent}%</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.tyDuty}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.breakOut}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.awol}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.hospital}</td>
                              <td className="border border-black p-1.5 text-center font-mono">{scopeStats.custody}</td>
                            </tr>
                          )}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-black font-bold bg-white">
                            <td className="border border-black p-1.5">সর্বমোট</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.total}</td>
                            <td className="border border-black p-1.5 text-center font-mono">
                              {scopeStats.present} ({scopeStats.presentPercent}%)
                            </td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.totalAbsent}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.absent}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.leave}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.leavePercent}%</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.tyDuty}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.breakOut}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.awol}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.hospital}</td>
                            <td className="border border-black p-1.5 text-center font-mono">{scopeStats.custody}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    <div>
                      <div className="text-xs font-bold underline mb-1.5">
                        সারণি-২: অনুপস্থিতি ও ছুটির কারণভিত্তিক শতাংশ (%) সারসংক্ষেপ
                      </div>
                      <table className="w-full border-collapse border-2 border-black text-xs text-black">
                        <thead>
                          <tr className="border-b-2 border-black bg-white">
                            <th className="border border-black p-1.5 text-center w-12 font-bold">ক্রঃ নং</th>
                            <th className="border border-black p-1.5 text-left font-bold">
                              অনুপস্থিতি / ছুটির কারণ
                            </th>
                            {sec.scopeType === 'all' && (
                              <>
                                <th className="border border-black p-1.5 text-center w-24 font-bold">কর্মকর্তা (জন)</th>
                                <th className="border border-black p-1.5 text-center w-24 font-bold">নাবিক (জন)</th>
                              </>
                            )}
                            <th className="border border-black p-1.5 text-center w-28 font-bold">মোট সংখ্যা (জন)</th>
                            <th className="border border-black p-1.5 text-center w-28 font-bold">মোট শক্তির (%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ABSENCE_REASON_ROWS.map((row, idx) => {
                            const offVal = offStats[row.key];
                            const sailVal = sailStats[row.key];
                            const totVal = scopeStats[row.key];
                            const pct = calcPct(totVal, scopeStats.total);
                            return (
                              <tr key={row.key}>
                                <td className="border border-black p-1.5 text-center font-mono">{idx + 1}</td>
                                <td className="border border-black p-1.5 font-medium">{row.label}</td>
                                {sec.scopeType === 'all' && (
                                  <>
                                    <td className="border border-black p-1.5 text-center font-mono">{offVal}</td>
                                    <td className="border border-black p-1.5 text-center font-mono">{sailVal}</td>
                                  </>
                                )}
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{totVal}</td>
                                <td className="border border-black p-1.5 text-center font-mono font-bold">{pct}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-black font-bold bg-white">
                            <td colSpan={2} className="border border-black p-1.5 text-right">
                              সর্বমোট অনুপস্থিত / বাইরে (ছুটিতে: {scopeStats.leave} জন / {scopeStats.leavePercent}%):
                            </td>
                            {sec.scopeType === 'all' && (
                              <>
                                <td className="border border-black p-1.5 text-center font-mono">
                                  {offStats.totalAbsent} জন
                                </td>
                                <td className="border border-black p-1.5 text-center font-mono">
                                  {sailStats.totalAbsent} জন
                                </td>
                              </>
                            )}
                            <td className="border border-black p-1.5 text-center font-mono">
                              {scopeStats.totalAbsent} জন
                            </td>
                            <td className="border border-black p-1.5 text-center font-mono">
                              {calcPct(scopeStats.totalAbsent, scopeStats.total)}%
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ) : (
                  /* ================= MODE 1: DETAILED STATE ================= */
                  <table className="w-full border-collapse border-2 border-black text-xs font-sans text-black">
                    <thead>
                      <tr className="border-b-2 border-black bg-white">
                        <th className="border border-black p-2 text-center w-10 font-bold">ক্রঃ নং</th>
                        <th className="border border-black p-2 text-left w-24 font-bold whitespace-nowrap">
                          নৌ / পি.নং
                        </th>
                        <th className="border border-black p-2 text-left w-28 font-bold whitespace-nowrap">
                          পদবি
                        </th>
                        <th className="border border-black p-2 text-left font-bold">নৌ সদস্যের নাম</th>
                        <th className="border border-black p-2 text-left w-28 font-bold">শাখা ও নিযুক্তি</th>
                        <th className="border border-black p-2 text-center w-28 font-bold whitespace-nowrap">
                          বর্তমান স্টেট
                        </th>
                        <th className="border border-black p-2 text-center w-24 font-bold whitespace-nowrap">
                          কার্যকর / গমনের তারিখ
                        </th>
                        <th className="border border-black p-2 text-left w-28 font-bold">আদেশ / জিএক্সও</th>
                        <th className="border border-black p-2 text-left font-bold">মন্তব্য / বিস্তারিত বিবরণ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.filteredList.length === 0 ? (
                        <tr>
                          <td
                            colSpan={9}
                            className="border border-black p-8 text-center text-sm font-semibold italic text-black"
                          >
                            উক্ত স্টেট ক্যাটাগরিতে বর্তমানে কোনো সদস্য অন্তর্ভুক্ত নেই। (No personnel listed under this state)
                          </td>
                        </tr>
                      ) : (
                        sec.filteredList.map((person, index) => {
                          const isSailor = person.type === 'sailor';
                          const formattedPNo = isSailor ? `নৌ/ ${person.pNo}` : `P.No ${person.pNo}`;
                          const statusKey = (person.serviceStatus || 'present') as StateCategoryKey;
                          const stateLabel = STATE_CONFIG[statusKey]?.statusLabelBn || 'কর্মস্থলে উপস্থিত';

                          return (
                            <tr key={person.pNo} className="border-b border-black">
                              <td className="border border-black p-1.5 text-center font-mono font-semibold">
                                {index + 1}
                              </td>
                              <td className="border border-black p-1.5 font-mono font-bold whitespace-nowrap">
                                {formattedPNo}
                              </td>
                              <td className="border border-black p-1.5 font-semibold whitespace-nowrap">
                                {person.rankBn || person.rank}
                              </td>
                              <td className="border border-black p-1.5">
                                <div className="font-bold text-black">{person.nameBn}</div>
                                <div className="text-[10px] font-mono text-black">{person.nameEn}</div>
                              </td>
                              <td className="border border-black p-1.5">
                                <div>{person.branchBn}</div>
                                {person.appointmentBn && (
                                  <div className="text-[10px] text-black">({person.appointmentBn})</div>
                                )}
                              </td>
                              <td className="border border-black p-1.5 text-center font-bold whitespace-nowrap">
                                {stateLabel}
                              </td>
                              <td className="border border-black p-1.5 text-center font-mono whitespace-nowrap">
                                {person.statusIncidentDate ? formatDateDMY(person.statusIncidentDate) : '-'}
                              </td>
                              <td className="border border-black p-1.5 font-mono text-[11px]">
                                {person.statusGxoRef || '-'}
                              </td>
                              <td className="border border-black p-1.5 text-[11px] leading-tight">
                                {person.statusRemarks ||
                                  (statusKey === 'present'
                                    ? 'উপস্থিত'
                                    : 'রেগুলেটিং অফিস কর্তৃক স্টেট চিহ্নিত')}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-black bg-white font-bold">
                        <td colSpan={4} className="border border-black p-2 text-right font-sans">
                          তালিকাভুক্ত সদস্য ও ছুটির হার:
                        </td>
                        <td colSpan={5} className="border border-black p-2 text-left font-mono font-bold">
                          {sec.filteredList.length} জন ({currentMeta.titleBn}) · মোট: {scopeStats.total} জন | উপস্থিত: {scopeStats.present} ({scopeStats.presentPercent}%) | ছুটিতে: {scopeStats.leave} জন ({scopeStats.leavePercent}%)
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}

                {/* Official Endorsement & Verification Footer */}
                <div className="mt-4 pt-3 text-xs font-sans text-black">
                  <div className="mb-2 italic text-[11px]">
                    * এই স্টেট শীটটি বাঃ নৌঃ জাঃ নির্ভীক এর রেগুলেটিং অফিস কর্তৃক অফিশিয়াল রেকর্ড ও রোল কলের তথ্যের ভিত্তিতে সঠিকভাবে প্রস্তুত ও প্রতিপাদিত (A4 Landscape)।
                  </div>

                  <div className={`grid grid-cols-3 gap-6 ${sheetMode === 'shortcut' ? 'pt-8' : 'pt-14'} text-center text-xs font-sans`}>
                    <div>
                      <div className="border-t border-black pt-1 mx-4">
                        <div className="font-bold text-black">প্রস্তুতকারী</div>
                        <div className="text-[11px] text-black">রেগুলেটিং রাইটার / চিফ পিও (রেগ)</div>
                        <div className="text-[10.5px] text-black">বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: {todayStr}</div>
                      </div>
                    </div>

                    <div>
                      <div className="border-t border-black pt-1 mx-4">
                        <div className="font-bold text-black">রেগুলেটিং অফিসার</div>
                        <div className="text-[11px] text-black">লেফটেন্যান্ট কমান্ডার / লেফটেন্যান্ট, বিএন</div>
                        <div className="text-[10.5px] text-black">বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: {todayStr}</div>
                      </div>
                    </div>

                    <div>
                      <div className="border-t border-black pt-1 mx-4">
                        <div className="font-bold text-black">নির্বাহী কর্মকর্তা (XO)</div>
                        <div className="text-[11px] text-black">কমান্ডার / লেঃ কমান্ডার, বিএন</div>
                        <div className="text-[10.5px] text-black">বাঃ নৌঃ জাঃ নির্ভীক · তারিখ: {todayStr}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
