import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { resolve, join } from "node:path";

import { existsSync } from "node:fs";

// Nitro writes to a different directory per target: .output (node/CI default),
// .vercel/output (Vercel preset) or dist (Lovable/Cloudflare build). Measure the
// first layout that exists; the budget itself is unchanged.
const layouts = [
  [".output/server", ".output/public"],
  [".vercel/output/functions", ".vercel/output/static"],
  ["dist/server", "dist/client"],
];
const layout = layouts.find(([server]) => existsSync(resolve(server))) ?? layouts[0];
const roots = layout.map((dir) => resolve(dir));
let total = 0;
const files: Array<{ path: string; bytes: number }> = [];

async function walk(dir: string) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else {
      const bytes = (await stat(path)).size;
      total += bytes;
      files.push({ path, bytes });
    }
  }
}

for (const root of roots) await walk(root);
if (!files.length) throw new Error("C16 performance gate requires a production build in .output, .vercel/output or dist");

const maxTotalBytes = 12 * 1024 * 1024;
if (total > maxTotalBytes) {
  throw new Error(`C16 bundle budget exceeded: ${total} bytes > ${maxTotalBytes}`);
}
const largest = [...files].sort((a,b)=>b.bytes-a.bytes).slice(0,5);
console.log(JSON.stringify({ gate: "C16_BUILD_SIZE", status: "pass", totalBytes: total, maxTotalBytes, largest }, null, 2));
