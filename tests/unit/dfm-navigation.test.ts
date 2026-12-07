import { describe, expect, it } from "vitest";
import { DFM_ROUTES, DFM_ROUTE_TITLES, resolveDfmRoute } from "../../frontend/src/dfm/navigation/routes";

describe("DFM top-level navigation", () => {
  it("resolves every canonical destination and optional trailing slash", () => {
    for (const [route, path] of Object.entries(DFM_ROUTES)) {
      expect(resolveDfmRoute(path)).toBe(route);
      expect(resolveDfmRoute(path + (path === "/" ? "" : "/"))).toBe(route);
    }
  });
  it("has distinct Classic, Draft and DRLW destinations", () => {
    expect(new Set(Object.values(DFM_ROUTES)).size).toBe(Object.keys(DFM_ROUTES).length);
    expect(resolveDfmRoute("/drl/classic-cup")).toBe("classic");
    expect(resolveDfmRoute("/drl/draft-premiership")).toBe("draft");
    expect(resolveDfmRoute("/drlw")).toBe("drlw");
  });
  it("supports the dashboard alias but does not invent private or unknown routes", () => {
    expect(resolveDfmRoute("/dashboard")).toBe("dashboard");
    for (const path of ["/api/v1/health", "/ceo", "/drl/classic-cup/league/123", "/unknown", "/drl/CLASSIC-CUP"]) {
      expect(resolveDfmRoute(path)).toBe("not-found");
    }
  });
  it("has a meaningful title for every mapped route and unknown route", () => {
    for (const key of Object.keys(DFM_ROUTES)) expect(DFM_ROUTE_TITLES[key as keyof typeof DFM_ROUTES]).not.toBe("");
    expect(DFM_ROUTE_TITLES["not-found"]).toBe("Page not found");
  });
});
