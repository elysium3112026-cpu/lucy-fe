import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // The backend only allows the 5173 origin, so fail instead of moving to another port.
    port: 5173,
    strictPort: true,
    // The auth service; in production Caddy serves it on the same address.
    proxy: { "/auth": { target: "http://127.0.0.1:8001" } },
  },
});
