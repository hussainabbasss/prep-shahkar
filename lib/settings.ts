import type { Settings } from "@/lib/types";

/** Used until an admin saves something else. */
export const defaultSettings: Settings = {
  price: 1000,
  bookPack: { price: 5000, fullPrice: 6500, open: true },
  bookPrices: { maths: 2500, english: 2500, mock: 1000 },
  accessMonths: 6,
  maxDevices: 2,
  refundText: "Refunds are not applicable once your payment has been approved.",
  paymentAccounts: [],
  predictorBand: 30,
  roundDates: { 1: null, 2: null, 3: null },
  testDefaults: { minutes: 165, maths: 45, english: 45, correct: 4, wrong: 0, skipped: 0 },
  emailTemplates: {
    approval: {
      subject: "You're in. Log in to Shahkar Prep",
      body: "Hi {name},\n\nYour payment has been verified. You can now log in and start practising.\n\nYour access runs until {expiry}.\n\nGood luck with your preparation.",
    },
    rejection: {
      subject: "We couldn't verify your payment",
      body: "Hi {name},\n\nWe couldn't verify your payment for this reason:\n\n{reason}\n\nYou can send your payment details again using the link below.",
    },
  },
};

/** Database key for each setting. Public ones are readable by visitors (the landing page needs them). */
export const settingKeys: { [K in keyof Settings]: { key: string; isPublic: boolean } } = {
  price: { key: "price", isPublic: true },
  bookPack: { key: "book_pack", isPublic: true },
  bookPrices: { key: "book_prices", isPublic: true },
  accessMonths: { key: "access_months", isPublic: true },
  maxDevices: { key: "max_devices", isPublic: true },
  refundText: { key: "refund_text", isPublic: true },
  paymentAccounts: { key: "payment_accounts", isPublic: true },
  predictorBand: { key: "predictor_band", isPublic: true },
  roundDates: { key: "round_dates", isPublic: true },
  testDefaults: { key: "test_defaults", isPublic: false },
  emailTemplates: { key: "email_templates", isPublic: false },
};
