// Read-only local audit. No network calls, secrets, database access or file writes.
import { PUBLIC_BACKEND } from "../src/config/public-backend";
import { backendIssues } from "../src/services/infrastructure-audit";

const targets = new Map<string, string>();
function label(url: string | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "invalid-url";
    const origin = parsed.origin;
    if (origin === new URL(PUBLIC_BACKEND.VITE_SUPABASE_URL).origin) return "original-cloud";
    const existing = targets.get(origin);
    if (existing) return existing;
    const target = `other-target-${targets.size + 1}`;
    targets.set(origin, target);
    return target;
  } catch { return "invalid-url"; }
}

const expectedTarget = process.env["NINJA_EXPECTED_BACKEND"]?.trim() || null;
const rawEnvironment = process.env["NINJA_DEPLOYMENT_ENV"];
const environment = rawEnvironment === "production" || rawEnvironment === "staging" ? rawEnvironment : "development";
const browserTarget = label(process.env["VITE_SUPABASE_URL"]);
const serverTarget = label(process.env["SUPABASE_URL"]);
const issues = backendIssues({ environment, browserTarget, serverTarget, expectedTarget, fallbackUsed: !browserTarget });
console.log(JSON.stringify({
  mode: "read-only", environment, browserTarget, serverTarget, expectedTarget,
  repositoryFallback: label(PUBLIC_BACKEND.VITE_SUPABASE_URL),
  findings: issues,
  note: "Target labels only; this report never changes configuration and is not proof of migration.",
}, null, 2));
if (issues.length) process.exitCode = 2;