import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 3001,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 3002,
        }
      : undefined,
    watch: {
      // 3. tell vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },

  // Professional Tauri 2.0 + Vite optimizations
  build: {
    target: "esnext",
    minify: "esbuild",
    // Optimized chunking for desktop apps
    rollupOptions: {
      output: {
        // Professional chunking strategy
        manualChunks: {
          // Core React libraries
          'react-core': ['react', 'react-dom'],
          // Routing and utilities
          'app-utils': ['react-router-dom', 'lucide-react'],
          // Heavy 3D libraries - pre-bundled for instant Dither loading
          'three-bundle': ['three', '@react-three/fiber', '@react-three/postprocessing', 'postprocessing'],
          // Tauri-specific
          'tauri': ['@tauri-apps/api'],
        },
        // Optimized file naming for faster resolution
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    // Optimized for desktop performance
    chunkSizeWarningLimit: 1000,
    // Enable source maps for production debugging
    sourcemap: false,
  },

  // Professional dependency optimization
  optimizeDeps: {
    // Pre-bundle core dependencies for faster startup
    include: [
      "react",
      "react-dom", 
      "react-router-dom",
      "lucide-react",
      // Pre-bundle 3D libraries for instant Dither loading
      "three",
      "@react-three/fiber",
      "@react-three/postprocessing",
      "postprocessing"
    ],
    // Exclude Tauri from pre-bundling (handled separately)
    exclude: ["@tauri-apps/api"],
    // Force pre-bundling for consistent performance
    force: true,
    // Optimize for React 19
    esbuildOptions: {
      target: 'esnext',
    },
  },

  // CSS optimization
  css: {
    devSourcemap: false,
  },

  // Performance optimizations
  esbuild: {
    target: 'esnext',
    // Enable tree-shaking for better performance
    treeShaking: true,
  },

  // Define global variables for better compatibility
  define: {
    global: 'globalThis',
  },
});
