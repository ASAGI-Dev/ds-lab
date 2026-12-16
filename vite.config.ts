import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Race Mode lazy-loads tree-shaken ECharts in its own isolated vendor chunk
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-motion",
              test: /[\\/]node_modules[\\/](motion|framer-motion|motion-dom)/,
              priority: 20,
            },
            {
              name: "vendor-echarts",
              test: /[\\/]node_modules[\\/](echarts|zrender)/,
              priority: 20,
            },
            {
              name: "vendor-react",
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});
