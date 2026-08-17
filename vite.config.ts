/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      host: "0.0.0.0",
    },
    build: {
      rollupOptions: {
        output: {
          // La vue 3D etant chargee en `lazy`, Three.js sort deja du bundle
          // initial ; ce groupe le maintient dans un chunk stable et cachable
          // plutot que disperse au gre des imports.
          manualChunks: {
            react: ["react", "react-dom"],
            three: ["three"],
          },
        },
      },
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      css: true,
    },
  };
});
