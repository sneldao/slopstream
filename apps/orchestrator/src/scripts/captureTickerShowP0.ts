import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { draftTickerShowP0Scripts } from "../tickerShowP0.js";
import { persistTickerShowScript } from "../tickerShowStore.js";
import {
  fetchTokenizedStockSnapshot,
  validateTokenizedStockSnapshot,
} from "../tokenizedStocks.js";
import { persistTokenizedStockSnapshot } from "../tokenizedStockStore.js";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function findRepoRoot(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error(`could not find repo root from ${start}`);
    }
    dir = parent;
  }
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot(process.cwd());
  const symbol = argValue("--symbol") ?? "GOOGLc";
  const createdAt = argValue("--created-at");
  const snapshotFile = argValue("--snapshot-file");
  const snapshot = snapshotFile
    ? validateTokenizedStockSnapshot(
        JSON.parse(readFileSync(resolve(snapshotFile), "utf8")),
      )
    : await fetchTokenizedStockSnapshot({ symbol });
  if (!snapshot) throw new Error(`invalid snapshot file: ${snapshotFile}`);
  const storedSnapshot = persistTokenizedStockSnapshot(
    snapshot,
    join(repoRoot, "ticker-show", "snapshots"),
  );
  const scripts = draftTickerShowP0Scripts(snapshot, createdAt);
  const storedScripts = scripts.map((script) =>
    persistTickerShowScript(script, join(repoRoot, "ticker-show", "scripts")),
  );
  console.log(
    JSON.stringify(
      {
        snapshot: {
          path: storedSnapshot.path,
          written: storedSnapshot.written,
          snapshotHash: storedSnapshot.snapshot.snapshotHash,
          observedAt: storedSnapshot.snapshot.observedAt,
          navPrice: storedSnapshot.snapshot.record.navPrice,
          navPriceUpdatedAt: storedSnapshot.snapshot.record.navPriceUpdatedAt,
        },
        scripts: storedScripts.map((item) => ({
          id: item.script.id,
          path: item.path,
          written: item.written,
          scriptHash: item.script.scriptHash,
          targetDurationSec: item.script.targetDurationSec,
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
