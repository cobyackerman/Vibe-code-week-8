import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";

await build({
  configFile: resolve("vite.config.js"),
  build: {
    rollupOptions: {
      input: resolve("index.vite.html"),
    },
  },
});

const htmlOut = resolve("dist/index.vite.html");
if (existsSync(htmlOut)) {
  copyFileSync(htmlOut, resolve("dist/index.html"));
}
