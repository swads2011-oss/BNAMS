import { Application, UserRole, UserRoleProfile } from '../types/navy';

export interface WorkflowStageInfo {
  currentStageNameBn: string;
  currentStageNameEn: string;
  nextAuthorityRole: UserRole;
  nextAuthorityTitleBn: string;
  nextAuthorityTitleEn: string;
  canReview: boolean;
  actionType:
    | 'forward_to_do_sailors'
    | 'forward_to_regulating'
    | 'forward_to_supply_officer'
    | 'forward_to_xo'
    | 'forward_to_co'
    | 'approve'
    | 'none';
  actionButtonLabelBn: string;
  actionButtonLabelEn: string;
}

/**
 * Helper to identify applications routed to Supply Officer / Clothing Office (excluded from Regulating & Genform Cell)
 */
export function isSupplyClothingApplication(app: Application): boolean {
  return app.category === 'clothing' || app.targetFinalAuthority === 'supply_officer';
}

/**
 * Determines current stage and which authority must review/forward/approve the application
 */
export function getApplicationWorkflowStage(
  app: Application,
  currentUser: UserRoleProfile
): WorkflowStageInfo {
  const isOfficer = app.applicant.type === 'officer';
  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const role = currentUser.role;

  // Self-prepared TA/DA claims do not require approval or Genform promulgation
  if (app.category === 'ta_da') {
    return {
      currentStageNameBn: 'স্বয়ং-প্রস্তুত ফরম (বা সে ফ গ - ১৭১৫)',
      currentStageNameEn: 'Self-Prepared TA/DA Form (BN-1715)',
      nextAuthorityRole: 'admin',
      nextAuthorityTitleBn: 'সরাসরি প্রিন্ট ও এক্সপোর্টযোগ্য',
      nextAuthorityTitleEn: 'Ready to Print & Export',
      canReview: false,
      actionType: 'none',
      actionButtonLabelBn: '',
      actionButtonLabelEn: '',
    };
  }

  // If already promulgated or rejected or approved
  if (app.status === 'promulgated') {
    return {
      currentStageNameBn: 'জেনফর্মে প্রকাশিত (Promulgated in Genform)',
      currentStageNameEn: 'Promulgated in Genform',
      nextAuthorityRole: 'genform_cell',
      nextAuthorityTitleBn: 'জেনফর্ম ইস্যু সম্পন্ন',
      nextAuthorityTitleEn: 'Completed',
      canReview: false,
      actionType: 'none',
      actionButtonLabelBn: '',
      actionButtonLabelEn: '',
    };
  }

  if (app.status === 'approved') {
    if (isSupplyClothingApplication(app)) {
      if (app.clothingIssued) {
        return {
          currentStageNameBn: 'ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন',
          currentStageNameEn: 'Clothing Items Issued by Clothing Office',
          nextAuthorityRole: 'clothing_office',
          nextAuthorityTitleBn: 'মালামাল ইস্যু সম্পন্ন (পুনরায় ইস্যু করা যাবে না)',
          nextAuthorityTitleEn: 'Items Issued (Locked)',
          canReview: false,
          actionType: 'none',
          actionButtonLabelBn: '',
          actionButtonLabelEn: '',
        };
      }
      return {
        currentStageNameBn: 'সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত — ক্লোথিং অফিসে প্রেরিত (মালামাল ইস্যুর অপেক্ষায়)',
        currentStageNameEn: 'Approved by Supply Officer — Sent to Clothing Office for Item Issuance',
        nextAuthorityRole: 'clothing_office',
        nextAuthorityTitleBn: 'ক্লোথিং অফিস (মালামাল ইস্যুর জন্য প্রস্তুত)',
        nextAuthorityTitleEn: 'Clothing Office (Ready for Issuance)',
        canReview: false,
        actionType: 'none',
        actionButtonLabelBn: '',
        actionButtonLabelEn: '',
      };
    }
    return {
      currentStageNameBn: 'অধিনায়ক অনুমোদিত (জেনফর্ম জারির অপেক্ষায়)',
      currentStageNameEn: 'Approved by Commanding Officer (Awaiting Genform Issuance)',
      nextAuthorityRole: 'genform_cell',
      nextAuthorityTitleBn: 'জেনফর্ম ইস্যু কর্মকর্তা (Genform Issue Cell)',
      nextAuthorityTitleEn: 'Genform Issue Officer',
      canReview: false,
      actionType: 'none',
      actionButtonLabelBn: '',
      actionButtonLabelEn: '',
    };
  }

  if (app.status === 'rejected') {
    return {
      currentStageNameBn: 'প্রত্যাখ্যাত (Rejected)',
      currentStageNameEn: 'Rejected',
      nextAuthorityRole: 'admin',
      nextAuthorityTitleBn: 'কার্যক্রম সমাপ্ত',
      nextAuthorityTitleEn: 'Terminated',
      canReview: false,
      actionType: 'none',
      actionButtonLabelBn: '',
      actionButtonLabelEn: '',
    };
  }

  // Count approval chain history steps (excluding initial submission)
  const steps = app.approvalChain || [];
  const forwardedSteps = steps.filter((s) => s.status === 'forwarded');

  if (isOfficer) {
    // OFFICER PIPELINE:
    // 1. Submitted -> DO Officers (divisional_officer_officers)
    // 2. DO Officers forwarded -> Executive Officer (executive_officer)
    // 3. XO forwarded -> Commanding Officer (commanding_officer)
    // 4. CO approves -> Genform Cell

    // DO Officers forwarded if target is XO (or beyond), or DO performed action
    const hasDOOfficersForwarded = forwardedSteps.some(
      (s) =>
        s.stage === 'Executive Officer' ||
        s.stage === 'Commanding Officer' ||
        s.actorRole === 'divisional_officer_officers' ||
        s.actorRole === 'executive_officer' ||
        s.stageBn.includes('বিভাগীয় কর্মকর্তা সুপারিশ') ||
        s.stageBn.includes('অধিনায়কের')
    );

    // XO forwarded ONLY if target is Commanding Officer or XO performed action
    const hasXOForwarded = forwardedSteps.some(
      (s) =>
        s.stage === 'Commanding Officer' ||
        s.targetRole === 'commanding_officer' ||
        s.actorRole === 'executive_officer' ||
        s.stageBn.includes('অধিনায়কের') ||
        s.stageBn.includes('অধিনায়কের')
    );

    // Check if application is designated for Executive Officer (XO) final approval
    // (e.g. Leave, Marriage, Night Out permission or explicitly selected by applicant)
    const isXOFinalApproval =
      app.targetFinalAuthority === 'executive_officer' ||
      ((app.category === 'leave' ||
        app.category === 'marriage' ||
        (app.category === 'other' &&
          (app.details.otherCategoryType?.includes('রাত্রি যাপন') ||
            app.details.otherCategoryType?.includes('Night Out')))) &&
        app.targetFinalAuthority !== 'commanding_officer');

    if (!hasDOOfficersForwarded) {
      // Stage 1: Waiting for DO Officers
      const canAct = !isAdmin && (role === 'divisional_officer_officers' || role === 'staff_officer');
      return {
        currentStageNameBn: 'বিভাগীয় কর্মকর্তা (কর্মকর্তাদের) সুপারিশ অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Divisional Officer (Officers) Recommendation',
        nextAuthorityRole: 'divisional_officer_officers',
        nextAuthorityTitleBn: 'বিভাগীয় কর্মকর্তা - কর্মকর্তা (DO Officers)',
        nextAuthorityTitleEn: 'Divisional Officer (Officers)',
        canReview: canAct,
        actionType: 'forward_to_xo',
        actionButtonLabelBn: isXOFinalApproval
          ? 'সুপারিশপূর্বক চূড়ান্ত অনুমোদনের জন্য নির্বাহী কর্মকর্তার নিকট অগ্রগামী করুন (Forward to XO)'
          : 'সুপারিশপূর্বক নির্বাহী কর্মকর্তার নিকট অগ্রগামী করুন (Forward to XO)',
        actionButtonLabelEn: 'Recommend & Forward to Executive Officer',
      };
    } else if (!hasXOForwarded) {
      // Stage 2: Waiting for Executive Officer (XO)
      const canAct = !isAdmin && role === 'executive_officer';
      if (isXOFinalApproval) {
        return {
          currentStageNameBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO) চূড়ান্ত অনুমোদন অপেক্ষমাণ',
          currentStageNameEn: 'Awaiting Executive Officer (XO) Final Approval',
          nextAuthorityRole: 'executive_officer',
          nextAuthorityTitleBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO)',
          nextAuthorityTitleEn: 'Executive Officer (XO)',
          canReview: canAct,
          actionType: 'approve',
          actionButtonLabelBn: 'চূড়ান্ত অনুমোদন প্রদান করুন (XO Approval & Direct to Genform / Leave Ticket)',
          actionButtonLabelEn: 'Approve & Direct to Genform Issue Cell (Officers)',
        };
      }
      return {
        currentStageNameBn: 'নির্বাহী কর্মকর্তা (Executive Officer) পর্যালোচনা অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Executive Officer (XO) Review',
        nextAuthorityRole: 'executive_officer',
        nextAuthorityTitleBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO)',
        nextAuthorityTitleEn: 'Executive Officer (XO)',
        canReview: canAct,
        actionType: 'forward_to_co',
        actionButtonLabelBn: 'পর্যালোচনাপূর্বক অধিনায়কের নিকট অগ্রগামী করুন (Forward to CO)',
        actionButtonLabelEn: 'Review & Forward to Commanding Officer',
      };
    } else {
      // Stage 3: Waiting for Commanding Officer (CO)
      const canAct = !isAdmin && role === 'commanding_officer';
      return {
        currentStageNameBn: 'অধিনায়ক (Commanding Officer) চূড়ান্ত অনুমোদন অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Commanding Officer (CO) Final Approval',
        nextAuthorityRole: 'commanding_officer',
        nextAuthorityTitleBn: 'অধিনায়ক (Commanding Officer - CO)',
        nextAuthorityTitleEn: 'Commanding Officer (CO)',
        canReview: canAct,
        actionType: 'approve',
        actionButtonLabelBn: 'চূড়ান্ত অনুমোদন প্রদান করুন (Approve & Direct to Genform Cell)',
        actionButtonLabelEn: 'Approve & Direct to Genform Issue Cell (Officers)',
      };
    }
  } else {
    // SAILOR PIPELINE:
    // 1. Submitted -> Additional Divisional Officer (additional_divisional_officer)
    // 2. ADO forwarded -> Divisional Officer Sailors (divisional_officer_sailors)
    // 3. DO Sailors forwarded -> Regulating Office (regulating_office)
    // 4. Regulating Office forwarded -> Executive Officer (executive_officer)
    // 5. XO forwarded -> Commanding Officer (commanding_officer)
    // 6. CO approves -> Genform Cell Sailors (genform_cell_sailors)

    // ADO forwarded if target is DO Sailors (or beyond), or ADO performed action
    const hasADOForwarded = forwardedSteps.some(
      (s) =>
        s.actorRole === 'additional_divisional_officer' ||
        s.actorRole === 'divisional_officer_sailors' ||
        s.actorRole === 'regulating_office' ||
        s.actorRole === 'supply_officer' ||
        s.actorRole === 'executive_officer' ||
        s.targetRole === 'divisional_officer_sailors' ||
        s.targetRole === 'regulating_office' ||
        s.targetRole === 'supply_officer' ||
        s.targetRole === 'executive_officer' ||
        s.targetRole === 'commanding_officer' ||
        s.stage === 'Divisional Officer (Sailors)' ||
        s.stage === 'Regulating Office' ||
        s.stage === 'Supply Officer' ||
        s.stage === 'Executive Officer' ||
        s.stage === 'Commanding Officer'
    );

    // DO Sailors forwarded if DO Sailors performed action or target reached Regulating Office / Supply Officer (or beyond)
    const hasDOSailorsForwarded = forwardedSteps.some(
      (s) =>
        s.actorRole === 'divisional_officer_sailors' ||
        s.actorRole === 'regulating_office' ||
        s.actorRole === 'supply_officer' ||
        s.actorRole === 'executive_officer' ||
        s.targetRole === 'regulating_office' ||
        s.targetRole === 'supply_officer' ||
        s.targetRole === 'executive_officer' ||
        s.targetRole === 'commanding_officer' ||
        s.stage === 'Regulating Office' ||
        s.stage === 'Supply Officer' ||
        s.stage === 'Executive Officer' ||
        s.stage === 'Commanding Officer'
    );

    // SAILOR GOVT CLOTHING EXCHANGE PIPELINE (No Genform):
    // 1. Submitted -> Additional DO (additional_divisional_officer)
    // 2. ADO forwarded -> DO Sailors (divisional_officer_sailors)
    // 3. DO Sailors forwarded -> Supply Officer (supply_officer)
    // 4. Supply Officer -> Final Approval (No Genform)
    if (app.category === 'clothing') {
      if (!hasADOForwarded) {
        const canAct = !isAdmin && role === 'additional_divisional_officer';
        return {
          currentStageNameBn: 'সহকারী বিভাগীয় কর্মকর্তা (Additional DO) যাচাই অপেক্ষমাণ',
          currentStageNameEn: 'Awaiting Additional Divisional Officer Verification',
          nextAuthorityRole: 'additional_divisional_officer',
          nextAuthorityTitleBn: 'সহকারী বিভাগীয় কর্মকর্তা (Additional DO)',
          nextAuthorityTitleEn: 'Additional Divisional Officer',
          canReview: canAct,
          actionType: 'forward_to_do_sailors',
          actionButtonLabelBn: 'যাচাইপূর্বক বিভাগীয় কর্মকর্তা (নাবিক)-এর নিকট অগ্রগামী করুন (Forward to DO Sailors)',
          actionButtonLabelEn: 'Verify & Forward to DO Sailors',
        };
      }
      if (!hasDOSailorsForwarded) {
        const canAct = !isAdmin && role === 'divisional_officer_sailors';
        return {
          currentStageNameBn: 'বিভাগীয় কর্মকর্তা (নাবিকদের) সুপারিশ অপেক্ষমাণ',
          currentStageNameEn: 'Awaiting Divisional Officer (Sailors) Recommendation',
          nextAuthorityRole: 'divisional_officer_sailors',
          nextAuthorityTitleBn: 'বিভাগীয় কর্মকর্তা - নাবিক (DO Sailors)',
          nextAuthorityTitleEn: 'Divisional Officer (Sailors)',
          canReview: canAct,
          actionType: 'forward_to_supply_officer',
          actionButtonLabelBn: 'সুপারিশপূর্বক সরবরাহ কর্মকর্তা (Supply Officer)-এর নিকট প্রেরণ করুন',
          actionButtonLabelEn: 'Recommend & Forward to Supply Officer',
        };
      }
      const canAct = !isAdmin && role === 'supply_officer';
      return {
        currentStageNameBn: 'সরবরাহ কর্মকর্তা (Supply Officer) চূড়ান্ত অনুমোদন অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Supply Officer Final Approval',
        nextAuthorityRole: 'supply_officer',
        nextAuthorityTitleBn: 'সরবরাহ কর্মকর্তা (Supply Officer)',
        nextAuthorityTitleEn: 'Supply Officer',
        canReview: canAct,
        actionType: 'approve',
        actionButtonLabelBn: 'সরবরাহ কর্মকর্তা হিসেবে চূড়ান্ত অনুমোদন প্রদান করুন (কোনো জেনফর্ম জারি হবে না)',
        actionButtonLabelEn: 'Grant Final Approval as Supply Officer (No Genform)',
      };
    }

    // Regulating Office forwarded ONLY if regulating_office performed action or target reached Executive Officer or beyond
    const hasRegulatingOfficeForwarded = forwardedSteps.some(
      (s) =>
        s.actorRole === 'regulating_office' ||
        s.actorRole === 'executive_officer' ||
        s.targetRole === 'commanding_officer' ||
        s.stage === 'Commanding Officer' ||
        s.stageBn.includes('রেগুলেটিং অফিস যাচাই ও নির্বাহী কর্মকর্তা') ||
        s.stageBn.includes('রেগুলেটিং অফিস কর্তৃক নাবিক আবেদন ও সার্ভিস রেকর্ড যাচাই')
    );

    // XO forwarded ONLY if target is Commanding Officer or XO performed action
    const hasXOForwarded = forwardedSteps.some(
      (s) =>
        s.actorRole === 'executive_officer' ||
        s.stage === 'Commanding Officer' ||
        s.targetRole === 'commanding_officer' ||
        s.stageBn.includes('অধিনায়কের') ||
        s.stageBn.includes('অধিনায়কের')
    );

    // Check if sailor application is designated for Executive Officer (XO) final approval
    const isSailorXOFinalApproval =
      app.targetFinalAuthority === 'executive_officer' ||
      ((app.category === 'leave' ||
        app.category === 'marriage' ||
        (app.category === 'other' &&
          (app.details.otherCategoryType?.includes('রাত্রি যাপন') ||
            app.details.otherCategoryType?.includes('Night Out')))) &&
        app.targetFinalAuthority !== 'commanding_officer');

    if (!hasADOForwarded) {
      // Stage 1: Waiting for Additional DO
      const canAct = !isAdmin && role === 'additional_divisional_officer';
      return {
        currentStageNameBn: 'সহকারী বিভাগীয় কর্মকর্তা (Additional DO) যাচাই অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Additional Divisional Officer Verification',
        nextAuthorityRole: 'additional_divisional_officer',
        nextAuthorityTitleBn: 'সহকারী বিভাগীয় কর্মকর্তা (Additional DO)',
        nextAuthorityTitleEn: 'Additional Divisional Officer',
        canReview: canAct,
        actionType: 'forward_to_do_sailors',
        actionButtonLabelBn: 'যাচাইপূর্বক বিভাগীয় কর্মকর্তা (নাবিক)-এর নিকট অগ্রগামী করুন (Forward to DO Sailors)',
        actionButtonLabelEn: 'Verify & Forward to DO Sailors',
      };
    } else if (!hasDOSailorsForwarded) {
      // Stage 2: Waiting for DO Sailors
      const canAct = !isAdmin && role === 'divisional_officer_sailors';
      return {
        currentStageNameBn: 'বিভাগীয় কর্মকর্তা (নাবিকদের) সুপারিশ অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Divisional Officer (Sailors) Recommendation',
        nextAuthorityRole: 'divisional_officer_sailors',
        nextAuthorityTitleBn: 'বিভাগীয় কর্মকর্তা - নাবিক (DO Sailors)',
        nextAuthorityTitleEn: 'Divisional Officer (Sailors)',
        canReview: canAct,
        actionType: 'forward_to_regulating',
        actionButtonLabelBn: 'সুপারিশপূর্বক রেগুলেটিং অফিসে অগ্রগামী করুন (Forward to Regulating Office)',
        actionButtonLabelEn: 'Recommend & Forward to Regulating Office',
      };
    } else if (!hasRegulatingOfficeForwarded) {
      // Stage 3: Waiting for Regulating Office
      const canAct = !isAdmin && role === 'regulating_office';
      return {
        currentStageNameBn: 'রেগুলেটিং অফিস (Regulating Office) যাচাই ও স্ক্রুটিনি অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Regulating Office Scrutiny & Verification',
        nextAuthorityRole: 'regulating_office',
        nextAuthorityTitleBn: 'রেগুলেটিং কর্মকর্তা (Regulating Officer)',
        nextAuthorityTitleEn: 'Regulating Officer',
        canReview: canAct,
        actionType: 'forward_to_xo',
        actionButtonLabelBn: 'রেগুলেটিং অফিস যাচাইপূর্বক নির্বাহী কর্মকর্তার নিকট অগ্রগামী করুন (Forward to XO)',
        actionButtonLabelEn: 'Scrutinized & Forward to Executive Officer',
      };
    } else if (!hasXOForwarded) {
      // Stage 4: Waiting for Executive Officer
      const canAct = !isAdmin && role === 'executive_officer';
      if (isSailorXOFinalApproval) {
        return {
          currentStageNameBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO) চূড়ান্ত অনুমোদন অপেক্ষমাণ',
          currentStageNameEn: 'Awaiting Executive Officer (XO) Final Approval',
          nextAuthorityRole: 'executive_officer',
          nextAuthorityTitleBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO)',
          nextAuthorityTitleEn: 'Executive Officer (XO)',
          canReview: canAct,
          actionType: 'approve',
          actionButtonLabelBn: 'চূড়ান্ত অনুমোদন প্রদান করুন (XO Approval & Direct to Genform Cell - Sailors)',
          actionButtonLabelEn: 'Approve & Direct to Genform Issue Cell (Sailors)',
        };
      }
      return {
        currentStageNameBn: 'নির্বাহী কর্মকর্তা (Executive Officer) পর্যালোচনা অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Executive Officer (XO) Review',
        nextAuthorityRole: 'executive_officer',
        nextAuthorityTitleBn: 'নির্বাহী কর্মকর্তা (Executive Officer - XO)',
        nextAuthorityTitleEn: 'Executive Officer (XO)',
        canReview: canAct,
        actionType: 'forward_to_co',
        actionButtonLabelBn: 'পর্যালোচনাপূর্বক অধিনায়কের নিকট অগ্রগামী করুন (Forward to CO)',
        actionButtonLabelEn: 'Review & Forward to Commanding Officer',
      };
    } else {
      // Stage 5: Waiting for Commanding Officer
      const canAct = !isAdmin && role === 'commanding_officer';
      return {
        currentStageNameBn: 'অধিনায়ক (Commanding Officer) চূড়ান্ত অনুমোদন অপেক্ষমাণ',
        currentStageNameEn: 'Awaiting Commanding Officer (CO) Final Approval',
        nextAuthorityRole: 'commanding_officer',
        nextAuthorityTitleBn: 'অধিনায়ক (Commanding Officer - CO)',
        nextAuthorityTitleEn: 'Commanding Officer (CO)',
        canReview: canAct,
        actionType: 'approve',
        actionButtonLabelBn: 'চূড়ান্ত অনুমোদন প্রদান করুন (Approve & Direct to Genform Cell - Sailors)',
        actionButtonLabelEn: 'Approve & Direct to Genform Issue Cell (Sailors)',
      };
    }
  }
}

