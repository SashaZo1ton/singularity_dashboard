import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";

const root = import.meta.dirname;

export default defineConfig({
  plugins: [react(), tailwindcss(), vitePluginManusRuntime()],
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
});
