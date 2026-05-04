/**
 * Assembles a self-contained folder for team sharing: Next.js `output: "standalone"`
 * plus static assets, `data/`, and launch instructions. Run after `next build`.
 *
 * Usage: node scripts/package-standalone.mjs
 * Or:    npm run build:team
 */

import fs from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const STANDALONE = path.join(ROOT, ".next", "standalone");
const OUT = path.join(ROOT, "release", "prompt-coach-standalone");
const TEAM_DIR = path.join(ROOT, "scripts", "team-distribution");

async function copyIfExists(src, dest) {
  if (!existsSync(src)) return false;
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.cp(src, dest, { recursive: true });
  return true;
}

async function main() {
  if (!existsSync(STANDALONE)) {
    console.error(
      "Missing .next/standalone. Run `npm run build` (or `npm run build:team`) from the project root first."
    );
    process.exit(1);
  }

  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(path.join(ROOT, "release"), { recursive: true });
  await fs.cp(STANDALONE, OUT, { recursive: true });

  const staticSrc = path.join(ROOT, ".next", "static");
  const staticDest = path.join(OUT, ".next", "static");
  if (existsSync(staticSrc)) {
    await fs.cp(staticSrc, staticDest, { recursive: true });
  } else {
    console.warn("Warning: .next/static not found; client assets may be missing.");
  }

  const dataSrc = path.join(ROOT, "data");
  if (existsSync(dataSrc)) {
    await fs.cp(dataSrc, path.join(OUT, "data"), { recursive: true });
  } else {
    console.warn("Warning: data/ not found; pricing snapshot may be missing.");
  }

  const publicSrc = path.join(ROOT, "public");
  if (existsSync(publicSrc)) {
    await fs.cp(publicSrc, path.join(OUT, "public"), { recursive: true });
  }

  // `run.cjs` loads dotenv; Next standalone trace does not pull it in — ship it beside the server.
  const dotenvSrc = path.join(ROOT, "node_modules", "dotenv");
  const dotenvDest = path.join(OUT, "node_modules", "dotenv");
  if (existsSync(dotenvSrc)) {
    await fs.mkdir(path.dirname(dotenvDest), { recursive: true });
    await fs.cp(dotenvSrc, dotenvDest, { recursive: true });
  } else {
    console.warn("Warning: node_modules/dotenv missing; run.cjs will fail. Run npm install at project root.");
  }

  const envExample = path.join(ROOT, ".env.example");
  if (existsSync(envExample)) {
    await fs.copyFile(envExample, path.join(OUT, "env.example"));
  }

  const readme = path.join(TEAM_DIR, "README-TEAM.md");
  if (existsSync(readme)) {
    await fs.copyFile(readme, path.join(OUT, "README-TEAM.md"));
  }

  for (const f of [
    "Start-PromptCoach.cmd",
    "Start-PromptCoach.ps1",
    "start-prompt-coach.sh",
    "run.cjs",
  ]) {
    const p = path.join(TEAM_DIR, f);
    if (existsSync(p)) {
      await fs.copyFile(p, path.join(OUT, f));
    }
  }

  const abs = path.resolve(OUT);
  console.log("\nTeam package ready:\n  " + abs);
  console.log(
    "\nZip the folder `release/prompt-coach-standalone` and share. Do not commit `release/`."
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
