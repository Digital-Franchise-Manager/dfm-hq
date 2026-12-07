// Top-level application destinations only. League-specific routes and
// authenticated account actions are separate future work.
export const DFM_ROUTES = {
  dashboard: "/",
  newsroom: "/newsroom",
  franchise: "/franchise-hq",
  franchiseCreate: "/franchise-hq/identity",
  drl: "/drl",
  classic: "/drl/classic-cup",
  draft: "/drl/draft-premiership",
  drlw: "/drlw",
  account: "/account",
  login: "/auth/login",
  register: "/auth/register",
  recovery: "/auth/recovery",
  resetPassword: "/auth/reset-password",
  authCallback: "/auth/callback",
} as const;
export type DfmRoute = keyof typeof DFM_ROUTES;

export function resolveDfmRoute(pathname: string): DfmRoute | "not-found" {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/dashboard") return "dashboard";
  for (const route of Object.keys(DFM_ROUTES) as DfmRoute[]) {
    if (DFM_ROUTES[route] === path) return route;
  }
  return "not-found";
}

export const DFM_ROUTE_TITLES: Record<DfmRoute | "not-found", string> = {
  dashboard: "DFM Dashboard",
  newsroom: "DFM Newsroom",
  franchise: "Franchise HQ",
  franchiseCreate: "Franchise Identity",
  drl: "Digital Rugby League",
  classic: "DRL Classic Cup",
  draft: "DRL Draft Premiership",
  drlw: "Digital Rugby League Women's",
  account: "DFM Account",
  login: "Sign in",
  register: "Register",
  recovery: "Account recovery",
  resetPassword: "Reset password",
  authCallback: "Email confirmation",
  "not-found": "Page not found",
};
