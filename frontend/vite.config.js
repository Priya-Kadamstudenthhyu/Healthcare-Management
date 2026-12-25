import { defineConfig, loadEnv, transformWithEsbuild } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "REACT_APP_");
  return {
    plugins: [
      {
        name: "source-jsx",
        enforce: "pre",
        async transform(code, id) {
          if (/\/src\/.*\.js$/.test(id)) {
            return transformWithEsbuild(code, id, { loader: "jsx", jsx: "automatic" });
          }
        }
      },
      react()
    ],
    optimizeDeps: { esbuildOptions: { loader: { ".js": "jsx" } } },
    define: {
      "process.env.REACT_APP_API_URL": JSON.stringify(process.env.REACT_APP_API_URL || env.REACT_APP_API_URL || ""),
      "process.env.NODE_ENV": JSON.stringify(mode === "production" ? "production" : "development")
    }
  };
});
