import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import {
  canonicalJson,
  validateTokenizedStockSnapshot,
  type TokenizedStockSnapshot,
} from "./tokenizedStocks.js";

export interface StoredTokenizedStockSnapshot {
  path: string;
  snapshot: TokenizedStockSnapshot;
  written: boolean;
}

function timestampForFilename(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new Error("snapshot observedAt must be ISO");
  const d = new Date(ms);
  const pad = (n: number, width = 2) => String(n).padStart(width, "0");
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}` +
    `${pad(d.getUTCMilliseconds(), 3)}Z`
  );
}

function symbolDirectoryName(symbol: string): string {
  return symbol.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function tokenizedStockSnapshotPath(
  snapshot: TokenizedStockSnapshot,
  rootDir: string,
): string {
  return join(
    rootDir,
    symbolDirectoryName(snapshot.symbol),
    `${timestampForFilename(snapshot.observedAt)}_${snapshot.snapshotHash.slice(0, 12)}.json`,
  );
}

export function persistTokenizedStockSnapshot(
  value: unknown,
  rootDir: string,
): StoredTokenizedStockSnapshot {
  const snapshot = validateTokenizedStockSnapshot(value);
  if (!snapshot) throw new Error("invalid tokenized-stock snapshot");
  const path = tokenizedStockSnapshotPath(snapshot, rootDir);
  mkdirSync(join(rootDir, symbolDirectoryName(snapshot.symbol)), {
    recursive: true,
  });
  const body = `${canonicalJson(snapshot, 2)}\n`;
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") === body) {
      return { path, snapshot, written: false };
    }
    throw new Error(`conflicting tokenized-stock snapshot file: ${path}`);
  }
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, body, "utf8");
  renameSync(tmp, path);
  return { path, snapshot, written: true };
}

function collectJsonFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectJsonFiles(path));
    if (entry.isFile() && entry.name.endsWith(".json")) out.push(path);
  }
  return out;
}

export function loadTokenizedStockSnapshots(rootDir: string): Array<{
  path: string;
  snapshot: TokenizedStockSnapshot;
}> {
  if (!existsSync(rootDir)) return [];
  const loaded: Array<{ path: string; snapshot: TokenizedStockSnapshot }> = [];
  for (const path of collectJsonFiles(rootDir)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      throw new Error(`invalid JSON in tokenized-stock snapshot: ${path}`);
    }
    const snapshot = validateTokenizedStockSnapshot(parsed);
    if (!snapshot) {
      throw new Error(`invalid tokenized-stock snapshot: ${path}`);
    }
    loaded.push({ path, snapshot });
  }
  loaded.sort(
    (a, b) =>
      a.snapshot.observedAt.localeCompare(b.snapshot.observedAt) ||
      a.path.localeCompare(b.path),
  );
  return loaded;
}
