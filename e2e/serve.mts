/** Serves the last e2e build on :3100, for E2E_REUSE=1. Run: node e2e/serve.mts */
import { spawn } from "node:child_process";

import { appEnv } from "./env.ts";

spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3100"], { stdio: "inherit", env: { ...process.env, ...appEnv } });
