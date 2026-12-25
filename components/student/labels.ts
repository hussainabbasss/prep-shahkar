import type { FeedbackCategory, FlagReason } from "@/lib/types";

/** Plain (server-safe) label maps. Client modules can't export values to server components. */
export const flagReasonLabel: Record<FlagReason, string> = {
  wrong_key: "Wrong answer key",
  two_correct: "Two correct options",
  typo: "Typo / unclear wording",
  explanation_wrong: "Explanation is wrong",
  rendering: "Image or maths not showing",
  other: "Other",
};

export const feedbackCategories: { value: FeedbackCategory; label: string }[] = [
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature request" },
  { value: "content", label: "Content" },
  { value: "payment", label: "Payment" },
  { value: "other", label: "Other" },
];
