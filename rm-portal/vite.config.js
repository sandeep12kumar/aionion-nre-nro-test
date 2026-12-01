import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// @demo -> server/demo: the fixed sample application (demoApplication.json)
// and its sample images, shared with the client portal and the test Lambda.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@demo": fileURLToPath(new URL("../server/demo", import.meta.url)) } },
  server: { port: 5173, strictPort: true, fs: { allow: [".."] } },
});
