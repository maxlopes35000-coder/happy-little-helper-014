import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { resolve, join, relative } from "node:path";
import { evaluateBuildBudget, resolveMaxBudgetBytes, type BuildFileEntry } from "../src/services/c16-budget-policy";

// Nitro writes to a different directory per target: .output (node/CI default),
// .vercel/output (Vercel preset) or dist (Lovable/Cloudflare build). Measure the
// first layout that exists; never remove platform assets to shrink MB.
const layouts: ReadonlyArray<readonly [string, string]> = [
  [".output/server", ".output/public"],
  [".vercel/output/functions", ".vercel/output/static"],
  ["dist/server", "dist/client"],
];
const layout = layouts.find(([server]) => existsSync(resolve(server))) ?? layouts[0]!;
const files: BuildFileEntry[] = [];

async function walk(dir: string, rootLabel: string) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path, rootLabel);
    else {
      const bytes = (await stat(path)).size;
      files.push({ path: relative(process.cwd(), path), bytes, root: rootLabel });
    }
  }
}

for (const dir of layout) await walk(resolve(dir), dir);
if (!files.length) throw new Error("C16 performance gate requires a production build in .output, .vercel/output or dist");

const { maxTotalBytes } = resolveMaxBudgetBytes(process.env["C16_MAX_BUNDLE_MB"]);
const report = evaluateBuildBudget(files, maxTotalBytes);
console.log(JSON.stringify(report, null, 2));
if (report.status === "fail") {
  throw new Error(
    `C16 bundle budget exceeded: ${report.totalMb} MiB (${report.totalBytes} bytes) > ${report.maxTotalMb} MiB (${report.maxTotalBytes} bytes). Raise C16_MAX_BUNDLE_MB if growth is intentional.`,
  );
}
