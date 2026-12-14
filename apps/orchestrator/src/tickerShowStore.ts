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
  validateTickerShowScript,
  type TickerShowScript,
} from "./tickerShow.js";
import { canonicalJson } from "./tokenizedStocks.js";

export interface StoredTickerShowScript {
  path: string;
  script: TickerShowScript;
  written: boolean;
}

export function tickerShowScriptPath(
  script: TickerShowScript,
  rootDir: string,
): string {
  return join(rootDir, `${script.id}.json`);
}

export function persistTickerShowScript(
  value: unknown,
  rootDir: string,
): StoredTickerShowScript {
  const script = validateTickerShowScript(value);
  if (!script) throw new Error("invalid ticker-show script");
  mkdirSync(rootDir, { recursive: true });
  const path = tickerShowScriptPath(script, rootDir);
  const body = `${canonicalJson(script, 2)}\n`;
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") === body) {
      return { path, script, written: false };
    }
    throw new Error(`conflicting ticker-show script file: ${path}`);
  }
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, body, "utf8");
  renameSync(tmp, path);
  return { path, script, written: true };
}

export function loadTickerShowScripts(rootDir: string): Array<{
  path: string;
  script: TickerShowScript;
}> {
  if (!existsSync(rootDir)) return [];
  const loaded: Array<{ path: string; script: TickerShowScript }> = [];
  for (const name of readdirSync(rootDir).sort()) {
    if (!name.endsWith(".json")) continue;
    const path = join(rootDir, name);
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      throw new Error(`invalid JSON in ticker-show script: ${path}`);
    }
    const script = validateTickerShowScript(parsed);
    if (!script) throw new Error(`invalid ticker-show script: ${path}`);
    loaded.push({ path, script });
  }
  return loaded;
}
