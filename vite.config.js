import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            name: "phaser",
            test: /node_modules[\\/]phaser[\\/]/,
            priority: 20,
          }],
        },
      },
    },
  },
});
