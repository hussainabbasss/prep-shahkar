import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { stateFor } from "./helpers";
import { at } from "./seed";

/** WCAG 2.x A/AA scan (styling.md R7). Mockups are inert, decorative and labelled as one image, so they are excluded. */
const pages = ["/", "/study-material", "/register", "/login", "/pending", "/pay", "/app", "/app/books", "/admin/orders", "/admin/mail", "/app/attempt/:open", "/app/attempt/:second/result", "/app/attempt/:second/review?filter=wrong", "/app/topicals", "/app/profile", "/admin", "/admin/payments", "/admin/questions", "/admin/questions/:question", "/admin/settings", "/admin/questions/import"];

for (const theme of ["light", "dark"] as const) {
  for (const path of pages) {
    test.describe(path, () => {
    test.use({ storageState: stateFor(path) });
    test(`${theme}: ${path} has no WCAG A/AA violations`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(at(path));
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .exclude("[inert]")
        .exclude("nextjs-portal")
        .analyze();
      const summary = results.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.slice(0, 4).map((n) => `   ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1] ?? ""}`).join("\n")}`,
      );
      expect(summary, summary.join("\n\n")).toEqual([]);
    });
    });
  }
}
