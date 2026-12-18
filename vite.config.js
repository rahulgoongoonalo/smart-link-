import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Two pages: the builder (/create) and the public smart link (/<slug>). The Express server serves both.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: false,
  build: {
    rollupOptions: {
      input: { create: "create.html", smartlink: "smartlink.html" }
    }
  }
});
