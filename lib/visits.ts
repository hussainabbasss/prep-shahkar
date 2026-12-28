/** Pages that count as a visit: the ones a possible buyer sees. Login and account pages are left out. */
export const VISIT_PATHS: readonly string[] = ["/", "/study-material", "/register", "/about", "/contact", "/privacy", "/terms"];
export const VISITOR_COOKIE = "sp_visitor";
export const VISITOR_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
