import { summarizeReleaseGates, type ReleaseGate } from "./ninja-e2e-gates";

export const finalReleaseGates: ReleaseGate[] = [
  { name: "build", status: "blocked", reason: "Must be confirmed by the latest CI run." },
  { name: "typescript", status: "blocked", reason: "Must be confirmed by the latest CI run." },
  { name: "unit-tests", status: "blocked", reason: "Must be confirmed by the latest CI run." },
  { name: "lint", status: "blocked", reason: "Must be confirmed by the latest CI run." },
  { name: "database", status: "blocked", reason: "Production migration verification required." },
  { name: "provider-e2e", status: "blocked", reason: "Official provider sandbox credentials required." },
  { name: "critical-e2e", status: "blocked", reason: "Production-like deployment validation required." },
];

export function getReleaseSummary() {
  return summarizeReleaseGates(finalReleaseGates);
}
