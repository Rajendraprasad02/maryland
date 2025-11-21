import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    proxy: {
      "/api": {
        target: "http://40.90.201.0:4000",
        changeOrigin: true,
        secure: false,
      },
    },
    host: "::",
    port: 8083,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

   define: {
    global: "window", // Fix for 'global is not defined' from draft-js / fbjs
  },
}));
