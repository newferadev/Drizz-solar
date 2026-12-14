import { defineConfig } from "tsup";

export default defineConfig({
  entry: { server: "src/server.ts", app: "src/app.ts", seed: "prisma/seed.ts" },
  format: ["esm"],
  target: "node20",
  platform: "node",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  splitting: false,
  // The workspace packages ship TypeScript source, so bundle them into the output.
  noExternal: ["@solar/shared", "@solar/validation"],
});
