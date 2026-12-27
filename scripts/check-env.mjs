// Runs before every Netlify build. Keeps the two databases apart: only main may use the live one, and main may use nothing else.
// A stopped build changes nothing: the version already online stays up.
const LIVE = "kddioopfjpluwrxemoyj";
const branch = process.env.BRANCH ?? "";
const usesLive = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").includes(`//${LIVE}.`);
if (process.env.NETLIFY && usesLive !== (branch === "main")) {
  console.error(usesLive ? `Stopped: branch "${branch}" is set up with the LIVE database. Give it the dev keys.` : "Stopped: main is not set up with the live database. Check NEXT_PUBLIC_SUPABASE_URL.");
  process.exit(1);
}
