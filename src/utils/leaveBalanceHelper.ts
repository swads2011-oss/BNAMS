import { Application, RankType } from '../types/navy';

export interface LeaveBalanceInfo {
  totalQuota: number;
  takenDays: number;
  remainingBalance: number;
  personnelType: RankType;
  history: {
    appId: string;
    trackingNumber: string;
    leaveDays: number;
    startDate?: string;
    endDate?: string;
    status: string;
  }[];
}

/**
 * Official Bangladesh Navy Privilege Leave (PL) Quota:
 * - Officer: 30 days per calendar year (কর্মকর্তা: ৩০ দিন)
 * - Sailor: 60 days per calendar year (নাবিক: ৬০ দিন)
 */
export function getPrivilegeLeaveQuota(personnelType: RankType): number {
  return personnelType === 'officer' ? 30 : 60;
}

/**
 * Calculates current Privilege Leave (PL - সুবিধাজনক ছুটি) balance for an applicant
 */
export function calculatePersonnelPLBalance(
  pNo: string,
  personnelType: RankType,
  applications: Application[],
  targetYear: number = new Date().getFullYear()
): LeaveBalanceInfo {
  const totalQuota = getPrivilegeLeaveQuota(personnelType);

  if (!pNo) {
    return {
      totalQuota,
      takenDays: 0,
      remainingBalance: totalQuota,
      personnelType,
      history: [],
    };
  }

  // Filter applications for this applicant in the given year
  const userLeaveApps = applications.filter((app) => {
    if (app.applicant.pNo.toLowerCase() !== pNo.toLowerCase()) return false;
    if (app.category !== 'leave') return false;
    if (app.status === 'rejected') return false; // Rejected leave does not count against balance

    // Check if it's Privilege Leave (PL / সুবিধাজনক ছুটি / legacy বার্ষিক ছুটি)
    const typeBn = app.details.leaveTypeBn || '';
    const isPL =
      typeBn.includes('সুবিধাজনক') ||
      typeBn.includes('Privilege') ||
      typeBn.includes('PL') ||
      typeBn.includes('বার্ষিক') ||
      typeBn.includes('Annual');

    if (!isPL) return false;

    // Check year
    const dateStr = app.details.startDate || app.submissionDate;
    if (dateStr) {
      const year = parseInt(dateStr.slice(0, 4), 10);
      if (year && year !== targetYear) return false;
    }

    return true;
  });

  const history = userLeaveApps.map((a) => ({
    appId: a.id,
    trackingNumber: a.trackingNumber,
    leaveDays: Number(a.details.leaveDays) || 0,
    startDate: a.details.startDate,
    endDate: a.details.endDate,
    status: a.status,
  }));

  const takenDays = history.reduce((sum, h) => sum + h.leaveDays, 0);
  const remainingBalance = Math.max(0, totalQuota - takenDays);

  return {
    totalQuota,
    takenDays,
    remainingBalance,
    personnelType,
    history,
  };
}
