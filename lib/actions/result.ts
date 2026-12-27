/** What every action returns, so screens can show the reason when something didn't save. */
export type Result<T = object> = ({ ok: true } & T) | { ok: false; message: string; field?: string };

const messages: Record<string, string> = {
  NOT_ADMIN: "Only admins can do that.",
  NO_ACCESS: "Your access has ended. Refresh the page.",
  RATE_LIMITED: "You've sent a lot in the last hour. Try again later.",
  PAYMENT_NOT_PENDING: "Someone already reviewed this payment. Refresh to see the latest.",
  STUDENT_SUSPENDED: "This student is suspended. Unsuspend them first.",
  NOT_APPROVED_YET: "This student has no access yet. Approve their payment first.",
  NOT_SUSPENDED: "This student isn't suspended. Refresh to see the latest.",
  ACCOUNT_NOT_FOUND: "No account uses that email. Ask them to register first.",
  NOT_YOURSELF: "You can't change your own admin access.",
  ORDER_NOT_FOUND: "We couldn't find that order. Refresh to see the latest.",
  ORDER_REASON_REQUIRED: "Write a reason so the student knows why it was cancelled.",
  TEST_NOT_AVAILABLE: "This test isn't available any more.",
  TEST_EMPTY: "This test has no published questions yet.",
  QUESTION_NOT_AVAILABLE: "This question was just removed. Refresh to continue.",
  BATCH_NOT_AVAILABLE: "This batch was already rolled back. Refresh to see the latest.",
};

export function failed(error: { message: string; code?: string }, fallback = "That didn't save. Try again."): { ok: false; message: string } {
  const known = messages[error.message];
  if (!known) console.error("action failed:", error.code, error.message);
  return { ok: false, message: known ?? fallback };
}
