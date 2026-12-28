import { expect, test } from "@playwright/test";

import { noHorizontalScroll, stateFor, watchErrors } from "./helpers";
import { at } from "./seed";

const routes = [
  "/", "/register", "/login", "/forgot-password", "/reset-password", "/pending", "/pay",
  "/study-material", "/order/:guest", "/terms", "/privacy", "/about", "/contact",
  "/app", "/app/mocks", "/app/mocks/:mock", "/app/topicals", "/app/topicals/:topic",
  "/app/drills", "/app/history", "/app/progress", "/app/flags", "/app/feedback", "/app/profile", "/app/books",
  "/app/attempt/:open", "/app/attempt/:second/result", "/app/attempt/:second/review", "/app/attempt/:first/result",
  "/admin", "/admin/payments", "/admin/orders", "/admin/mail", "/admin/students", "/admin/students/:studentPage", "/admin/questions", "/admin/questions/new",
  "/admin/questions/:question", "/admin/questions/import", "/admin/tests", "/admin/tests/new", "/admin/tests/:mock", "/admin/topics",
  "/admin/cutoffs", "/admin/flags", "/admin/feedback", "/admin/announcements", "/admin/settings", "/admin/audit-log",
  "/admin/design",
];

for (const route of routes) {
  test.describe(route, () => {
  test.use({ storageState: stateFor(route) });
  test(`renders ${route} without errors`, async ({ page }) => {
    const watch = watchErrors(page);
    const res = await page.goto(at(route));
    expect(res?.status(), "HTTP status").toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    await noHorizontalScroll(page);
    watch.expectNone();
  });
  });
}

test("unknown route shows the branded 404", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
});
