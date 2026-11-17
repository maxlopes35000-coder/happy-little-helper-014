import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const names = ["applyAttachedFileSpec", "applyAttachedRequirements", "implementAttachedRequirements", "executeAttachedConfig", "runAttachedTask"];
const extensions = /\.(?:tsx?|jsx?|mjs|cjs|sql|html)$/;
function files(directory: string): string[] {
  return readdirSync(directory).flatMap(name => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return files(path);
    return extensions.test(name) ? [path] : [];
  });
}

describe("app never depends on invented attachment commands", () => {
  const scanned = ["src", "public", "extension", "scripts", "supabase", "drizzle"].flatMap(dir => files(join(root, dir)));
  it("covers executable source and database migrations", () => {
    for (const directory of ["src/routes/", "src/components/", "src/services/", "src/lib/", "supabase/"]) {
      expect(scanned.some(path => relative(root, path).startsWith(directory))).toBe(true);
    }
  });
  for (const name of names) {
    it(`has no executable dependency on ${name}`, () => {
      const violations = scanned.filter(path => readFileSync(path, "utf8").includes(name)).map(path => relative(root, path));
      expect(violations).toEqual([]);
    });
  }
});