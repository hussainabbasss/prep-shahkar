/** Mock mode: sample accounts and data, no Supabase. Only ever on in `next dev`, never in a production build. */
export const isMock = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_MOCK_DATA === "1";
