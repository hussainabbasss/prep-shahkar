import { execSync } from "node:child_process";

/**
 * The suite only ever talks to the local Supabase (`npx supabase start`), because it wipes the database first.
 * Playwright's workers inherit these from the main process, so the CLI is asked once per run.
 */
function load() {
  if (process.env.E2E_SUPABASE) return JSON.parse(process.env.E2E_SUPABASE) as { url: string; publishable: string; secret: string };
  const status = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const env = { url: status.API_URL, publishable: status.PUBLISHABLE_KEY, secret: status.SECRET_KEY };
  process.env.E2E_SUPABASE = JSON.stringify(env);
  return env;
}
export const local = load();
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(local.url)) throw new Error("The e2e suite must run on a local Supabase.");

export const MAIL_PORT = 3199;
/** What the app is built and served with. These win over .env.local. */
export const appEnv = {
  NEXT_DIST_DIR: ".next-e2e",
  NEXT_PUBLIC_SUPABASE_URL: local.url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.publishable,
  SUPABASE_SECRET_KEY: local.secret,
  SUPABASE_JWKS_URL: `${local.url}/auth/v1/.well-known/jwks.json`,
  SITE_URL: "http://localhost:3100",
  RESEND_API_KEY: "e2e",
  RESEND_BASE_URL: `http://127.0.0.1:${MAIL_PORT}`, // a stand-in that keeps the emails, started by global-setup.ts
  EMAIL_FROM: "Shahkar Prep <test@example.com>",
};
