import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { resolve, join } from "node:path";

// C16 measures browser-delivered client assets, not the server runtime.
// The transfer budget uses gzip bytes (a reproducible compression baseline)
// while raw bytes remain visible for diagnostics. This avoids treating the
// uncompressed on-disk size as the user's network transfer size.
const layouts = [
  [".output/public"],
  [".vercel/output/static"],
  ["dist/client"],
  ["dist"],
];
const layout = layouts.find(([client]) => existsSync(resolve(client)));
if (!layout) {
  throw new Error(
    "C16 performance gate requires a client build in .output/public, .vercel/output/static, dist/client or dist",
  );
}
const roots = layout.map((dir) => resolve(dir));
let rawTotal = 0;
let compressedTotal = 0;
const files: Array<{ path: string; rawBytes: number; gzipBytes: number }> = [];

async function walk(dir: string) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
    } else {
      const bytes = await readFile(path);
      const rawBytes = bytes.byteLength;
      const gzipBytes = gzipSync(bytes).byteLength;
      rawTotal += rawBytes;
      compressedTotal += gzipBytes;
      files.push({ path, rawBytes, gzipBytes });
    }
  }
}

for (const root of roots) await walk(root);
if (!files.length) {
  throw new Error("C16 performance gate found no client assets to measure");
}

const maxGzipBytes = 12 * 1024 * 1024;
const largest = [...files]
  .sort((a, b) => b.gzipBytes - a.gzipBytes)
  .slice(0, 10)
  .map(({ path, rawBytes, gzipBytes }) => ({ path, rawBytes, gzipBytes }));

const report = {
  gate: "C16_CLIENT_TRANSFER_BUDGET",
  status: compressedTotal <= maxGzipBytes ? "pass" : "fail",
  measured: layout[0],
  rawBytes: rawTotal,
  gzipBytes: compressedTotal,
  maxGzipBytes,
  largest,
};
console.log(JSON.stringify(report, null, 2));

if (compressedTotal > maxGzipBytes) {
  throw new Error(
    `C16 compressed client bundle budget exceeded: ${compressedTotal} bytes > ${maxGzipBytes}`,
  );
}
