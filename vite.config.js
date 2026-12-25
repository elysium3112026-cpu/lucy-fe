import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The backend only allows the 5173 origin, so fail instead of moving to another port.
  server: { port: 5173, strictPort: true },
});
