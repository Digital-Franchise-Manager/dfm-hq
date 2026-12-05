export const checks = ["connectivity", "authentication", "functional_test", "reliability", "performance"] as const;
export type Check = typeof checks[number];
export type Evidence = { passed: boolean; checkedAt: number };
export function departmentHealth(evidence: Partial<Record<Check, Evidence>>, now = Date.now(), maxAge = 300000) {
  const fresh = checks.map(key => evidence[key]).filter((e): e is Evidence => !!e && Number.isFinite(e.checkedAt) && e.checkedAt <= now && now - e.checkedAt <= maxAge);
  if (fresh.length !== checks.length) return { operational: false, health: null, status: "unverified" };
  const health = fresh.filter(e => e.passed).length * 20;
  return { operational: health === 100, health, status: health === 100 ? "connected" : "not_connected" };
}
