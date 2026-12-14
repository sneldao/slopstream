import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  draftTickerShowP0Scripts,
  estimateSpokenSeconds,
} from "./tickerShowP0.js";
import {
  createTickerShowScript,
  TICKER_SHOW_DISCLOSURES,
  tickerShowScriptMatchesSnapshot,
  validateTickerShowScript,
} from "./tickerShow.js";
import {
  loadTickerShowScripts,
  persistTickerShowScript,
} from "./tickerShowStore.js";
import {
  normalizeTokenizedStockRecord,
  snapshotTokenizedStockRecord,
  validateTokenizedStockSnapshot,
} from "./tokenizedStocks.js";
import {
  loadTokenizedStockSnapshots,
  persistTokenizedStockSnapshot,
  tokenizedStockSnapshotPath,
} from "./tokenizedStockStore.js";

const rawGooglc = {
  contract_address: "0xb2000000000000000000002D0BA3164cc74f58B7",
  symbol: "GOOGLc",
  name: "Alphabet Inc.",
  decimals: 8,
  icon_url: "https://metadata.coinbase.com/equity_icons/googlc.png",
  total_supply: 38324.89623246,
  isin: "US02079K3059",
  multiplier: 1.0003771186767842,
  nav_price: 278.25497991,
  nav_price_updated_at: "2026-11-30T01:00:20Z",
  description: "Tokenized stock description",
  first_mint_date: "2026-08-12T12:55:49Z",
  adgm_isin: "AE000A4AV8D4",
};

function repoRootFrom(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error("repo root not found");
    dir = parent;
  }
}

function snapshotFixture() {
  const record = normalizeTokenizedStockRecord(rawGooglc)!;
  return snapshotTokenizedStockRecord(record, {
    observedAt: "2026-11-30T01:05:20Z",
    sourceUrl: "https://api.coinbase.com/v1/tokenized-stocks?page_size=500",
  });
}

describe("tokenized-stock snapshot validation and persistence", () => {
  it("round-trips a valid snapshot and rejects tampering", () => {
    const snapshot = snapshotFixture();
    expect(validateTokenizedStockSnapshot(snapshot)).toEqual(snapshot);
    expect(
      validateTokenizedStockSnapshot({
        ...snapshot,
        record: { ...snapshot.record, navPrice: 1 },
      }),
    ).toBeNull();
    expect(
      validateTokenizedStockSnapshot({
        ...snapshot,
        snapshotHash: "0".repeat(64),
      }),
    ).toBeNull();
  });

  it("persists canonical snapshot JSON idempotently and loads it back", () => {
    const root = mkdtempSync(join(tmpdir(), "ticker-snapshots-"));
    const snapshot = snapshotFixture();
    const first = persistTokenizedStockSnapshot(snapshot, root);
    expect(first.written).toBe(true);
    expect(first.path).toBe(tokenizedStockSnapshotPath(snapshot, root));
    expect(existsSync(first.path)).toBe(true);

    const second = persistTokenizedStockSnapshot(snapshot, root);
    expect(second.written).toBe(false);
    const loaded = loadTokenizedStockSnapshots(root);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.snapshot).toEqual(snapshot);
  });

  it("refuses a conflicting file at the same snapshot path", () => {
    const root = mkdtempSync(join(tmpdir(), "ticker-snapshots-conflict-"));
    const snapshot = snapshotFixture();
    const stored = persistTokenizedStockSnapshot(snapshot, root);
    writeFileSync(stored.path, "{}\n", "utf8");
    expect(() => persistTokenizedStockSnapshot(snapshot, root)).toThrow(
      "conflicting",
    );
  });
});

