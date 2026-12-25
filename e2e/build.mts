/** Builds the app against the local Supabase, for E2E_SKIP_BUILD=1. Run: node e2e/build.mts */
import { execSync } from "node:child_process";

import { appEnv } from "./env.ts";

execSync("npm run build", { stdio: "inherit", env: { ...process.env, ...appEnv } });
