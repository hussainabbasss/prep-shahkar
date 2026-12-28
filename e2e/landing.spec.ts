import { expect, test } from "@playwright/test";

import { noHorizontalScroll, watchErrors } from "./helpers";

test.describe("landing page", () => {
  test("header links scroll to their section and highlight it", async ({ page }) => {
    const watch = watchErrors(page);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(page.getByRole("heading", { name: "Pricing" })).toBeInViewport();
    await expect(nav.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "true");
    // The sticky header must not cover the section heading
    const headingTop = await page.getByRole("heading", { name: "Pricing" }).evaluate((el) => el.getBoundingClientRect().top);
    expect(headingTop).toBeGreaterThanOrEqual(64);

    await nav.getByRole("link", { name: "FAQ" }).click();
    await expect(page.getByRole("heading", { name: "Questions, answered" })).toBeInViewport();
    await expect(nav.getByRole("link", { name: "FAQ" })).toHaveAttribute("aria-current", "true");
    watch.expectNone();
  });

  test("scroll-spy follows manual scrolling", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { name: "Why Shahkar Prep" }).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Features" })).toHaveAttribute("aria-current", "true");
  });

  test("product tour works with clicks, arrows and keyboard", async ({ page }) => {
    await page.goto("/#tour");
    const tabs = page.getByRole("tablist", { name: "Product screens" });
    await tabs.getByRole("tab", { name: "Results" }).click();
    await expect(tabs.getByRole("tab", { name: "Results" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("img", { name: /Results screen/ })).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(tabs.getByRole("tab", { name: "Review" })).toBeFocused();
    await expect(tabs.getByRole("tab", { name: "Review" })).toHaveAttribute("aria-selected", "true");

    await page.getByRole("button", { name: "Next screen" }).click();
    await expect(tabs.getByRole("tab", { name: "PDF export" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: "Next screen" }).click();
    await expect(tabs.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: "Previous screen" }).click();
    await expect(tabs.getByRole("tab", { name: "PDF export" })).toHaveAttribute("aria-selected", "true");
  });

  test("FAQ answers open and close", async ({ page }) => {
    await page.goto("/#faq");
    const q = page.getByRole("button", { name: "Can I get a refund?" });
    await q.click();
    await expect(page.getByRole("region", { name: "Can I get a refund?" })).toBeVisible();
    await q.click();
    await expect(page.getByRole("region", { name: "Can I get a refund?" })).toBeHidden();
  });

  test("register buttons lead to the form", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Register — takes a few minutes/ }).first().click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole("heading", { name: "Register", level: 1 })).toBeVisible();
  });

  test("light by default, dark on request", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("button", { name: "Change theme" }).first().click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});

test("terms and privacy are final, and the terms follow the settings", async ({ page }) => {
  for (const path of ["/terms", "/privacy"]) {
    await page.goto(path);
    await expect(page.getByText(/draft for review|placeholder/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "support@prep.shahkar.store" }).first()).toHaveAttribute("href", "mailto:support@prep.shahkar.store");
    await noHorizontalScroll(page);
  }
  await page.goto("/terms");
  await expect(page.getByText(/lasts \d+ months?\./)).toBeVisible();
  await expect(page.getByText(/up to \d+ devices? at a time/)).toBeVisible();
  await expect(page.getByText(/within 7 days of delivery/)).toBeVisible();
});
