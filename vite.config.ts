// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";
import { loadEnv } from "vite";
import { missingBackendDefines } from "./src/config/public-backend";

// The published build has no .env (it is git-ignored here); without this the browser
// talked to an old empty backend. Only fills values the build environment lacks.
const backendDefines = missingBackendDefines(
  loadEnv(process.env.NODE_ENV === "development" ? "development" : "production", process.cwd(), "VITE_"),
  process.env,
);

const isVercel = Boolean(process.env.VERCEL && process.env.VERCEL !== "0");
const isRailway = Boolean(process.env.RAILWAY_ENVIRONMENT);

export default defineConfig({
  // Lovable's wrapper defaults to Cloudflare in its sandbox. Pin Nitro to
  // Vercel only for Vercel builds so the same repository remains compatible
  // with both environments.
  nitro: isVercel ? { preset: "vercel" } : isRailway ? { preset: "node_server" } : true,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
  vite: { define: backendDefines, plugins: [mcpPlugin()], build: { rollupOptions: { output: { manualChunks(id) {
    if (!id.includes("node_modules")) return;
    if (id.includes("/recharts/") || id.includes("/embla-carousel-react/")) return "editor-vendor";
    if (id.includes("/cmdk/")) return "command-vendor";
    return null;
  } } } } },
});
