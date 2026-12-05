import React, { useState } from 'react';
import { Application, UserRoleProfile } from '../types/navy';
import {
  getApplicationWorkflowStage,
  canUserPublishGenform,
  isSupplyClothingApplication,
} from '../utils/workflowHelper';
import {
  X,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  User,
  Shield,
  Send,
  Printer,
  Stamp,
  Edit3,
  Lock,
  Paperclip,
  Download,
  Calendar,
  PenTool,
  UserCheck,
  ClipboardCheck,
  Award,
  ShieldCheck,
  XCircle,
  History,
  Trash2,
  GitCommitHorizontal,
  GitCommitVertical,
  Package,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDMY } from '../utils/dateHelper';
import { TaDaFormDocumentView } from './TaDaFormDocumentView';
import { BiodataSheetModal } from './BiodataSheetModal';
import { ClothingApplicationPrintModal } from './ClothingApplicationPrintModal';
import { formatTakaBn, toBengaliDigits, getGradeInfo } from '../utils/taDaPolicyHelper';

interface ApplicationDetailModalProps {
  application: Application;
  currentUser: UserRoleProfile;
  accounts?: UserRoleProfile[];
  onClose: () => void;
  onForward: (appId: string, comments: string, targetStage: string) => void;
  onApprove: (appId: string, comments: string) => void;
  onReject: (appId: string, reason: string) => void;
  onOpenPublisher: (app: Application) => void;
  onViewGenform: (app: Application) => void;
  onIssueClothingItems?: (appId: string, remarks: string) => void;
  onEdit?: (app: Application) => void;
  onDelete?: (appId: string) => void;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({
  application,
  currentUser,
  accounts = [],
  onClose,
  onForward,
  onApprove,
  onReject,
  onOpenPublisher,
  onViewGenform,
  onIssueClothingItems,
  onEdit,
  onDelete,
}) => {
  const { language, t } = useLanguage();
  const [reviewComment, setReviewComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [clothingIssueRemarks, setClothingIssueRemarks] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);
  const [timelineLayout, setTimelineLayout] = useState<'horizontal' | 'vertical'>('horizontal');
  const [showTaDaSheet, setShowTaDaSheet] = useState(false);
  const [showApplicantBiodata, setShowApplicantBiodata] = useState(false);
  const [showClothingPrintModal, setShowClothingPrintModal] = useState(false);

  const isAdmin = currentUser.role === 'admin' || currentUser.pNo === 'admin';
  const isOwner = application.applicant.pNo.toLowerCase() === currentUser.pNo.toLowerCase();
  const isOfficer = application.applicant.type === 'officer';
  const isApplicantUser =
    currentUser.role === 'applicant_officer' || currentUser.role === 'applicant_sailor';
  const canExportApplicantBiodata = isOwner || !isApplicantUser;

  const resolvedBiodataPerson: UserRoleProfile = (() => {
    const matched = accounts.find(
      (a) => a.pNo.toLowerCase() === application.applicant.pNo.toLowerCase()
    );
    if (matched) return matched;
    return {
      id: application.applicant.id || `acc_${application.applicant.pNo}`,
      pNo: application.applicant.pNo,
      nameBn: application.applicant.nameBn,
      nameEn: application.applicant.nameEn,
      rank: application.applicant.rankEn?.split(',')[0] || application.applicant.rankBn,
      rankBn: application.applicant.rankBn,
      rankEn: application.applicant.rankEn,
      type: application.applicant.type,
      branchBn: application.applicant.branchBn,
      branchEn: application.applicant.branchEn,
      appointmentBn: application.applicant.appointmentBn || '',
      baseUnitBn: application.applicant.currentUnitBn,
      phone: application.applicant.phone,
      email: application.applicant.email,
      pin: '',
      role: application.applicant.type === 'officer' ? 'applicant_officer' : 'applicant_sailor',
      roleTitleBn: application.applicant.type === 'officer' ? 'কর্মকর্তা (আবেদনকারী)' : 'নাবিক (আবেদনকারী)',
      joinedDate: '',
      badge: application.applicant.type === 'officer' ? 'Officer' : 'Sailor',
      photoUrl: application.applicantPhotoUrl || application.applicant.photoUrl,
      signatureUrl: application.applicant.signatureUrl,
      spouseName: application.applicant.spouseName,
      spouseNameEn: application.applicant.spouseNameEn,
      payGrade: application.applicant.payGrade,
      payGradeNum: application.applicant.payGradeNum,
      basicPay: application.applicant.basicPay,
      payScale: application.applicant.payScale,
      bankName: application.applicant.bankName,
      bankAccountNo: application.applicant.bankAccountNo,
      residenceType: application.applicant.residenceType,
      dutyPostingType: application.applicant.dutyPostingType,
    };
  })();

  const stageInfo = getApplicationWorkflowStage(application, currentUser);
  const canPublish = canUserPublishGenform(application, currentUser);
  const isPromulgated = application.status === 'promulgated';

  // Rule: আবেদনকারী আবেদন সাবমিট করলে তার পরবর্তী কর্মকর্তা গ্রহণ করলে তা আর আবেদনকারী এডিট ও মুছে ফেলতে যেন না পারে
  const isSelfPreparedTaDa = application.category === 'ta_da';
  const isNextOfficerAccepted =
    !isSelfPreparedTaDa && (application.status !== 'submitted' || application.approvalChain.length > 1);
  const canEdit = Boolean(
    onEdit && (isAdmin || (isOwner && !isNextOfficerAccepted && !isPromulgated))
  );
  const canDelete = Boolean(
    onDelete && (isAdmin || (isOwner && !isNextOfficerAccepted && !isPromulgated))
  );

  const isXOFinalAuthority =
    application.targetFinalAuthority === 'executive_officer' ||
    ((application.category === 'leave' ||
      application.category === 'marriage' ||
      (application.category === 'other' &&
        (application.details.otherCategoryType?.includes('রাত্রি যাপন') ||
          application.details.otherCategoryType?.includes('Night Out')))) &&
      application.targetFinalAuthority !== 'commanding_officer');

  const hasCOActivity = (application.approvalChain || []).some(
    (s) =>
      s.actorRole === 'commanding_officer' ||
      s.stage === 'Commanding Officer' ||
      s.stage === 'Commanding Officer Approval' ||
      s.targetRole === 'commanding_officer'
  );

  // Officer Chain Definition:
  // Applicant -> DO Officers -> XO -> (CO if not XO-final) -> Genform Cell (Officers)
  const officerStages = [
    { id: 'submission', nameBn: 'আবেদন দাখিল', roleBn: 'কর্মকর্তা আবেদনকারী', actionLabelBn: 'দাখিল' },
    { id: 'do_officers', nameBn: 'বিভাগীয় কর্মকর্তা', roleBn: 'DO (Officers)', actionLabelBn: 'সুপারিশ' },
    {
      id: 'xo',
      nameBn: isXOFinalAuthority ? 'নির্বাহী কর্মকর্তা (চূড়ান্ত)' : 'নির্বাহী কর্মকর্তা (XO)',
      roleBn: 'Executive Officer',
      actionLabelBn: isXOFinalAuthority ? 'অনুমোদন' : 'পর্যালোচনা',
    },
    ...(!isXOFinalAuthority || hasCOActivity
      ? [{ id: 'co', nameBn: 'অধিনায়ক (CO)', roleBn: 'Commanding Officer', actionLabelBn: 'অনুমোদন' }]
      : []),
    { id: 'genform', nameBn: 'জেনফর্ম জারি', roleBn: 'বাঃ নৌঃ ২৩৮ (কর্মকর্তা)', actionLabelBn: 'জারি' },
  ];

  // Sailor Chain Definition:
  // Applicant -> Addl DO (ADO) -> DO Sailors -> Regulating Office -> XO -> (CO if not XO-final) -> Genform Cell (Sailors)
  const sailorStages = [
    { id: 'submission', nameBn: 'আবেদন দাখিল', roleBn: 'নাবিক আবেদনকারী', actionLabelBn: 'দাখিল' },
    { id: 'ado', nameBn: 'সহ. বিভাগীয় কর্মকর্তা', roleBn: 'Additional DO', actionLabelBn: 'যাচাই' },
    { id: 'do_sailors', nameBn: 'বিভাগীয় কর্মকর্তা', roleBn: 'DO (Sailors)', actionLabelBn: 'সুপারিশ' },
    { id: 'reg_office', nameBn: 'রেগুলেটিং অফিস', roleBn: 'Regulating Office', actionLabelBn: 'যাচাই ও স্ক্রুটিনি' },
    {
      id: 'xo',
      nameBn: isXOFinalAuthority ? 'নির্বাহী কর্মকর্তা (চূড়ান্ত)' : 'নির্বাহী কর্মকর্তা (XO)',
      roleBn: 'Executive Officer',
      actionLabelBn: isXOFinalAuthority ? 'অনুমোদন' : 'পর্যালোচনা',
    },
    ...(!isXOFinalAuthority || hasCOActivity
      ? [{ id: 'co', nameBn: 'অধিনায়ক (CO)', roleBn: 'Commanding Officer', actionLabelBn: 'অনুমোদন' }]
      : []),
    { id: 'genform', nameBn: 'জেনফর্ম জারি', roleBn: 'বাঃ নৌঃ ২৩৮ (নাবিক)', actionLabelBn: 'জারি' },
  ];

  const taDaStages = [
    { id: 'submission', nameBn: 'দাবি প্রস্তুত ও দাখিল', roleBn: 'আবেদনকারী', actionLabelBn: 'দাখিল' },
    { id: 'tada_ready', nameBn: 'বা সে ফ গ - ১৭১৫ প্রস্তুত', roleBn: 'প্রিন্ট ও এক্সপোর্ট', actionLabelBn: 'প্রস্তুত' },
  ];

  const isClothingApp = isSupplyClothingApplication(application);

  // Sailor Clothing Exchange Chain (No Genform Issued):
  // Sailor Applicant -> Addl DO -> DO Sailors -> Supply Officer (Approval) -> Clothing Office (One-Time Issuance)
  const clothingStages = [
    { id: 'submission', nameBn: 'আবেদন দাখিল', roleBn: 'নাবিক আবেদনকারী', actionLabelBn: 'দাখিল' },
    { id: 'ado', nameBn: 'সহ. বিভাগীয় কর্মকর্তা', roleBn: 'Additional DO', actionLabelBn: 'যাচাই' },
    { id: 'do_sailors', nameBn: 'বিভাগীয় কর্মকর্তা', roleBn: 'DO (Sailors)', actionLabelBn: 'সুপারিশ' },
    { id: 'supply_officer', nameBn: 'সরবরাহ কর্মকর্তা (অনুমোদন)', roleBn: 'Supply Officer · জেনফর্ম নয়', actionLabelBn: 'অনুমোদন' },
    { id: 'clothing_office', nameBn: 'ক্লোথিং অফিস (মালামাল ইস্যু)', roleBn: 'Clothing Office', actionLabelBn: 'ইস্যু' },
  ];

  const workflowSteps = isSelfPreparedTaDa
    ? taDaStages
    : isClothingApp
    ? clothingStages
    : isOfficer
    ? officerStages
    : sailorStages;

  const getStageIcon = (stageId: string) => {
    switch (stageId) {
      case 'submission':
        return FileText;
      case 'ado':
        return UserCheck;
      case 'do_officers':
      case 'do_sailors':
        return ClipboardCheck;
      case 'reg_office':
        return Shield;
      case 'xo':
        return Award;
      case 'co':
        return ShieldCheck;
      case 'supply_officer':
      case 'clothing_office':
        return Package;
      case 'genform':
        return Stamp;
      case 'tada_ready':
        return Printer;
      default:
        return CheckCircle2;
    }
  };

  const getMatchingChainStep = (stageId: string) => {
    const chain = application.approvalChain || [];
    switch (stageId) {
      case 'submission':
        return chain.find((s) => s.status === 'pending') || chain[0];
      case 'ado':
        return chain.find(
          (s) =>
            s.status === 'forwarded' &&
            (s.actorRole === 'additional_divisional_officer' ||
              s.stage === 'Divisional Officer (Sailors)' ||
              s.stageBn.includes('সহকারী বিভাগীয়') ||
              s.stageBn.includes('সহকারী বিভাগীয়'))
        );
      case 'do_officers':
        return chain.find(
          (s) =>
            s.status === 'forwarded' &&
            (s.actorRole === 'divisional_officer_officers' ||
              (isOfficer &&
                (s.stage === 'Executive Officer' || s.stageBn.includes('বিভাগীয় কর্মকর্তা সুপারিশ'))))
        );
      case 'do_sailors':
        return chain.find(
          (s) =>
            s.status === 'forwarded' &&
            (s.actorRole === 'divisional_officer_sailors' ||
              s.actorRole === 'supply_officer' ||
              s.stage === 'Regulating Office' ||
              s.stage === 'Supply Officer' ||
              s.stageBn.includes('রেগুলেটিং অফিসে অগ্রগামী') ||
              s.stageBn.includes('সরবরাহ কর্মকর্তার'))
        );
      case 'supply_officer':
        return chain.find(
          (s) =>
            s.status === 'approved' &&
            (s.actorRole === 'supply_officer' ||
              s.stage === 'Supply Officer Approval' ||
              s.stageBn.includes('সরবরাহ কর্মকর্তা'))
        );
      case 'clothing_office':
        return chain.find(
          (s) =>
            s.actorRole === 'clothing_office' ||
            s.stage === 'Clothing Office Item Issuance' ||
            s.stageBn.includes('ক্লোথিং অফিস')
        );
      case 'reg_office':
        return chain.find(
          (s) =>
            s.status === 'forwarded' &&
            (s.actorRole === 'regulating_office' ||
              (!isOfficer &&
                (s.stage === 'Executive Officer' ||
                  s.stageBn.includes('রেগুলেটিং অফিস যাচাই') ||
                  s.stageBn.includes('রেগুলেটিং অফিস কর্তৃক'))))
        );
      case 'xo':
        return chain.find(
          (s) =>
            (s.status === 'forwarded' || s.status === 'approved') &&
            (s.actorRole === 'executive_officer' ||
              s.stage === 'Commanding Officer' ||
              s.stage === 'Executive Officer Approval' ||
              s.stageBn.includes('নির্বাহী কর্মকর্তা'))
        );
      case 'co':
        return chain.find(
          (s) =>
            s.status === 'approved' &&
            (s.actorRole === 'commanding_officer' ||
              s.stage === 'Commanding Officer Approval' ||
              s.stageBn.includes('অধিনায়ক কর্তৃক চূড়ান্ত') ||
              s.stageBn.includes('অধিনায়ক কর্তৃক চূড়ান্ত'))
        );
      default:
        return undefined;
    }
  };

  type MilestoneStatus = 'completed' | 'current' | 'rejected' | 'upcoming';

  const resolvedMilestones = (() => {
    const chain = application.approvalChain || [];
    const rejectStep = chain.find((s) => s.status === 'rejected');

    // Determine which stage was active when rejected
    let rejectedStageId: string | null = null;
    if (application.status === 'rejected') {
      if (rejectStep?.actorRole === 'additional_divisional_officer') rejectedStageId = 'ado';
      else if (
        rejectStep?.actorRole === 'divisional_officer_officers' ||
        rejectStep?.actorRole === 'staff_officer'
      )
        rejectedStageId = 'do_officers';
      else if (rejectStep?.actorRole === 'divisional_officer_sailors') rejectedStageId = 'do_sailors';
      else if (rejectStep?.actorRole === 'supply_officer') rejectedStageId = 'supply_officer';
      else if (rejectStep?.actorRole === 'regulating_office') rejectedStageId = 'reg_office';
      else if (rejectStep?.actorRole === 'executive_officer') rejectedStageId = 'xo';
      else if (rejectStep?.actorRole === 'commanding_officer') rejectedStageId = 'co';
      else {
        const firstUnforwarded = workflowSteps.find(
          (st) => st.id !== 'submission' && st.id !== 'genform' && !getMatchingChainStep(st.id)
        );
        rejectedStageId = firstUnforwarded?.id || (isClothingApp ? 'supply_officer' : 'xo');
      }
    }

    return workflowSteps.map((step) => {
      let milestoneState: MilestoneStatus = 'upcoming';
      let matchedStep = getMatchingChainStep(step.id);

      if (isSelfPreparedTaDa) {
        milestoneState = 'completed';
      } else if (application.status === 'promulgated') {
        milestoneState = 'completed';
      } else if (application.status === 'approved') {
        if (isClothingApp) {
          if (step.id === 'clothing_office') {
            milestoneState = application.clothingIssued ? 'completed' : 'current';
          } else {
            milestoneState = 'completed';
          }
        } else {
          if (step.id === 'genform') milestoneState = 'current';
          else milestoneState = 'completed';
        }
      } else if (application.status === 'rejected') {
        if (step.id === rejectedStageId) {
          milestoneState = 'rejected';
          matchedStep = rejectStep || matchedStep;
        } else if (step.id === 'submission' || Boolean(matchedStep)) {
          milestoneState = 'completed';
        } else {
          milestoneState = 'upcoming';
        }
      } else {
        // submitted or under_review
        if (step.id === 'submission') {
          milestoneState = 'completed';
        } else if (isOfficer) {
          if (stageInfo.nextAuthorityRole === 'divisional_officer_officers') {
            if (step.id === 'do_officers') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'executive_officer') {
            if (step.id === 'do_officers') milestoneState = 'completed';
            if (step.id === 'xo') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'commanding_officer') {
            if (step.id === 'do_officers' || step.id === 'xo') milestoneState = 'completed';
            if (step.id === 'co') milestoneState = 'current';
          }
        } else {
          if (stageInfo.nextAuthorityRole === 'additional_divisional_officer') {
            if (step.id === 'ado') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'divisional_officer_sailors') {
            if (step.id === 'ado') milestoneState = 'completed';
            if (step.id === 'do_sailors') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'supply_officer') {
            if (step.id === 'ado' || step.id === 'do_sailors') milestoneState = 'completed';
            if (step.id === 'supply_officer') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'regulating_office') {
            if (step.id === 'ado' || step.id === 'do_sailors') milestoneState = 'completed';
            if (step.id === 'reg_office') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'executive_officer') {
            if (step.id === 'ado' || step.id === 'do_sailors' || step.id === 'reg_office')
              milestoneState = 'completed';
            if (step.id === 'xo') milestoneState = 'current';
          } else if (stageInfo.nextAuthorityRole === 'commanding_officer') {
            if (
              step.id === 'ado' ||
              step.id === 'do_sailors' ||
              step.id === 'reg_office' ||
              step.id === 'xo'
            )
              milestoneState = 'completed';
            if (step.id === 'co') milestoneState = 'current';
          }
        }
      }

      const actorName =
        step.id === 'clothing_office' && application.clothingIssued
          ? application.clothingIssuedByName || matchedStep?.officerNameBn || 'ক্লোথিং অফিস'
          : step.id === 'genform' && application.status === 'promulgated'
          ? application.generatedGenform?.signatoryName || 'জেনফর্ম ইস্যু কর্মকর্তা'
          : step.id === 'submission'
          ? application.applicant.nameBn
          : matchedStep?.officerNameBn;

      const actorRank =
        step.id === 'clothing_office' && application.clothingIssued
          ? application.clothingIssuedByRank || matchedStep?.officerRankBn || ''
          : step.id === 'genform' && application.status === 'promulgated'
          ? application.generatedGenform?.signatoryRank || ''
          : step.id === 'submission'
          ? application.applicant.rankBn
          : matchedStep?.officerRankBn;

      const actionDate =
        step.id === 'clothing_office' && application.clothingIssued
          ? application.clothingIssuedAt || matchedStep?.timestamp || ''
          : step.id === 'genform' && application.status === 'promulgated'
          ? application.generatedGenform?.signDate || ''
          : step.id === 'tada_ready'
          ? application.submissionDate
          : matchedStep?.timestamp || (step.id === 'submission' ? application.submissionDate : '');

      const comments =
        step.id === 'clothing_office' && application.clothingIssued
          ? application.clothingIssueRemarks || matchedStep?.comments || 'মালামাল ইস্যু হয়েছে'
          : step.id === 'genform' && application.status === 'promulgated' && application.generatedGenform
          ? `বাঃ নৌঃ ২৩৮ জারি সম্পন্ন — স্মারক: ${application.generatedGenform.genformSlNo}`
          : matchedStep?.comments;

      return {
        ...step,
        Icon: getStageIcon(step.id),
        status: milestoneState,
        actorName,
        actorRank,
        actionDate,
        comments,
      };
    });
  })();

  const completedMilestoneCount = resolvedMilestones.filter((m) => m.status === 'completed').length;
  const totalMilestones = resolvedMilestones.length;
  const currentOrRejectedIdx = resolvedMilestones.findIndex(
    (m) => m.status === 'current' || m.status === 'rejected'
  );
  const progressAnchorIdx =
    completedMilestoneCount === totalMilestones
      ? Math.max(0, totalMilestones - 1)
      : currentOrRejectedIdx >= 0
      ? currentOrRejectedIdx
      : Math.max(0, completedMilestoneCount - 1);
  const progressRatio =
    totalMilestones > 1 ? Math.min(100, Math.round((progressAnchorIdx / (totalMilestones - 1)) * 100)) : 100;
  const completionPct =
    totalMilestones > 0 ? Math.round((completedMilestoneCount / totalMilestones) * 100) : 0;

  const activeInspectedMilestone =
    resolvedMilestones.find((m) => m.id === selectedMilestoneId) ||
    resolvedMilestones.find((m) => m.status === 'rejected') ||
    resolvedMilestones.find((m) => m.status === 'current') ||
    resolvedMilestones[resolvedMilestones.length - 1];

  const handleActionClick = () => {
    if (stageInfo.actionType === 'approve') {
      if (isClothingApp || currentUser.role === 'supply_officer') {
        onApprove(
          application.id,
          reviewComment ||
            (language === 'bn'
              ? 'সরবরাহ কর্মকর্তা কর্তৃক সরকারি ক্লোথিং আইটেম পরিবর্তনের আবেদন চূড়ান্ত অনুমোদিত হলো। (এই আবেদনের প্রেক্ষিতে কোনো জেনফর্ম জারি হবে না)।'
              : 'Sailor Govt. clothing exchange application approved by Supply Officer (No Genform required).')
        );
        return;
      }
      const isXO = currentUser.role === 'executive_officer';
      onApprove(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? `আবেদনটি ${isXO ? 'নির্বাহী কর্মকর্তা (XO)' : 'অধিনায়ক (CO)'} কর্তৃক চূড়ান্ত অনুমোদিত। ${isOfficer ? 'জেনফর্ম ইস্যু সেল (কর্মকর্তা)' : 'জেনফর্ম ইস্যু সেল (নাবিক)'}-কে সাধারণ তথ্য বাঃ নৌঃ ২৩৮${application.category === 'leave' ? ' ও ছুটির ছাড়পত্র (Leave Ticket)' : ''} জারির নির্দেশ প্রদান করা হলো।`
            : `Application approved by ${isXO ? 'Executive Officer' : 'Commanding Officer'}. Directed to ${isOfficer ? 'Genform Issue Cell (Officers)' : 'Genform Issue Cell (Sailors)'} for Form BN-238 promulgation.`)
      );
    } else if (stageInfo.actionType === 'forward_to_do_sailors') {
      onForward(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? 'সহকারী বিভাগীয় কর্মকর্তা কর্তৃক যাচাইপূর্বক বিভাগীয় কর্মকর্তা (নাবিক)-এর সদয় সুপারিশের জন্য অগ্রগামী করা হলো।'
            : 'Verified by Additional DO and forwarded to DO Sailors.'),
        'Divisional Officer (Sailors)'
      );
    } else if (stageInfo.actionType === 'forward_to_supply_officer') {
      onForward(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? 'বিভাগীয় কর্মকর্তা (নাবিক) কর্তৃক সুপারিশপূর্বক সরবরাহ কর্মকর্তার সদয় অনুমোদনের জন্য অগ্রগামী করা হলো।'
            : 'Recommended by Divisional Officer (Sailors) and forwarded to Supply Officer.'),
        'Supply Officer'
      );
    } else if (stageInfo.actionType === 'forward_to_regulating') {
      onForward(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? 'বিভাগীয় কর্মকর্তা কর্তৃক সুপারিশপূর্বক রেগুলেটিং অফিসে যাচাই ও স্ক্রুটিনির জন্য অগ্রগামী করা হলো।'
            : 'Recommended by Divisional Officer and forwarded to Regulating Office.'),
        'Regulating Office'
      );
    } else if (stageInfo.actionType === 'forward_to_xo') {
      onForward(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? (currentUser.role === 'regulating_office'
                ? 'রেগুলেটিং অফিস কর্তৃক নাবিক আবেদন ও সার্ভিস রেকর্ড যাচাই সম্পন্ন। সদয় পর্যালোচনার নিমিত্তে নির্বাহী কর্মকর্তা (XO)-এর সমীপে অগ্রগামী করা হলো।'
                : 'বিভাগীয় কর্মকর্তা কর্তৃক সুপারিশপূর্বক নির্বাহী কর্মকর্তা (XO)-এর পর্যালোচনার জন্য অগ্রগামী করা হলো।')
            : 'Scrutinized by Regulating Office / DO and forwarded to Executive Officer.'),
        'Executive Officer'
      );
    } else if (stageInfo.actionType === 'forward_to_co') {
      onForward(
        application.id,
        reviewComment ||
          (language === 'bn'
            ? 'নির্বাহী কর্মকর্তা কর্তৃক পর্যালোচনা সম্পন্ন। চূড়ান্ত অনুমোদনের জন্য অধিনায়কের নিকট উপস্থাপন করা হলো।'
            : 'Reviewed by Executive Officer and forwarded for Commanding Officer final approval.'),
        'Commanding Officer'
      );
    }
  };

  const categoryNameBn: Record<string, string> = {
    transfer: t.categoryTransfer,
    temporary_transfer: 'অস্থায়ী বদলি / টিএডি (TAD)',
    leave: t.categoryLeave,
    ta_da: 'ভ্রমণ ভাতা ও দৈনিক ভাতা (বা সে ফ গ - ১৭১৫)',
    marriage: t.categoryMarriage,
    education: t.categoryEducation,
    retirement: t.categoryRetirement,
    clothing: t.categoryClothing || 'সরকারি ক্লোথিং আইটেম পরিবর্তন',
    other: t.categoryOther || 'অন্যান্য আবেদন',
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-800 flex items-center justify-center text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">{application.titleBn}</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-700/60">
                  {application.trackingNumber}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                আবেদনের তারিখ: {formatDateDMY(application.submissionDate)} · ক্যাটাগরি: {categoryNameBn[application.category] || application.category.toUpperCase()} · শ্রেণি:{' '}
                {isOfficer ? 'কমিশনড কর্মকর্তা' : 'নাবিক'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {/* Status Banner */}
          <div className="bg-white p-4 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 font-medium">বর্তমান অবস্থা:</span>
              {application.status === 'submitted' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  <Clock className="w-3.5 h-3.5" />
                  {stageInfo.currentStageNameBn}
                </span>
              )}
              {application.status === 'under_review' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-blue-50 text-blue-800 border border-blue-200">
                  <Clock className="w-3.5 h-3.5" />
                  {stageInfo.currentStageNameBn}
                </span>
              )}
              {application.status === 'approved' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isSelfPreparedTaDa
                    ? 'স্বয়ং-প্রস্তুত ভ্রমণ ও দৈনিক ভাতা ফরম (প্রিন্ট ও এক্সপোর্টের জন্য প্রস্তুত)'
                    : isClothingApp
                    ? application.clothingIssued
                      ? 'ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন'
                      : 'সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত — ক্লোথিং অফিসে প্রেরিত'
                    : application.targetFinalAuthority === 'executive_officer' || application.category === 'leave' || application.category === 'marriage'
                    ? 'নির্বাহী কর্মকর্তা (XO) কর্তৃক চূড়ান্ত অনুমোদিত (জেনফর্ম জারির নির্দেশ)'
                    : 'অধিনায়ক (CO) কর্তৃক চূড়ান্ত অনুমোদিত (জেনফর্ম জারির নির্দেশ)'}
                </span>
              )}
              {application.status === 'promulgated' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded bg-blue-900 text-white border border-blue-950">
                  <Stamp className="w-3.5 h-3.5 text-amber-300" />
                  জেনফর্ম বাঃ নৌঃ ২৩৮ প্রকাশিত
                </span>
              )}
              {application.status === 'rejected' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200">
                  <AlertCircle className="w-3.5 h-3.5" />
                  প্রত্যাখ্যাত
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isClothingApp && (
                <button
                  type="button"
                  onClick={() => setShowClothingPrintModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-200" />
                  আবেদন PDF প্রিন্ট
                </button>
              )}
              {application.category === 'ta_da' && application.details.taDa && (
                <button
                  type="button"
                  onClick={() => setShowTaDaSheet(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-100" />
                  বা সে ফ গ - ১৭১৫ প্রদর্শন ও প্রিন্ট
                </button>
              )}
              {isPromulgated && application.generatedGenform && (
                <>
                  <button
                    onClick={() => onViewGenform(application)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold rounded transition-colors shadow-sm cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-300" />
                    বাঃ নৌঃ ২৩৮ প্রিন্ট ও প্রদর্শন
                  </button>
                  {application.category === 'leave' && (
                    <button
                      onClick={() => onViewGenform(application)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold rounded transition-colors shadow-sm cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-amber-300" />
                      ছুটির ছাড়পত্র (Leave Ticket)
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Graphical Approval Chain Milestone Timeline */}
          <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-900 shrink-0" />
                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                  নৌবাহিনী অনুমোদন চেইন ও অগ্রগতির গ্রাফিক্যাল টাইমলাইন
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 tabular-nums">
                <span>
                  {isSelfPreparedTaDa
                    ? 'স্বয়ং-প্রস্তুত ফরম প্রবাহ'
                    : isOfficer
                    ? 'কর্মকর্তা প্রবাহ'
                    : 'নাবিক প্রবাহ'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  অগ্রগতি:{' '}
                  <strong className="font-mono text-slate-900">
                    {toBengaliDigits(completedMilestoneCount)}/{toBengaliDigits(totalMilestones)} ধাপ ({toBengaliDigits(completionPct)}%)
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  পরবর্তী কর্তৃত্ব:{' '}
                  <strong className="text-blue-900">{stageInfo.nextAuthorityTitleBn}</strong>
                </span>
                <div className="hidden md:inline-flex items-center rounded border border-slate-200 bg-slate-50 p-0.5 ml-1">
                  <button
                    type="button"
                    onClick={() => setTimelineLayout('horizontal')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                      timelineLayout === 'horizontal'
                        ? 'bg-blue-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="অনুভূমিক টাইমলাইন"
                  >
                    <GitCommitHorizontal className="w-3 h-3" />
                    অনুভূমিক
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimelineLayout('vertical')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                      timelineLayout === 'vertical'
                        ? 'bg-blue-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="উল্লম্ব টাইমলাইন"
                  >
                    <GitCommitVertical className="w-3 h-3" />
                    উল্লম্ব
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop Horizontal Graphical Track */}
            <div className={`${timelineLayout === 'horizontal' ? 'hidden md:block' : 'hidden'} pt-2 pb-1`}>
              <div className="relative">
                {/* Base Rail Track spanning first-to-last node center */}
                <div
                  className="absolute top-[26px] h-1 bg-slate-200 rounded-full"
                  style={{
                    left: `calc(50% / ${Math.max(1, totalMilestones)})`,
                    right: `calc(50% / ${Math.max(1, totalMilestones)})`,
                  }}
                  aria-hidden="true"
                />
                {/* Active / Completed Progress Fill */}
                <div
                  className={`absolute top-[26px] h-1 rounded-full transition-all duration-300 ${
                    application.status === 'rejected'
                      ? 'bg-rose-500'
                      : application.status === 'promulgated'
                      ? 'bg-emerald-600'
                      : 'bg-blue-700'
                  }`}
                  style={{
                    left: `calc(50% / ${Math.max(1, totalMilestones)})`,
                    width: `calc((100% - (100% / ${Math.max(1, totalMilestones)})) * ${progressRatio / 100})`,
                  }}
                  aria-hidden="true"
                />

                <div
                  className="relative z-10 grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${resolvedMilestones.length}, minmax(0, 1fr))`,
                  }}
                >
                  {resolvedMilestones.map((m, idx) => {
                    const IconComp = m.Icon;
                    const isSelected = activeInspectedMilestone?.id === m.id;
                    const nodeClasses =
                      m.status === 'completed'
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm'
                        : m.status === 'current'
                        ? 'bg-blue-900 border-amber-400 text-amber-300 ring-4 ring-blue-100 shadow-md'
                        : m.status === 'rejected'
                        ? 'bg-rose-600 border-rose-700 text-white ring-4 ring-rose-100 shadow-md'
                        : 'bg-white border-slate-300 text-slate-400';

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMilestoneId(m.id)}
                        className={`group flex flex-col items-center text-center px-1 py-1.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                          isSelected ? 'bg-slate-50 ring-1 ring-slate-200' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="relative">
                          <div
                            className={`w-11 h-11 rounded-full border-2 flex items-center justify-center transition-transform duration-150 group-hover:scale-105 ${nodeClasses}`}
                          >
                            <IconComp className="w-5 h-5" />
                          </div>
                          {m.status === 'completed' && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </span>
                          )}
                          {m.status === 'current' && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-xs">
                              <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                            </span>
                          )}
                          {m.status === 'rejected' && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-xs">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 space-y-0.5 w-full">
                          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-slate-400 tabular-nums">
                            <span>ধাপ {toBengaliDigits(idx + 1)}</span>
                            <span>·</span>
                            <span className="font-sans font-semibold text-slate-600">
                              {m.actionLabelBn}
                            </span>
                          </div>
                          <div
                            className={`text-[11.5px] leading-tight font-bold ${
                              m.status === 'rejected'
                                ? 'text-rose-800'
                                : m.status === 'current'
                                ? 'text-blue-950'
                                : m.status === 'completed'
                                ? 'text-slate-900'
                                : 'text-slate-500'
                            }`}
                          >
                            {m.nameBn}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">{m.roleBn}</div>
                          {m.actionDate ? (
                            <div className="text-[10px] font-mono text-emerald-700 font-semibold tabular-nums pt-0.5">
                              {formatDateDMY(m.actionDate)}
                            </div>
                          ) : m.status === 'current' ? (
                            <div className="text-[10px] font-semibold text-amber-700 pt-0.5">
                              অপেক্ষমাণ
                            </div>
                          ) : m.status === 'rejected' ? (
                            <div className="text-[10px] font-bold text-rose-700 pt-0.5">
                              প্রত্যাখ্যাত
                            </div>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Vertical Graphical Timeline (Always on mobile, selectable on desktop) */}
            <div className={`${timelineLayout === 'vertical' ? 'block' : 'md:hidden'} relative pl-2 space-y-0`}>
              {resolvedMilestones.map((m, idx) => {
                const IconComp = m.Icon;
                const isLast = idx === resolvedMilestones.length - 1;
                const isSelected = activeInspectedMilestone?.id === m.id;
                const nodeClasses =
                  m.status === 'completed'
                    ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                    : m.status === 'current'
                    ? 'bg-blue-900 border-amber-400 text-amber-300 ring-4 ring-blue-100 shadow-sm'
                    : m.status === 'rejected'
                    ? 'bg-rose-600 border-rose-700 text-white ring-4 ring-rose-100 shadow-sm'
                    : 'bg-white border-slate-300 text-slate-400';

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMilestoneId(m.id)}
                    className={`w-full text-left relative flex gap-3.5 pb-4 last:pb-0 rounded-lg px-2 py-1.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-50/90' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    {!isLast && (
                      <div
                        className={`absolute left-[25px] top-10 bottom-0 w-0.5 ${
                          m.status === 'completed'
                            ? 'bg-emerald-500'
                            : m.status === 'rejected'
                            ? 'bg-rose-400'
                            : 'bg-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                    )}

                    <div className="relative z-10 shrink-0">
                      <div
                        className={`w-9 h-9 rounded-full border-2 flex items-center justify-center ${nodeClasses}`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      {m.status === 'completed' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-xs">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        </span>
                      )}
                      {m.status === 'current' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-xs">
                          <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                        </span>
                      )}
                      {m.status === 'rejected' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow-xs">
                          <XCircle className="w-3 h-3 text-rose-600" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 pt-0.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-900">
                            {toBengaliDigits(idx + 1)}. {m.nameBn}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                            {m.actionLabelBn}
                          </span>
                        </div>
                        {m.actionDate ? (
                          <span className="text-[10.5px] font-mono text-emerald-700 font-semibold tabular-nums shrink-0">
                            {formatDateDMY(m.actionDate)}
                          </span>
                        ) : m.status === 'current' ? (
                          <span className="text-[10.5px] font-semibold text-amber-700 shrink-0">
                            চলমান
                          </span>
                        ) : m.status === 'rejected' ? (
                          <span className="text-[10.5px] font-bold text-rose-700 shrink-0">
                            প্রত্যাখ্যাত
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {m.roleBn}
                        {m.actorName ? ` · ${m.actorName}${m.actorRank ? ` (${m.actorRank})` : ''}` : ''}
                      </div>
                      {m.comments && (
                        <p className="mt-1 text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-200 italic">
                          &quot;{m.comments}&quot;
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Milestone Inspector Strip (Desktop & Mobile) */}
            {activeInspectedMilestone && (
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      activeInspectedMilestone.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : activeInspectedMilestone.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : activeInspectedMilestone.status === 'current'
                        ? 'bg-blue-50 text-blue-900 border border-blue-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    <activeInspectedMilestone.Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                      <span>
                        {activeInspectedMilestone.nameBn} ({activeInspectedMilestone.roleBn})
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                        {activeInspectedMilestone.actionLabelBn}
                      </span>
                      {activeInspectedMilestone.actorName && (
                        <span className="font-normal text-slate-600">
                          · {activeInspectedMilestone.actorName}
                          {activeInspectedMilestone.actorRank
                            ? ` (${activeInspectedMilestone.actorRank})`
                            : ''}
                        </span>
                      )}
                    </div>
                    {activeInspectedMilestone.comments && (
                      <div className="text-[11px] text-slate-600 italic truncate">
                        &quot;{activeInspectedMilestone.comments}&quot;
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                  {activeInspectedMilestone.actionDate
                    ? `তারিখ: ${formatDateDMY(activeInspectedMilestone.actionDate)}`
                    : activeInspectedMilestone.status === 'current'
                    ? 'অবস্থা: পর্যালোচনা অপেক্ষমাণ'
                    : activeInspectedMilestone.status === 'rejected'
                    ? 'অবস্থা: প্রত্যাখ্যাত'
                    : 'অবস্থা: পরবর্তী ধাপ'}
                </div>
              </div>
            )}
          </div>

          {/* Applicant & Details Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Applicant Card */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-blue-900" />
                  আবেদনকারীর বিবরণ
                </h4>
                {canExportApplicantBiodata && (
                  <button
                    type="button"
                    onClick={() => setShowApplicantBiodata(true)}
                    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    title="আবেদনকারীর সম্পূর্ণ বায়োডাটা PDF প্রিন্ট ও এক্সপোর্ট"
                  >
                    <Printer className="w-3 h-3 text-amber-700" />
                    বায়োডাটা (PDF)
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-amber-400 bg-slate-900 shrink-0">
                  {application.applicantPhotoUrl || application.applicant.photoUrl ? (
                    <img
                      src={application.applicantPhotoUrl || application.applicant.photoUrl}
                      alt={application.applicant.nameBn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-amber-300 font-bold text-xs">
                      {application.applicant.pNo}
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    {application.applicant.nameBn}
                  </div>
                  <div className="text-slate-600">
                    {application.applicant.rankBn} ({application.applicant.rankEn})
                  </div>
                  <div className="font-mono text-blue-950 text-[11px] font-semibold">
                    {isOfficer ? 'ব্যক্তিগত নং (P.No):' : 'অফিসিয়াল নং (O.No):'} {application.applicant.pNo}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t space-y-1 text-slate-700">
                <div>
                  <span className="text-slate-500">বর্তমান ইউনিট: </span>
                  {application.applicant.currentUnitBn}
                </div>
                {application.applicant.appointmentBn && (
                  <div>
                    <span className="text-slate-500">নিযুক্তি: </span>
                    {application.applicant.appointmentBn}
                  </div>
                )}
                <div>
                  <span className="text-slate-500">শাখা: </span>
                  {application.applicant.branchBn}
                </div>
                <div>
                  <span className="text-slate-500">যোগাযোগ: </span>
                  {application.applicant.phone}
                </div>

                {/* Applicant Digital Signature */}
                <div className="pt-2 border-t flex items-center justify-between">
                  <span className="text-slate-500 text-[11px] font-semibold flex items-center gap-1">
                    <PenTool className="w-3 h-3 text-blue-900" />
                    আবেদনকারীর স্বাক্ষর:
                  </span>
                  {application.applicant.signatureUrl ? (
                    <div className="bg-white p-1 rounded border border-slate-300 shadow-inner">
                      <img
                        src={application.applicant.signatureUrl}
                        alt="Applicant Signature"
                        className="h-8 max-w-[120px] object-contain filter contrast-125"
                      />
                    </div>
                  ) : (
                    <span className="text-slate-400 italic text-[11px]">ডিজিটালভাবে দাখিলকৃত</span>
                  )}
                </div>
              </div>
            </div>

            {/* Application Justification Card */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 border-b pb-2">
                <FileText className="w-4 h-4 text-blue-900" />
                আবেদনের বিষয়বস্তু ও সুনির্দিষ্ট বিবরণ
              </h4>

              <div className="space-y-2 text-slate-700">
                <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                  <span className="text-slate-500 block text-[11px] font-semibold">
                    যৌক্তিকতা ও প্রার্থিত আদেশ:
                  </span>
                  <p className="mt-1 leading-relaxed text-slate-900 font-medium">
                    {application.details.justificationBn}
                  </p>
                </div>

                {application.details.targetUnitBn && (
                  <div>
                    <span className="text-slate-500">প্রস্তাবিত ইউনিট: </span>
                    <strong className="text-slate-900">{application.details.targetUnitBn}</strong>
                  </div>
                )}

                {application.details.leaveTypeBn && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <div>
                      <span className="text-slate-500">ছুটির ধরন ও মেয়াদ: </span>
                      <strong>{application.details.leaveTypeBn}</strong> ({application.details.leaveDays} দিন: {formatDateDMY(application.details.startDate)} হতে {formatDateDMY(application.details.endDate)})
                    </div>
                    {/* PL Balance Breakdown Display */}
                    <div className="p-2 bg-blue-50 border border-blue-200 rounded text-[11px] text-blue-950">
                      <div className="font-bold flex items-center gap-1 text-blue-900 mb-1">
                        <Calendar className="w-3.5 h-3.5" />
                        সুবিধাজনক ছুটি (Privilege Leave - PL) ব্যালেন্স রেকর্ড
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                        <div className="bg-white p-1 rounded border border-blue-100">
                          <span className="text-[10px] text-slate-500 block font-sans">বাৎসরিক কোটা</span>
                          <span className="font-bold">{application.details.plQuotaDays || (isOfficer ? 30 : 60)} দিন</span>
                        </div>
                        <div className="bg-white p-1 rounded border border-blue-100">
                          <span className="text-[10px] text-slate-500 block font-sans">ভোগকৃত</span>
                          <span className="font-bold text-amber-700">{application.details.plTakenDays || 0} দিন</span>
                        </div>
                        <div className="bg-white p-1 rounded border border-blue-100">
                          <span className="text-[10px] text-slate-500 block font-sans">অবশিষ্ট ব্যালেন্স</span>
                          <span className="font-bold text-emerald-700">
                            {application.details.plRemainingDays !== undefined
                              ? application.details.plRemainingDays
                              : Math.max(0, (isOfficer ? 30 : 60) - (application.details.leaveDays || 0))} দিন
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {application.category === 'other' && (
                  <div className="space-y-1 pt-1 border-t border-slate-100">
                    <div>
                      <span className="text-slate-500">আবেদনের বিষয়: </span>
                      <strong className="text-blue-950">{application.details.otherSubjectBn || application.titleBn}</strong>
                    </div>
                    {application.details.otherCategoryType && (
                      <div>
                        <span className="text-slate-500">আবেদনের ধরন: </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
                          {application.details.otherCategoryType}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {application.category === 'clothing' && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="font-bold text-teal-950 flex items-center gap-1.5 text-xs">
                      <Package className="w-4 h-4 text-teal-700" />
                      <span>পরিবর্তনযোগ্য সরকারি ক্লোথিং আইটেম তালিকা</span>
                    </div>
                    {application.details.clothingItems && application.details.clothingItems.length > 0 ? (
                      <div className="overflow-x-auto border border-teal-200 rounded-lg">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-teal-50 text-teal-950 border-b border-teal-200">
                            <tr>
                              <th className="py-1.5 px-2.5">আইটেমের নাম</th>
                              <th className="py-1.5 px-2">বর্তমান সাইজ</th>
                              <th className="py-1.5 px-2">প্রার্থিত সাইজ</th>
                              <th className="py-1.5 px-2 text-center">পরিমাণ</th>
                              <th className="py-1.5 px-2">কারণ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-teal-100 bg-white">
                            {application.details.clothingItems.map((item) => (
                              <tr key={item.id}>
                                <td className="py-1.5 px-2.5 font-semibold text-slate-900">{item.itemNameBn}</td>
                                <td className="py-1.5 px-2">{item.currentSize || '-'}</td>
                                <td className="py-1.5 px-2 font-bold text-blue-900">{item.requestedSize}</td>
                                <td className="py-1.5 px-2 text-center font-mono">{toBengaliDigits(item.quantity)}</td>
                                <td className="py-1.5 px-2 text-slate-600">{item.reasonBn || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                    {application.details.clothingRemarks && (
                      <div className="text-[11px] text-slate-700 bg-teal-50/70 p-2 rounded border border-teal-200">
                        <strong>সরবরাহ মন্তব্য:</strong> {application.details.clothingRemarks}
                      </div>
                    )}
                  </div>
                )}

                {application.category === 'ta_da' && application.details.taDa && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between font-bold text-emerald-950 border-b border-emerald-200 pb-1">
                        <span>ভ্রমণ ও দৈনিক ভাতা দাবি (বা সে ফ গ - ১৭১৫)</span>
                        <span className="font-mono text-xs bg-white px-2 py-0.5 rounded border border-emerald-300">
                          {application.details.taDa.dutyType}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-slate-700">
                        <div>
                          গ্রেড: <strong>{getGradeInfo(application.details.taDa.payGradeNum || application.applicant.payGradeNum).labelBn}</strong>
                        </div>
                        <div>
                          মূল বেতন: <strong className="font-mono">{toBengaliDigits(application.details.taDa.basicPay || application.applicant.basicPay || '-')} ৳</strong>
                        </div>
                        <div>
                          মোট TA: <strong className="font-mono">৳ {formatTakaBn(application.details.taDa.totalClaimedTa)}</strong>
                        </div>
                        <div>
                          মোট DA: <strong className="font-mono">৳ {formatTakaBn(application.details.taDa.totalClaimedDa)}</strong>
                        </div>
                        <div>
                          বাদ অগ্রিম: <strong className="font-mono text-rose-700">৳ {formatTakaBn(application.details.taDa.advanceTakenAmount || 0)}</strong>
                          {application.details.taDa.advanceTakenFrom ? (
                            <span className="text-[11px] text-slate-600 ml-1">
                              ({application.details.taDa.advanceTakenFrom})
                            </span>
                          ) : null}
                        </div>
                        <div>
                          নিট পাওনা: <strong className="font-mono text-emerald-800">৳ {formatTakaBn(application.details.taDa.netPayableAmount)}</strong>
                        </div>
                        <div>
                          পি.আর.পি রুল: <strong className="font-bold">{application.details.taDa.prpRule || '১২৫ (বি)'}</strong>
                        </div>
                        {(application.details.taDa.spouseNameText || application.details.taDa.spouseNameEnText) && (
                          <div>
                            স্ত্রী:{' '}
                            <strong>
                              {application.details.taDa.spouseNameText}
                              {application.details.taDa.spouseNameEnText
                                ? ` (${application.details.taDa.spouseNameEnText})`
                                : ''}
                            </strong>
                          </div>
                        )}
                      </div>
                      <div className="pt-1 text-emerald-900 font-semibold">
                        কথায়: {application.details.taDa.netPayableWordsBn}
                      </div>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setShowTaDaSheet(true)}
                          className="w-full py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-amber-300" />
                          বা সে ফ গ - ১৭১৫ ফরম প্রদর্শন ও প্রিন্ট করুন
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {(application.details.spouseNameBn || application.details.spouseNameEn) && (
                  <div>
                    <span className="text-slate-500">জীবনসঙ্গীর নাম: </span>
                    <strong>
                      {application.details.spouseNameBn}
                      {application.details.spouseNameEn ? ` (${application.details.spouseNameEn})` : ''}
                    </strong>{' '}
                    {application.details.spouseFatherName && `(পিতা: ${application.details.spouseFatherName})`}
                  </div>
                )}

                {(application.details.childName || application.details.childNameEn) && (
                  <div className="p-2.5 bg-blue-50/70 rounded border border-blue-200 space-y-0.5 text-xs">
                    <div>
                      <span className="text-slate-600">সন্তানের নাম: </span>
                      <strong className="text-blue-950">
                        {application.details.childName}
                        {application.details.childNameEn ? ` (${application.details.childNameEn})` : ''}
                      </strong>
                      {application.details.childGender && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-white border border-blue-200 text-[10px] font-bold text-blue-900">
                          {application.details.childGender}
                        </span>
                      )}
                    </div>
                    {application.details.childDob && (
                      <div className="text-[11px] text-slate-600">
                        জন্ম তারিখ: <span className="font-mono font-semibold text-slate-800">{formatDateDMY(application.details.childDob)}</span>
                      </div>
                    )}
                    {application.category === 'education' && application.details.institutionName && (
                      <div className="text-[11px] text-slate-600">
                        শিক্ষা প্রতিষ্ঠান: <span className="font-semibold text-slate-800">{application.details.institutionName}</span>
                        {application.details.classOrGrade && ` (${application.details.classOrGrade})`}
                      </div>
                    )}
                  </div>
                )}

                {/* Attached Documents Section */}
                {((application.details.attachedFilesData && application.details.attachedFilesData.length > 0) ||
                  (application.details.attachedDocs && application.details.attachedDocs.length > 0)) && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <span className="text-slate-600 font-bold flex items-center gap-1.5 text-xs">
                      <Paperclip className="w-3.5 h-3.5 text-blue-900" />
                      সংযুক্ত প্রমাণক ও দলিলাদি ({application.details.attachedFilesData?.length || application.details.attachedDocs?.length}টি ফাইল):
                    </span>

                    <div className="space-y-1">
                      {application.details.attachedFilesData && application.details.attachedFilesData.length > 0 ? (
                        application.details.attachedFilesData.map((f) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between p-2 bg-slate-50 hover:bg-blue-50/50 rounded border border-slate-200 text-xs transition-colors"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <FileText className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                              <span className="font-medium text-slate-800 truncate">{f.name}</span>
                              {f.sizeFormatted && (
                                <span className="text-[10px] text-slate-400 font-mono">({f.sizeFormatted})</span>
                              )}
                            </div>
                            {f.dataUrl && (
                              <a
                                href={f.dataUrl}
                                download={f.name}
                                className="flex items-center gap-1 text-[11px] text-blue-900 font-semibold hover:underline shrink-0 ml-2"
                              >
                                <Download className="w-3 h-3" /> ডাউনলোড
                              </a>
                            )}
                          </div>
                        ))
                      ) : (
                        application.details.attachedDocs?.map((doc, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 p-1.5 bg-slate-50 rounded border border-slate-200 text-xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                            <span className="font-medium text-slate-800">{doc}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Approval Chain Vertical Milestone Audit Log */}
          <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <History className="w-4 h-4 text-blue-900" />
                অনুমোদন ও সুপারিশ লগ (Audit History)
              </h4>
              <span className="text-[11px] text-slate-500 tabular-nums">
                মোট কার্যক্রম: {toBengaliDigits(application.approvalChain.length + (isPromulgated ? 1 : 0))}টি ধাপ
              </span>
            </div>

            <div className="relative pl-1">
              {application.approvalChain.map((step, idx) => {
                const isLastChain = idx === application.approvalChain.length - 1 && !isPromulgated;
                const StepIcon =
                  step.status === 'pending'
                    ? FileText
                    : step.status === 'approved'
                    ? ShieldCheck
                    : step.status === 'rejected'
                    ? XCircle
                    : step.actorRole === 'regulating_office'
                    ? Shield
                    : step.actorRole === 'additional_divisional_officer'
                    ? UserCheck
                    : step.actorRole === 'executive_officer'
                    ? Award
                    : Send;

                const iconRingClass =
                  step.status === 'approved'
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : step.status === 'rejected'
                    ? 'bg-rose-600 text-white border-rose-700'
                    : step.status === 'pending'
                    ? 'bg-blue-900 text-amber-300 border-blue-950'
                    : 'bg-blue-50 text-blue-900 border-blue-300';

                return (
                  <div key={idx} className="relative flex gap-3.5 pb-4 last:pb-0">
                    {!isLastChain && (
                      <div
                        className={`absolute left-[15px] top-8 bottom-0 w-0.5 ${
                          step.status === 'rejected' ? 'bg-rose-300' : 'bg-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <div
                      className={`relative z-10 w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${iconRingClass}`}
                    >
                      <StepIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 p-3 rounded-lg bg-slate-50/80 border border-slate-200 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{step.stageBn}</span>
                        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {step.timestamp ? formatDateDMY(step.timestamp) : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {step.officerNameBn} ({step.officerRankBn})
                      </div>
                      {step.comments && (
                        <div className="text-slate-800 bg-white p-2 rounded border border-slate-200 mt-1 italic">
                          &quot;{step.comments}&quot;
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isPromulgated && application.generatedGenform && (
                <div className="relative flex gap-3.5">
                  <div className="relative z-10 w-8 h-8 rounded-full border bg-blue-900 text-amber-300 border-blue-950 flex items-center justify-center shrink-0 mt-0.5">
                    <Stamp className="w-4 h-4" />
                  </div>
                  <div className="flex-1 p-3 rounded-lg bg-blue-50/60 border border-blue-200 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-blue-950">
                        অফিসিয়াল জেনফর্ম বাঃ নৌঃ ২৩৮ জারি সম্পন্ন ({application.generatedGenform.genformSlNo})
                      </span>
                      <span className="text-[11px] text-blue-800 font-mono tabular-nums">
                        {formatDateDMY(application.generatedGenform.signDate)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-700">
                      {application.generatedGenform.signatoryName} ({application.generatedGenform.signatoryRank})
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Admin Policy Notice: Admin cannot forward or recommend, can only edit if needed */}
          {isAdmin && (
            <div className="bg-slate-100 p-4 rounded-lg border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Shield className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    এডমিন পর্যবেক্ষণ ও ব্যবস্থাপনা মোড (Admin View)
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    বাংলাদেশ নৌবাহিনী চেইন অব কমান্ড বিধি অনুযায়ী <strong>Admin কোন আবেদন ফরওয়ার্ড বা সুপারিশ করতে পারবে না</strong> (অনুমোদন চেইনের সংশ্লিষ্ট কর্মকর্তা তা সম্পন্ন করবেন)। শুধুমাত্র প্রয়োজন হলে Admin হিসেবে আপনি আবেদনটি এডিট/সংশোধন করতে পারেন।
                  </p>
                </div>
              </div>
              {canEdit && onEdit && (
                <button
                  onClick={() => onEdit(application)}
                  className="px-3.5 py-2 bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold rounded shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                  আবেদন এডিট করুন (Edit)
                </button>
              )}
            </div>
          )}

          {/* Action Decision Area for Active Authority */}
          {stageInfo.canReview && application.status !== 'rejected' && application.status !== 'promulgated' && (
            <div className="bg-amber-50/80 p-5 rounded-lg border border-amber-300 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-amber-700" />
                  আপনার ভূমিকা: {currentUser.roleTitleBn} ({currentUser.nameBn})
                </h4>
                <span className="text-[11px] font-semibold text-amber-800">
                  বর্তমান পর্যায়: {stageInfo.currentStageNameBn}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-950 mb-1">
                  পর্যবেক্ষণ ও সুপারিশ / অনুমোদন মন্তব্য:
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={2}
                  placeholder="নিয়মানুযায়ী যাচাই ও সুপারিশপূর্বক পরবর্তী পর্যায়ে অগ্রগামী করার মন্তব্য..."
                  className="w-full p-2.5 border border-amber-300 rounded-md text-xs bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  onClick={handleActionClick}
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold rounded-md shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-amber-300" />
                  {stageInfo.actionButtonLabelBn}
                </button>

                <div>
                  {!isRejecting ? (
                    <button
                      onClick={() => setIsRejecting(true)}
                      className="text-xs text-rose-700 hover:underline font-medium cursor-pointer"
                    >
                      আবেদন প্রত্যাখ্যান করুন
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="প্রত্যাখ্যানের সুনির্দিষ্ট কারণ..."
                        className="px-2 py-1 text-xs border rounded bg-white"
                      />
                      <button
                        onClick={() => onReject(application.id, rejectReason || 'বিধি মোতাবেক অনুমোদনযোগ্য নয়।')}
                        className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white text-xs rounded font-medium cursor-pointer"
                      >
                        নিশ্চিত প্রত্যাখ্যান
                      </button>
                      <button
                        onClick={() => setIsRejecting(false)}
                        className="text-xs text-slate-500 cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Trigger Genform Publication Button when Approved (Not needed for Self-Prepared TA/DA or Clothing Exchange) */}
          {application.status === 'approved' && !isSelfPreparedTaDa && (
            isClothingApp ? (
              <div className="space-y-3">
                {/* Supply Officer Approval Notification Banner */}
                <div className="bg-emerald-50 p-4 sm:p-5 rounded-lg border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-emerald-950">
                        সরবরাহ কর্মকর্তা কর্তৃক আবেদনটি অনুমোদিত হয়েছে (ক্লোথিং অফিসে প্রেরিত)
                      </h4>
                      <p className="text-[11px] text-emerald-800 mt-0.5">
                        সরকারি ক্লোথিং আইটেম পরিবর্তনের এই আবেদনের প্রেক্ষিতে কোনো জেনফর্ম (বাঃ নৌঃ ২৩৮) জারি হবে না। আবেদনটি PDF আকারে প্রিন্ট করা যাবে এবং ক্লোথিং অফিস হতে এককালীন মালামাল ইস্যু করা যাবে।
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowClothingPrintModal(true)}
                    className="px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-amber-200" />
                    আবেদনটি PDF প্রিন্ট করুন
                  </button>
                </div>

                {/* One-Time Item Issuance Status or Clothing Office Issue Action */}
                {application.clothingIssued ? (
                  <div className="bg-teal-50 p-4 sm:p-5 rounded-lg border-2 border-teal-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-teal-700 text-white flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs sm:text-sm font-extrabold text-teal-950">
                          মালামাল ইস্যু হয়েছে (Clothing Items Issued)
                        </h4>
                        <p className="text-[11px] text-teal-900 font-medium">
                          এই আবেদনের প্রেক্ষিতে ইতিমধ্যেই ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন হয়েছে। পুনরায় আর মালামাল ইস্যু করা যাবে না।
                        </p>
                        <div className="text-[11px] text-teal-800 font-mono">
                          ইস্যুকারী: {application.clothingIssuedByRank}{' '}
                          {application.clothingIssuedByName} ({application.clothingIssuedByPNo}) ·
                          তারিখ:{' '}
                          {application.clothingIssuedAt
                            ? formatDateDMY(application.clothingIssuedAt)
                            : '-'}
                          {application.clothingIssueRemarks
                            ? ` · মন্তব্য: "${application.clothingIssueRemarks}"`
                            : ''}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-teal-800 text-white font-bold text-xs shrink-0 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-300" />
                      ইস্যু সম্পন্ন ও লকড
                    </span>
                  </div>
                ) : currentUser.role === 'clothing_office' && onIssueClothingItems ? (
                  <div className="bg-amber-50/90 p-4 sm:p-5 rounded-lg border-2 border-amber-400 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-amber-700" />
                        ক্লোথিং অফিস — অনুমোদিত মালামাল ইস্যু কার্যক্রম
                      </h4>
                      <span className="text-[11px] font-semibold text-amber-900">
                        সতর্কতা: একবার মালামাল ইস্যু করলে পুনরায় ইস্যু করা যাবে না
                      </span>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-amber-950 mb-1">
                        মালামাল ইস্যু মন্তব্য / স্টোর ভাউচার নং (ঐচ্ছিক):
                      </label>
                      <input
                        type="text"
                        value={clothingIssueRemarks}
                        onChange={(e) => setClothingIssueRemarks(e.target.value)}
                        placeholder="যেমন: স্টোর রেজিস্টার অনুযায়ী সকল ক্লোথিং আইটেম নাবিকের নিকট ইস্যু করা হলো..."
                        className="w-full px-3 py-2 border border-amber-300 rounded-md text-xs bg-white focus:outline-none focus:ring-1 focus:ring-amber-600"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onIssueClothingItems(
                            application.id,
                            clothingIssueRemarks.trim() ||
                              'সরবরাহ কর্মকর্তার অনুমোদনক্রমে ক্লোথিং অফিস কর্তৃক মালামাল ইস্যু সম্পন্ন হলো।'
                          )
                        }
                        className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 text-amber-300" />
                        মালামাল ইস্যু সম্পন্ন করুন (Issue Clothing Items)
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowClothingPrintModal(true)}
                        className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        প্রিন্ট প্রিভিউ (PDF)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-100 p-3.5 rounded-lg border border-slate-300 text-xs text-slate-700 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      আবেদনটি সরবরাহ কর্মকর্তা কর্তৃক অনুমোদিত হয়ে <strong>ক্লোথিং অফিসে</strong> মালামাল ইস্যুর অপেক্ষায় রয়েছে।
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-emerald-50 p-5 rounded-lg border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {application.targetFinalAuthority === 'executive_officer' || application.category === 'leave' || application.category === 'marriage'
                      ? 'আবেদনটি নির্বাহী কর্মকর্তা (XO) কর্তৃক চূড়ান্ত অনুমোদিত!'
                      : 'আবেদনটি অধিনায়ক (CO) কর্তৃক চূড়ান্ত অনুমোদিত!'}
                  </h4>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    {canPublish
                      ? 'আপনি জেনফর্ম ইস্যু কর্মকর্তা হিসেবে এখন অফিসিয়াল বাঃ নৌঃ ২৩৮ প্রস্তুত ও প্রকাশ করতে পারবেন।'
                      : 'সাধারণ তথ্য (বাঃ নৌঃ ২৩৮) শুধুমাত্র জেনফর্ম ইস্যু কর্মকর্তা কর্তৃক প্রকাশিত হবে।'}
                  </p>
                </div>

                {canPublish ? (
                  <button
                    onClick={() => onOpenPublisher(application)}
                    className="px-4 py-2.5 bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold rounded-md shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Stamp className="w-4 h-4 text-amber-300" />
                    জেনফর্ম ২৩৮ প্রস্তুত ও প্রকাশ করুন
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded border border-slate-300 text-slate-600 text-xs font-medium shrink-0">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    শুধুমাত্র জেনফর্ম ইস্যু কর্মকর্তা জারির ক্ষমতা রাখেন
                  </div>
                )}
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {isOwner && !isAdmin && isNextOfficerAccepted && (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded text-[11px] font-medium">
                <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>পরবর্তী কর্মকর্তা আবেদনটি গ্রহণ করায় আবেদনকারী কর্তৃক এডিট ও ডিলিট লক রয়েছে।</span>
              </div>
            )}
            {canEdit && onEdit && (
              <button
                onClick={() => onEdit(application)}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                সংশোধন করুন (Edit)
              </button>
            )}
            {canDelete && onDelete && !isDeleteConfirming && (
              <button
                type="button"
                onClick={() => setIsDeleteConfirming(true)}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                মুছুন (Delete)
              </button>
            )}
            {canDelete && onDelete && isDeleteConfirming && (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-300 px-2.5 py-1 rounded">
                <span className="text-[11px] font-semibold text-rose-900">
                  আবেদনটি মুছে ফেলবেন?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(application.id);
                    setIsDeleteConfirming(false);
                  }}
                  className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded text-[11px] font-bold cursor-pointer"
                >
                  হ্যাঁ, মুছুন
                </button>
                <button
                  type="button"
                  onClick={() => setIsDeleteConfirming(false)}
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 text-[11px] font-medium cursor-pointer"
                >
                  বাতিল
                </button>
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 text-white rounded-md text-xs hover:bg-slate-700 transition-colors cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>

      {showTaDaSheet && application.category === 'ta_da' && application.details.taDa && (
        <TaDaFormDocumentView
          application={application}
          onClose={() => setShowTaDaSheet(false)}
        />
      )}

      {showApplicantBiodata && (
        <BiodataSheetModal
          person={resolvedBiodataPerson}
          onClose={() => setShowApplicantBiodata(false)}
        />
      )}

      {showClothingPrintModal && (
        <ClothingApplicationPrintModal
          application={application}
          onClose={() => setShowClothingPrintModal(false)}
        />
      )}
    </div>
  );
};
