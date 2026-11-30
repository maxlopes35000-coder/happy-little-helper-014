export type BuildArtifactMeasurement = {
  path: string;
  bytes: number;
  gzipBytes: number;
};

export type BuildBudgetLimits = {
  serverRoot: string;
  publicRoot: string;
  maxServerGzipBytes?: number;
  maxPublicGzipBytes?: number;
  maxClientChunkGzipBytes?: number;
};

export type BuildBudgetResult = {
  serverBytes: number;
  serverGzipBytes: number;
  publicBytes: number;
  publicGzipBytes: number;
  largestClientChunk: { path: string; gzipBytes: number } | null;
  largestClientChunkGzipBytes: number;
  violations: string[];
};

const MiB = 1024 * 1024;

function withTrailingSlash(path: string): string {
  return path.endsWith("/") ? path : path + "/";
}

/**
 * Evaluates deployable server and static payloads independently using gzip size.
 * Raw combined output is not a browser-performance metric: it double-counts
 * server-only route chunks and lazy-loaded assets that are never sent together.
 */
export function evaluateBuildBudget(
  files: BuildArtifactMeasurement[],
  limits: BuildBudgetLimits,
): BuildBudgetResult {
  const serverPrefix = withTrailingSlash(limits.serverRoot);
  const publicPrefix = withTrailingSlash(limits.publicRoot);
  const serverFiles = files.filter((file) => file.path.startsWith(serverPrefix));
  const publicFiles = files.filter((file) => file.path.startsWith(publicPrefix));
  const clientChunks = publicFiles
    .filter((file) => file.path.startsWith(publicPrefix + "assets/") && (file.path.endsWith(".js") || file.path.endsWith(".mjs")))
    .sort((a, b) => b.gzipBytes - a.gzipBytes);
  const largestClientChunk = clientChunks[0] ?? null;
  const serverBytes = serverFiles.reduce((sum, file) => sum + file.bytes, 0);
  const serverGzipBytes = serverFiles.reduce((sum, file) => sum + file.gzipBytes, 0);
  const publicBytes = publicFiles.reduce((sum, file) => sum + file.bytes, 0);
  const publicGzipBytes = publicFiles.reduce((sum, file) => sum + file.gzipBytes, 0);
  const maxServerGzipBytes = limits.maxServerGzipBytes ?? 12 * MiB;
  const maxPublicGzipBytes = limits.maxPublicGzipBytes ?? 12 * MiB;
  const maxClientChunkGzipBytes = limits.maxClientChunkGzipBytes ?? 512 * 1024;
  const violations: string[] = [];

  if (!serverFiles.length) violations.push("server build output is missing");
  if (!publicFiles.length) violations.push("public build output is missing");
  if (serverGzipBytes > maxServerGzipBytes) violations.push("server gzip budget exceeded");
  if (publicGzipBytes > maxPublicGzipBytes) violations.push("public gzip budget exceeded");
  if (largestClientChunk && largestClientChunk.gzipBytes > maxClientChunkGzipBytes) {
    violations.push("client JavaScript chunk gzip budget exceeded");
  }

  return {
    serverBytes,
    serverGzipBytes,
    publicBytes,
    publicGzipBytes,
    largestClientChunk: largestClientChunk ? { path: largestClientChunk.path, gzipBytes: largestClientChunk.gzipBytes } : null,
    largestClientChunkGzipBytes: largestClientChunk?.gzipBytes ?? 0,
    violations,
  };
}