/**
 * Check if the user is authorized to issue/publish the Genform
 * STRICT RULE:
 * - জেনফর্ম ইস্যু সেল (কর্মকর্তা) কর্মকর্তাগণের জেনফর্ম তৈরি করবে
 * - জেনফর্ম ইস্যু সেল (নাবিক) নাবিকদের জেনফর্ম তৈরি করবে
 */
export function canUserPublishGenform(
  app: Application,
  currentUser: UserRoleProfile
): boolean {
  if (app.category === 'ta_da' || isSupplyClothingApplication(app)) return false;
  if (app.status !== 'approved') return false;
  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  // Admin cannot forward, recommend or publish; Admin can only edit applications if needed
  if (isAdmin) return false;
  if (currentUser.role === 'genform_cell') return true;
  if (currentUser.role === 'genform_cell_officers' && app.applicant.type === 'officer') {
    return true;
  }
  if (currentUser.role === 'genform_cell_sailors' && app.applicant.type === 'sailor') {
    return true;
  }
  return false;
}

/**
 * Check data access visibility:
 * "যার যার আবেদন ও ডাটা তার তার একাউন্ট এ থাকবে।"
 * "সকল ডাটা এডমিন, জেনফর্ম ইস্যু সেল, নির্বাহী কর্মকর্তা ও অধিনায়ক দেখতে পারবে।"
 * "রেগুলেটিং অফিস জেনফর্ম সেলের মতোই কাজ করবে, সকল আবেদনকারী নাবিকদের আবেদন দেখতে পারবে।"
 * "সরবরাহ কর্মকর্তার নিকট আবেদন করলে রেগুলেটিং অফিস ও জেনফর্ম ইস্যু সেল যেন দেখতে না পায়।"
 * "সরবরাহ কর্মকর্তা আবেদন মঞ্জুর করলে তা ক্লোথিং অফিসের নিকট যাবে।"
 */
