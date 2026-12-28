import "server-only";

import { isMock } from "@/lib/auth/mock-flag";
import * as live from "./live";
import * as mock from "./mock";

/** Every screen reads through these functions. In mock mode they return sample data, otherwise Supabase. */
const source: typeof live = isMock ? mock : live;

export const {
  getSettings,
  getPrograms,
  getTopics,
  getStudentDashboard,
  listMocks,
  getTest,
  getAttemptForTaking,
  getAttemptResult,
  listTopicals,
  getTopicSession,
  listDrills,
  listHistory,
  getProgress,
  listMyFlags,
  listMyFeedback,
  getProfilePage,
  listNotifications,
  listMyOrders,
  listBookOrders,
  getOrderByLink,
  listMail,
  MAIL_LIMIT,
  getAdminBadges,
  getAdminStats,
  getSiteStats,
  listPayments,
  listStudents,
  getStudentDetail,
  listQuestionsAdmin,
  getQuestionAdmin,
  listImportBatches,
  listTestsAdmin,
  getTestAdmin,
  listTopicsAdmin,
  listCutoffs,
  listFlagsAdmin,
  listFeedbackAdmin,
  listAnnouncements,
  listReferralCodes,
  listAuditLog,
  listAdmins,
  getPassages,
  findReferralCode,
} = source;
