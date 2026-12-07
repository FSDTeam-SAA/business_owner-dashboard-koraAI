export const BUSINESS_OWNER_ROLE = "business_owner";

export function normalizeRole(role?: string | null) {
  return String(role ?? "").trim().toLowerCase();
}

// Only business owners use this dashboard. Employees sign in to the employee app;
// employees with Front Desk access use the Front Desk dashboard.
export function isBusinessDashboardRole(role?: string | null) {
  return normalizeRole(role) === BUSINESS_OWNER_ROLE;
}