export function canUserViewApplication(
  app: Application,
  currentUser: UserRoleProfile
): boolean {
  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const isOwner =
    app.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase() ||
    app.applicant.id === currentUser.id;

  // Self-prepared TA/DA forms are strictly personal (visible to creator & Admin)
  if (app.category === 'ta_da') {
    return isOwner || isAdmin;
  }

  if (isOwner) return true;

  // STRICT RULE: Supply Officer / Govt Clothing applications MUST NOT be visible to Regulating Office or any Genform Issue Cell role
  const isClothingApp = isSupplyClothingApplication(app);
  if (
    isClothingApp &&
    (currentUser.role === 'regulating_office' ||
      currentUser.role === 'genform_cell' ||
      currentUser.role === 'genform_cell_officers' ||
      currentUser.role === 'genform_cell_sailors')
  ) {
    return false;
  }

  // Clothing Office ONLY receives Supply Officer approved clothing applications (including already issued ones so issuance lock shows)
  if (currentUser.role === 'clothing_office') {
    return isClothingApp && app.status === 'approved';
  }

  const isPrivilegedSuper =
    isAdmin ||
    currentUser.role === 'genform_cell' ||
    currentUser.role === 'genform_cell_officers' ||
    currentUser.role === 'genform_cell_sailors' ||
    currentUser.role === 'executive_officer' ||
    currentUser.role === 'commanding_officer';

  // Super privileged roles see ALL allowed data
  if (isPrivilegedSuper) return true;

  // Regulating Office sees ALL non-clothing sailor applications
  if (currentUser.role === 'regulating_office' && app.applicant.type === 'sailor') {
    return true;
  }

  // DO Officers sees officer applications
  if (currentUser.role === 'divisional_officer_officers' && app.applicant.type === 'officer') {
    return true;
  }

  // ADO and DO Sailors see sailor applications
  if (
    (currentUser.role === 'additional_divisional_officer' ||
      currentUser.role === 'divisional_officer_sailors') &&
    app.applicant.type === 'sailor'
  ) {
    return true;
  }

  // Supply Officer sees Sailor Govt Clothing Item Exchange applications
  if (currentUser.role === 'supply_officer' && isClothingApp) {
    return true;
  }

  return false;
}
