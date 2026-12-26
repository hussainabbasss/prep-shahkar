import { expect, type Page } from "@playwright/test";

/** Collects console errors and uncaught page errors (hydration mismatches show up here). */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/Download the React DevTools|\[Fast Refresh\]|favicon/i.test(t)) return;
    errors.push(t);
  });
  page.on("pageerror", (e) => errors.push(`pageerror on ${page.url()}: ${e.message}`));
  return {
    errors,
    expectNone: () => expect(errors, errors.join("\n\n")).toEqual([]),
  };
}

export async function noHorizontalScroll(page: Page) {
  const { sw, vw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }));
  expect(sw, `page is ${sw}px wide in a ${vw}px viewport`).toBeLessThanOrEqual(vw);
}

/** Saved sign-in for a page: admin pages need the admin, app pages the student, the rest a visitor. */
export const stateFor = (path: string) =>
  path.startsWith("/admin") ? "e2e/.auth/admin.json" : path.startsWith("/app") ? "e2e/.auth/student.json" : path === "/pending" ? "e2e/.auth/pending.json" : path === "/pay" ? "e2e/.auth/unpaid.json" : { cookies: [], origins: [] };
