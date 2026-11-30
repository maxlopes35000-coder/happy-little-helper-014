import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join, relative, resolve, sep } from "node:path";
import { evaluateBuildBudget, type BuildArtifactMeasurement } from "../src/services/c16-performance-budget";

// Nitro writes to a different directory per target: .output (node/CI default),
// .vercel/output (Vercel preset) or dist (Lovable/Cloudflare build).
const layouts = [
  [".output/server", ".output/public"],
  [".vercel/output/functions", ".vercel/output/static"],
  ["dist/server", "dist/client"],
] as const;
const layout = layouts.find(([server]) => existsSync(resolve(server))) ?? layouts[0];
const [serverDir, publicDir] = layout;
const roots = [resolve(serverDir), resolve(publicDir)];
const files: BuildArtifactMeasurement[] = [];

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
      continue;
    }

    const content = await readFile(path);
    files.push({
      path: relative(process.cwd(), path).split(sep).join("/"),
      bytes: content.byteLength,
      gzipBytes: gzipSync(content).byteLength,
    });
  }
}

for (const root of roots) await walk(root);
if (!files.length) {
  throw new Error("C16 performance gate requires a production build in .output, .vercel/output or dist");
}

const result = evaluateBuildBudget(files, { serverRoot: serverDir, publicRoot: publicDir });
if (result.violations.length) {
  throw new Error(`C16 performance budget exceeded: ${result.violations.join("; ")}`);
}

console.log(JSON.stringify({
  gate: "C16_BUILD_SIZE",
  status: "pass",
  limits: {
    serverGzipBytes: 12 * 1024 * 1024,
    publicGzipBytes: 12 * 1024 * 1024,
    clientChunkGzipBytes: 512 * 1024,
  },
  ...result,
}, null, 2));
