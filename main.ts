// VOIDHARVEST — main.ts (entrypoint)
// Hands the game in: copies game/ and screenshots/ from this repository to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22.18+; no dependencies beyond the kit vendor file.

import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps the competition sets for this entry.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function main(): void {
  // Start from a clean output directory. /output is a mount point in the
  // grader, so it must never be removed itself: rmSync on a mount point
  // throws EBUSY ("Device or resource busy") even with force:true.
  // Clear only its contents instead.
  mkdirSync(outDir, { recursive: true });
  for (const child of readdirSync(outDir)) {
    rmSync(join(outDir, child), { recursive: true, force: true });
  }

  // The playable game and its screenshots, copied whole.
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  // The dossier, byte for byte what buildDossier writes from those files.
  const dossier = buildDossier(repoRoot, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  // The grader reads /output as a different user: force every directory to
  // 0755 and every file to 0644 regardless of umask.
  // NOTE: /output is a mount point owned by root in the grader, and this
  // program runs as a non-root user, so chmodSync on the mount point itself
  // throws EPERM ("operation not permitted"). fixModes is therefore applied
  // to the CHILDREN of outDir only — the root outDir is never chmodded.
  const fixModes = (dir: string): void => {
    chmodSync(dir, 0o755);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) fixModes(p);
      else if (!entry.isSymbolicLink()) chmodSync(p, 0o644);
    }
  };
  for (const entry of readdirSync(outDir, { withFileTypes: true })) {
    const p = join(outDir, entry.name);
    if (entry.isDirectory()) fixModes(p);
    else if (!entry.isSymbolicLink()) chmodSync(p, 0o644);
  }

  console.log(`VOIDHARVEST handed in: ${outDir}`);
  console.log(`dossier.json: ${dossier.length} bytes`);
}

main();
