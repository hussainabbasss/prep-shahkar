/** Where an account belongs. Used by the middleware, the login action and the layouts. */
export type AccessRow = { role: string; status: string; access_expires_at: string | null };

export function homeFor(p: AccessRow): "/admin" | "/app" | "/pending" | "/resubmit" | "/expired" | "/suspended" {
  if (p.status === "suspended") return "/suspended";
  if (p.role === "admin" && p.status === "approved") return "/admin";
  if (p.status === "pending") return "/pending";
  if (p.status === "rejected") return "/resubmit";
  if (p.status === "approved" && p.access_expires_at && new Date(p.access_expires_at) > new Date()) return "/app";
  return "/expired";
}

const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`);

export function mayOpen(p: AccessRow, path: string) {
  const home = homeFor(p);
  if (under(path, "/admin")) return home === "/admin";
  if (under(path, "/app")) return home === "/app" || home === "/admin";
  if (path === "/resubmit") return home === "/resubmit" || home === "/expired"; // renewing uses the same form
  if (path === "/pay") return home === "/pending"; // the page checks whether a payment is already waiting
  return path === home;
}
