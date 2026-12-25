// Fails if components use raw hex colours or arbitrary Tailwind colour values (styling.md R1, §15.4).
// Allowed: globals.css, lib/design-tokens.ts, public/, sample data, PDF/email code.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = ["app", "components"];
const skip = [/globals\.css$/, /app[\\/]layout\.tsx$/, /components[\\/]charts[\\/]/];
const hex = /#[0-9a-fA-F]{3,8}\b/;
const arbitraryColour = /\b(?:bg|text|border|fill|stroke|outline|ring|from|to|via)-\[(?:#|rgb|hsl|oklch)/;
const problems = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(p) && !skip.some((s) => s.test(p))) {
      readFileSync(p, "utf8").split("\n").forEach((line, i) => {
        if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
        if (hex.test(line) && !/href=|#q-|#main/.test(line)) problems.push(`${p}:${i + 1}: raw hex colour`);
        if (arbitraryColour.test(line)) problems.push(`${p}:${i + 1}: arbitrary colour value`);
      });
    }
  }
}
roots.forEach(walk);
if (problems.length) {
  console.error(`Design-token check failed (styling.md R1):\n${problems.join("\n")}`);
  process.exit(1);
}
console.log("Design-token check passed.");
