import { Application, OfficialGenformDocument, LeaveTicketDocument, UserRoleProfile } from '../types/navy';
import { formatDateDMY } from './dateHelper';

/**
 * Generates an official Leave Ticket (এফ(এনএল)-২২ / ছুটির ছাড়পত্র)
 * from an approved leave application and its generated Genform (বাঃ নৌঃ ২৩৮).
 */
export function generateLeaveTicketFromGenform(
  app: Application,
  genform: OfficialGenformDocument,
  currentUserAccount?: UserRoleProfile | null
): LeaveTicketDocument {
  const applicant = app.applicant;
  const details = app.details;

  // Calculate Report On date (the day immediately following endDate)
  let reportOnDateFormatted = '';
  if (details.endDate) {
    try {
      const endD = new Date(details.endDate);
      if (!isNaN(endD.getTime())) {
        endD.setDate(endD.getDate() + 1);
        reportOnDateFormatted = formatDateDMY(endD.toISOString().split('T')[0]);
      }
    } catch (e) {
      reportOnDateFormatted = formatDateDMY(details.endDate);
    }
  }

  // Derive age, height, ethnicity from account profile or defaults
  const age = applicant.age || currentUserAccount?.age || '২৯';
  const heightFeet = applicant.heightFeet || currentUserAccount?.heightFeet || '৫';
  const heightInches = applicant.heightInches || currentUserAccount?.heightInches || '৬';
  const ethnicity =
    applicant.ethnicity ||
    applicant.religion ||
    currentUserAccount?.ethnicity ||
    currentUserAccount?.religion ||
    'ইসলাম';

  return {
    id: `leave_ticket_${app.id}_${Date.now()}`,
    formRefBn: 'এফ(এনএল)-২২',
    shipOrBaseBn: applicant.currentUnitBn || genform.shipOrBaseBn || 'বাঃ নৌঃ জাঃ নির্ভীক',
    applicantNameBn: applicant.nameBn,
    applicantPNo: applicant.pNo,
    rankBn: applicant.rankBn,
    timeType: genform.timeType || 'সকাল',
    startDate: details.startDate ? formatDateDMY(details.startDate) : '১৮/০১/২০২৬',
    endDate: details.endDate ? formatDateDMY(details.endDate) : '০৭/০২/২০২৬',
    leaveDays: details.leaveDays || 20,
    leaveTypeBn: details.leaveTypeBn || 'সুবিধাজনক ছুটি',
    age,
    heightFeet,
    heightInches,
    ethnicity,
    genformSlNo: genform.genformSlNo,
    genformDate: formatDateDMY(genform.signDate),
    reportOnDate: reportOnDateFormatted || '০৮/০২/২০২৬',
    signatoryName: genform.signatoryName || 'মোঃ শরিফুল হক খান',
    signatoryRank: genform.signatoryRank || 'ক্যাপ্টেন বিএন',
    signatoryRole: genform.signatoryRole || 'কমান্ডিং অফিসারের দস্তখত',
    signDate: formatDateDMY(genform.signDate),
    signatureImageUrl: genform.signatureImageUrl,
    applicationId: app.id,
  };
}
