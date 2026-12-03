export const DEFAULT_C16_MAX_MB = 150;
export const C16_WARNING_THRESHOLD_PERCENT = 85;
const BYTES_PER_MIB = 1024 * 1024;

export interface BuildFileEntry {
  path: string;
  bytes: number;
  root: string;
}

export interface BuildBudgetReport {
  gate: "C16_BUILD_SIZE";
  status: "pass" | "fail";
  warning: boolean;
  totalBytes: number;
  totalMb: number;
  maxTotalBytes: number;
  maxTotalMb: number;
  usagePercent: number;
  breakdown: Array<{ root: string; bytes: number; mb: number; files: number }>;
  largest: Array<{ path: string; bytes: number; mb: number }>;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function resolveMaxBudgetBytes(rawEnvMb?: string): { maxTotalBytes: number; maxTotalMb: number } {
  if (rawEnvMb === undefined || rawEnvMb.trim() === "") {
    return { maxTotalBytes: DEFAULT_C16_MAX_MB * BYTES_PER_MIB, maxTotalMb: DEFAULT_C16_MAX_MB };
  }
  const parsed = Number(rawEnvMb.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid C16_MAX_BUNDLE_MB value: "${rawEnvMb}". Expected a positive number in MiB.`);
  }
  return { maxTotalBytes: Math.round(parsed * BYTES_PER_MIB), maxTotalMb: round2(parsed) };
}

export function evaluateBuildBudget(
  files: readonly BuildFileEntry[],
  maxTotalBytes: number,
  topCount = 10,
): BuildBudgetReport {
  const byRoot = new Map<string, { bytes: number; files: number }>();
  let totalBytes = 0;

  for (const file of files) {
    totalBytes += file.bytes;
    const prev = byRoot.get(file.root) ?? { bytes: 0, files: 0 };
    prev.bytes += file.bytes;
    prev.files += 1;
    byRoot.set(file.root, prev);
  }

  const usagePercent = maxTotalBytes > 0 ? round2((totalBytes / maxTotalBytes) * 100) : 100;
  const status = totalBytes > maxTotalBytes ? "fail" : "pass";
  const warning = status === "pass" && usagePercent >= C16_WARNING_THRESHOLD_PERCENT;

  const breakdown = [...byRoot.entries()].map(([root, info]) => ({
    root,
    bytes: info.bytes,
    mb: round2(info.bytes / BYTES_PER_MIB),
    files: info.files,
  }));

  const largest = [...files]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, topCount)
    .map((f) => ({ path: f.path, bytes: f.bytes, mb: round2(f.bytes / BYTES_PER_MIB) }));

  return {
    gate: "C16_BUILD_SIZE",
    status,
    warning,
    totalBytes,
    totalMb: round2(totalBytes / BYTES_PER_MIB),
    maxTotalBytes,
    maxTotalMb: round2(maxTotalBytes / BYTES_PER_MIB),
    usagePercent,
    breakdown,
    largest,
  };
}