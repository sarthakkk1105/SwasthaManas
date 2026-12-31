import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@student": path.resolve(__dirname, "src"),
      "@counsellor": path.resolve(__dirname, "counsellorportal"),
      "@shared": path.resolve(__dirname, "shared"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore"],
          charts: ["recharts"],
          tensorflow: ["@tensorflow/tfjs", "@tensorflow-models/toxicity"],
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ["lucide-react"],
  },
});
