import { Application, UserRoleProfile } from '../types/navy';

export interface SailorLeaveRecord {
  appId: string;
  trackingNumber: string;
  pNo: string;
  nameBn: string;
  rankBn: string;
  branchBn: string;
  unitBn: string;
  leaveTypeBn: string;
  leaveDays: number;
  startDate: string;
  endDate: string;
  leaveAddress: string;
  phone: string;
  relievingOfficer: string;
  status: string;
  isCurrentlyActive: boolean;
}

export interface SailorTadRecord {
  appId: string;
  trackingNumber: string;
  pNo: string;
  nameBn: string;
  rankBn: string;
  branchBn: string;
  currentUnitBn: string;
  targetUnitBn: string;
  tadDurationDays: number;
  startDate: string;
  transferReason: string;
  nhqLetterRef: string;
  advanceTaRequired: boolean;
  status: string;
  isCurrentlyActive: boolean;
}

export interface SailorMovementState {
  totalSailorsOnBase: number;
  onLeaveCount: number;
  onTadCount: number;
  presentStrength: number;
  leaveBreakdown: {
    pl: number; // সুবিধাজনক ছুটি (PL)
    cl: number; // নৈমিত্তিক ছুটি (Casual)
    sick: number; // চিকিৎসা ছুটি (Sick)
    exBd: number; // বহির্বিশ্ব ছুটি (Ex-BD)
    other: number;
  };
  tadBreakdownByUnit: Record<string, number>;
  activeLeaveList: SailorLeaveRecord[];
  activeTadList: SailorTadRecord[];
}

/**
 * Computes official daily sailor movement and duty state for Regulating Office
 */
export function calculateSailorMovementState(
  applications: Application[],
  accounts: UserRoleProfile[] = []
): SailorMovementState {
  const sailorAccounts = accounts.filter(
    (a) => a.type === 'sailor' || a.role === 'applicant_sailor' || a.role === 'divisional_officer_sailors'
  );

  const totalSailors = Math.max(sailorAccounts.length, 12); // Base sailor muster roll

  const todayStr = new Date().toISOString().split('T')[0];

  const activeLeaveList: SailorLeaveRecord[] = [];
  const activeTadList: SailorTadRecord[] = [];

  const leaveBreakdown = {
    pl: 0,
    cl: 0,
    sick: 0,
    exBd: 0,
    other: 0,
  };

  const tadBreakdownByUnit: Record<string, number> = {};

  // Track unique sailor P.Numbers
  const sailorsOnLeaveSet = new Set<string>();
  const sailorsOnTadSet = new Set<string>();

  applications.forEach((app) => {
    const isSailor =
      app.applicant.type === 'sailor' ||
      app.applicant.pNo.length > 5 ||
      app.approvalChain.some((c) => c.stage.includes('Sailor') || c.stageBn.includes('নাবিক'));

    if (!isSailor) return;

    // Check Leave
    if (app.category === 'leave') {
      const isApprovedOrPromulgated =
        app.status === 'approved' || app.status === 'promulgated' || app.status === 'under_review';

      if (isApprovedOrPromulgated) {
        const typeBn = app.details.leaveTypeBn || 'সুবিধাজনক ছুটি (PL)';
        const days = app.details.leaveDays || 15;
        const startDate = app.details.startDate || app.submissionDate;
        const endDate =
          app.details.endDate ||
          new Date(Date.now() + days * 86400000).toISOString().split('T')[0];

        // Categorize leave type
        if (typeBn.includes('সুবিধাজনক') || typeBn.includes('PL') || typeBn.includes('Privilege')) {
          leaveBreakdown.pl++;
        } else if (typeBn.includes('নৈমিত্তিক') || typeBn.includes('Casual')) {
          leaveBreakdown.cl++;
        } else if (typeBn.includes('চিকিৎসা') || typeBn.includes('Sick')) {
          leaveBreakdown.sick++;
        } else if (typeBn.includes('বহির্বিশ্ব') || typeBn.includes('Ex-BD')) {
          leaveBreakdown.exBd++;
        } else {
          leaveBreakdown.other++;
        }

        sailorsOnLeaveSet.add(app.applicant.pNo);

        activeLeaveList.push({
          appId: app.id,
          trackingNumber: app.trackingNumber,
          pNo: app.applicant.pNo,
          nameBn: app.applicant.nameBn,
          rankBn: app.applicant.rankBn,
          branchBn: app.applicant.branchBn || 'সাধারণ সার্ভিস',
          unitBn: app.applicant.currentUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
          leaveTypeBn: typeBn,
          leaveDays: days,
          startDate,
          endDate,
          leaveAddress: app.details.leaveAddress || 'স্থায়ী ঠিকানা',
          phone: app.applicant.phone || '01712-000000',
          relievingOfficer: app.details.relievingOfficer || 'অনুপস্থিত',
          status: app.status,
          isCurrentlyActive: true,
        });
      }
    }

    // Check TAD / Temporary Transfer
    const isTad =
      app.category === 'temporary_transfer' ||
      (app.category === 'transfer' && app.details.transferType === 'tad');

    if (isTad) {
      const isApprovedOrActive =
        app.status === 'approved' || app.status === 'promulgated' || app.status === 'under_review';

      if (isApprovedOrActive) {
        const targetUnit = app.details.targetUnitBn || 'বাঃ নৌঃ জাঃ সমুদ্র জয়';
        const duration = app.details.tadDurationDays || 30;
        const startDate = app.details.preferredDate || app.submissionDate;

        tadBreakdownByUnit[targetUnit] = (tadBreakdownByUnit[targetUnit] || 0) + 1;
        sailorsOnTadSet.add(app.applicant.pNo);

        activeTadList.push({
          appId: app.id,
          trackingNumber: app.trackingNumber,
          pNo: app.applicant.pNo,
          nameBn: app.applicant.nameBn,
          rankBn: app.applicant.rankBn,
          branchBn: app.applicant.branchBn || 'সাধারণ সার্ভিস',
          currentUnitBn: app.applicant.currentUnitBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
          targetUnitBn: targetUnit,
          tadDurationDays: duration,
          startDate,
          transferReason: app.details.transferReason || 'অপারেশনাল / প্রশিক্ষণ সহায়তা',
          nhqLetterRef: app.details.nhqLetterRef || '23.02.2626.101.26.105',
          advanceTaRequired: app.details.advanceTaRequired ?? true,
          status: app.status,
          isCurrentlyActive: true,
        });
      }
    }
  });

  const onLeaveCount = sailorsOnLeaveSet.size;
  const onTadCount = sailorsOnTadSet.size;
  const presentStrength = Math.max(0, totalSailors - onLeaveCount - onTadCount);

  return {
    totalSailorsOnBase: totalSailors,
    onLeaveCount,
    onTadCount,
    presentStrength,
    leaveBreakdown,
    tadBreakdownByUnit,
    activeLeaveList,
    activeTadList,
  };
}
