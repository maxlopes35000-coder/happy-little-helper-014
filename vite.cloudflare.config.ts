import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { missingBackendDefines } from "./src/config/public-backend";

// Cloudflare gets its own Vite pipeline. The default vite.config.ts remains
// untouched for Lovable, Vercel and Railway, where the existing Nitro wrapper
// is still responsible for their respective deployment targets.
export default defineConfig(({ mode }) => {
  const backendDefines = missingBackendDefines(
    loadEnv(mode, process.cwd(), "VITE_"),
  );

  return {
    plugins: [
      cloudflare({ viteEnvironment: { name: "ssr" } }),
      tanstackStart({
        server: {
          entry: "server",
        },
      }),
      react(),
      tailwindcss(),
      tsconfigPaths(),
    ],
    define: backendDefines,
    resolve: {
      dedupe: ["react", "react-dom", "@tanstack/react-router"],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (
              id.includes("/recharts/") ||
              id.includes("/embla-carousel-react/")
            ) {
              return "editor-vendor";
            }
            if (id.includes("/cmdk/")) return "command-vendor";
            return null;
          },
        },
      },
    },
  };
});
