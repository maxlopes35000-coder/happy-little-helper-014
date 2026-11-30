import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { resolve, join } from "node:path";

// C16 measures the browser-delivered bundle, not the server runtime.
// Server output includes SSR chunks, source maps and bundled server libraries;
// counting it against a client bundle budget creates a false failure.
const layouts = [
  [".output/public"],
  [".vercel/output/static"],
  ["dist/client"],
  ["dist"],
];
const layout = layouts.find(([client]) => existsSync(resolve(client)));
if (!layout) {
  throw new Error("C16 performance gate requires a client build in .output/public, .vercel/output/static, dist/client or dist");
}
const roots = layout.map((dir) => resolve(dir));
let total = 0;
const files: Array<{ path: string; bytes: number }> = [];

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
      const bytes = (await stat(path)).size;
      total += bytes;
      files.push({ path, bytes });
    }
  }
}

for (const root of roots) await walk(root);
if (!files.length) {
  throw new Error("C16 performance gate found no client assets to measure");
}

const maxTotalBytes = 12 * 1024 * 1024;
if (total > maxTotalBytes) {
  throw new Error(`C16 client bundle budget exceeded: ${total} bytes > ${maxTotalBytes}`);
}
const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
console.log(JSON.stringify({
  gate: "C16_CLIENT_BUNDLE_SIZE",
  status: "pass",
  measured: layout[0],
  totalBytes: total,
  maxTotalBytes,
  largest,
}, null, 2));
