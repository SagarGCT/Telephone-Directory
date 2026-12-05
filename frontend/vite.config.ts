import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { kineticPlugin } from "@iitb/kinetic-shell/plugin";

export default defineConfig({
  plugins: [
    react(),
    kineticPlugin({ mfe: "telephone-directory" }),
  ],
  resolve: {
    alias: {
      "react-native-web": new URL("./src/rnw-mock.ts", import.meta.url).pathname,
    },
  },
  server: {
    port: 8530,
    host: "0.0.0.0",
    cors: true,
  },
});
