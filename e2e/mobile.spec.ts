import { expect, test } from "@playwright/test";

import { noHorizontalScroll, watchErrors } from "./helpers";

test.describe("phone", () => {
  test("landing: no mockup in hero, menu links scroll to sections", async ({ page }) => {
    const watch = watchErrors(page);
    await page.goto("/");
    await noHorizontalScroll(page);
    await expect(page.getByRole("img", { name: /The Shahkar Prep test screen/ })).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Pricing" }).click();
    await expect(page.getByRole("heading", { name: "Pricing" })).toBeInViewport();
    await expect(page.getByRole("dialog")).toBeHidden();
    watch.expectNone();
  });

  test.describe("student", () => {
  test.use({ storageState: "e2e/.auth/student.json" });
  test("exam: bottom bar and palette sheet", async ({ page }) => {
    await page.goto("/app/mocks");
    await page.getByRole("link", { name: "Resume" }).click();
    await expect(page.getByText(/^Question 1 of/)).toBeVisible();
    await noHorizontalScroll(page);
    await page.getByRole("button", { name: "Next question" }).click();
    await expect(page.getByText(/^Question 2 of 90/)).toBeVisible();
    await page.getByRole("button", { name: /Open question palette/ }).click();
    await page.getByRole("button", { name: /^Question 30,/ }).click();
    await expect(page.getByText(/^Question 30 of 90/)).toBeVisible();
  });

  test("student panel: bottom tabs and More sheet", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("navigation", { name: "Student" }).last().getByRole("link", { name: "Mocks" }).click();
    await expect(page).toHaveURL(/\/app\/mocks$/);
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("link", { name: "History" }).click();
    await expect(page).toHaveURL(/\/app\/history$/);
  });

  });

  test.describe("admin", () => {
  test.use({ storageState: "e2e/.auth/admin.json" });
  test("admin: menu opens the navy sidebar", async ({ page }) => {
    await page.goto("/admin");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Payments" }).click();
    await expect(page).toHaveURL(/\/admin\/payments$/);
  });
  });
});
