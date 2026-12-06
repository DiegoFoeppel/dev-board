import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@shared": path.resolve(import.meta.dirname, "../shared"), "@": path.resolve(import.meta.dirname, "./src") } },
  server: { port: 5173, proxy: { "/api": "http://localhost:3001" } },
  build: { outDir: "../dist/client", emptyOutDir: true },
});
