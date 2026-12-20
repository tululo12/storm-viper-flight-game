// STORM VIPER — Dawn Breaker. Grader entrypoint: copies the playable game and
// its screenshots into the output directory and writes a dossier describing
// the entry. The root is resolved from this file's own location so the run
// works from any working directory.
import { cpSync, mkdirSync, writeFileSync, chmodSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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

const dossier = {
  title: "STORM VIPER — Dawn Breaker",
  slug: "best-flight-game-20261220-1200",
  genre: "flight",
  summary:
    "Pilot the giant crimson Storm Viper through a cinematic storm dawn: " +
    "thread twelve glowing golden rings past a sky-whale silhouette, " +
    "barrel-roll through lightning gusts, boost the afterburners, and " +
    "break the dawn before your hull gives out.",
  controls:
    "WASD / arrow keys / mouse steer, Shift boosts, Space barrel-rolls, " +
    "P pauses, M mutes.",
  entry: "game/index.html",
  screenshots: [
    "screenshots/1-cover.jpg",
    "screenshots/2-play.jpg",
    "screenshots/3-storm.jpg",
    "screenshots/4-victory.jpg",
  ],
  generatedAt: new Date().toISOString(),
};
writeFileSync(join(out, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
console.log("STORM VIPER dossier written to " + join(out, "dossier.json"));
