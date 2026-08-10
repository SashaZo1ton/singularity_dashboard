import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";

const root = import.meta.dirname;

export default defineConfig(({ command }) => ({
  /**
   * `vitePluginManusRuntime` powers the Manus in-editor preview. It injects a
   * ~367 kB script *inline* into index.html, which made the production HTML
   * document 380 kB — render-blocking, uncacheable (inline code cannot be
   * cached separately from the document) and re-downloaded on every navigation.
   * It is a development affordance, so it is only applied when serving.
   *
   * If the deployment target ever needs the runtime in built output, add it
   * back unconditionally — but expect the 367 kB back on the critical path.
   */
  plugins: [
    react(),
    tailwindcss(),
    ...(command === "serve" ? [vitePluginManusRuntime()] : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(root, "client", "src"),
      "@shared": path.resolve(root, "shared"),
    },
  },
  envDir: root,
  root: path.resolve(root, "client"),
  publicDir: path.resolve(root, "client", "public"),
  build: {
    outDir: path.resolve(root, "dist/public"),
    emptyOutDir: true,
    // Warn early if a chunk creeps back over budget.
    chunkSizeWarningLimit: 300,
    rollupOptions: {
      output: {
        /**
         * Chunking strategy.
         *
         * `charts` (chart.js) is only pulled in by the lazily-loaded
         * DetailModal, and `motion` only by its transitions — keeping them out
         * of `vendor` means the initial HUD paint never downloads them.
         *
         * Everything else from node_modules stays in a single `vendor` chunk
         * on purpose: splitting React away from its consumers previously
         * produced a circular ESM init order and crashed production with
         * "Cannot read properties of undefined (reading 'createContext')".
         */
        manualChunks: id => {
          if (!id.includes("node_modules")) return;
          if (id.includes("chart.js") || id.includes("react-chartjs-2"))
            return "charts";
          if (id.includes("framer-motion")) return "motion";
          return "vendor";
        },
      },
    },
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1",
    ],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
}));
