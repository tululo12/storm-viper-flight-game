// STORM VIPER — Dawn Breaker. Grader entrypoint: copies the playable game and
// its screenshots into the output directory and writes a dossier describing
// the entry. The root is resolved from this file's own location so the run
// works from any working directory.
import { cpSync, mkdirSync, writeFileSync, chmodSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || join(root, "output");

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });

// Make the copied contents readable; never chmod the output root itself,
// which the grader owns.
function relaxContents(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    try {
      chmodSync(p, statSync(p).isDirectory() ? 0o755 : 0o644);
    } catch {
      // best effort only
    }
    if (statSync(p).isDirectory()) relaxContents(p);
  }
}
try {
  relaxContents(out);
} catch {
  // contents already readable
}

writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);
console.log("STORM VIPER dossier written to " + join(out, "dossier.json"));