describe("draftTickerShowP0Scripts", () => {
  it("drafts five provenance-bound formats with disclosures", () => {
    const snapshot = snapshotFixture();
    const scripts = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    expect(scripts).toHaveLength(5);
    expect(new Set(scripts.map((script) => script.format)).size).toBe(5);
    for (const script of scripts) {
      expect(validateTickerShowScript(script)).toEqual(script);
      expect(tickerShowScriptMatchesSnapshot(script, snapshot)).toBe(true);
      expect(script.sourceSnapshotHash).toBe(snapshot.snapshotHash);
      expect(script.disclosures).toEqual([...TICKER_SHOW_DISCLOSURES]);
      expect(script.script.toLowerCase()).toContain("unofficial");
      expect(script.script.toLowerCase()).toContain("not financial advice");
      expect(script.targetDurationSec).toBeGreaterThanOrEqual(15);
      expect(script.targetDurationSec).toBeLessThanOrEqual(35);
    }
    expect(scripts[0]?.script).toContain("$278.25");
    expect(scripts[0]?.script).toContain("01:00:20 UTC");
    expect(scripts[0]?.factsUsed).toEqual([
      "navPrice",
      "navPriceUpdatedAt",
      "totalSupply",
      "multiplier",
    ]);
  });

  it("estimates spoken duration from words", () => {
    expect(estimateSpokenSeconds("one two three four five")).toBe(3);
  });

  it("rejects scripts whose spoken copy lacks required disclosures", () => {
    const snapshot = snapshotFixture();
    expect(() =>
      createTickerShowScript(snapshot, {
        id: "ticker_googlc_bad_disclosure_001",
        format: "morning_market_weather",
        title: "Bad disclosure",
        targetDurationSec: 10,
        script: "A market weather report without the required disclosure.",
        summary: "Missing disclosure",
        factsUsed: [],
        generation: { method: "human_authored_template" },
        createdAt: "2026-11-30T01:06:00Z",
      }),
    ).toThrow("invalid ticker-show script");
  });

  it("rejects hash tampering and snapshot mismatches", () => {
    const snapshot = snapshotFixture();
    const [script] = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    expect(script).toBeDefined();
    expect(
      validateTickerShowScript({
        ...script!,
        script: `${script!.script} Extra line.`,
      }),
    ).toBeNull();
    const otherObserved = snapshotTokenizedStockRecord(snapshot.record, {
      observedAt: "2026-11-30T01:07:20Z",
      sourceUrl: snapshot.sourceUrl,
    });
    expect(tickerShowScriptMatchesSnapshot(script!, otherObserved)).toBe(false);
  });
});

describe("ticker-show script persistence", () => {
  it("persists all P0 scripts idempotently and loads them back", () => {
    const snapshot = snapshotFixture();
    const scripts = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    const root = mkdtempSync(join(tmpdir(), "ticker-scripts-"));
    for (const script of scripts) {
      expect(persistTickerShowScript(script, root).written).toBe(true);
      expect(persistTickerShowScript(script, root).written).toBe(false);
    }
    const loaded = loadTickerShowScripts(root);
    expect(loaded).toHaveLength(5);
    expect(loaded.map((item) => item.script.id).sort()).toEqual(
      scripts.map((script) => script.id).sort(),
    );
    for (const item of loaded) {
      expect(tickerShowScriptMatchesSnapshot(item.script, snapshot)).toBe(true);
    }
  });
});

describe("checked-in ticker-show P0 artifacts", () => {
  it("loads artifact files and verifies every script against its persisted snapshot", () => {
    const root = repoRootFrom(process.cwd());
    const snapshots = loadTokenizedStockSnapshots(
      join(root, "ticker-show", "snapshots"),
    );
    const scripts = loadTickerShowScripts(join(root, "ticker-show", "scripts"));
    expect(snapshots.length).toBeGreaterThan(0);
    expect(scripts.length).toBeGreaterThanOrEqual(5);

    const byHash = new Map(
      snapshots.map((item) => [item.snapshot.snapshotHash, item.snapshot]),
    );
    const episodes = new Map<string, Set<string>>();
    for (const item of scripts) {
      const snapshot = byHash.get(item.script.sourceSnapshotHash);
      expect(snapshot, item.script.id).toBeDefined();
      expect(tickerShowScriptMatchesSnapshot(item.script, snapshot!)).toBe(
        true,
      );
      const formats = episodes.get(item.script.sourceSnapshotHash) ?? new Set();
      formats.add(item.script.format);
      episodes.set(item.script.sourceSnapshotHash, formats);
    }
    expect(
      [...episodes.values()].some(
        (formats) =>
          formats.has("morning_market_weather") &&
          formats.has("certificate_inner_monologue") &&
          formats.has("neighborhood_tickers") &&
          formats.has("product_placement_break") &&
          formats.has("exit_through_the_market"),
      ),
    ).toBe(true);
  });
});
