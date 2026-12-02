// Self-host detect-gpu's benchmark data so tier detection never calls a third-party CDN.
import { cpSync, existsSync } from "node:fs";
const src = "node_modules/detect-gpu/dist/benchmarks";
if (existsSync(src)) cpSync(src, "public/gpu-benchmarks", { recursive: true });
