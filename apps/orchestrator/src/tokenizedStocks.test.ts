import { describe, expect, it } from "vitest";

import {
  canonicalJson,
  fetchTokenizedStockSnapshot,
  hasFreshNavReference,
  normalizeTokenizedStockRecord,
  sha256Canonical,
  snapshotTokenizedStockRecord,
} from "./tokenizedStocks.js";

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

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("normalizeTokenizedStockRecord", () => {
  it("normalizes the public snake_case record", () => {
    expect(normalizeTokenizedStockRecord(rawGooglc)).toEqual({
      contractAddress: rawGooglc.contract_address,
      symbol: "GOOGLc",
      name: "Alphabet Inc.",
      decimals: 8,
      iconUrl: rawGooglc.icon_url,
      totalSupply: rawGooglc.total_supply,
      isin: rawGooglc.isin,
      multiplier: rawGooglc.multiplier,
      navPrice: rawGooglc.nav_price,
      navPriceUpdatedAt: rawGooglc.nav_price_updated_at,
      description: rawGooglc.description,
      firstMintDate: rawGooglc.first_mint_date,
      adgmIsin: rawGooglc.adgm_isin,
    });
  });

  it("rejects malformed records", () => {
    expect(normalizeTokenizedStockRecord(null)).toBeNull();
    expect(normalizeTokenizedStockRecord({ symbol: "GOOGLc" })).toBeNull();
  });
});

describe("canonicalJson", () => {
  it("is stable across object key order", () => {
    expect(canonicalJson({ b: 2, a: { d: 4, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 4 }, b: 2 }),
    );
    expect(sha256Canonical({ b: 2, a: 1 })).toBe(
      sha256Canonical({ a: 1, b: 2 }),
    );
  });
});

describe("snapshotTokenizedStockRecord", () => {
  it("binds record, source, observation time, and NAV age", () => {
    const record = normalizeTokenizedStockRecord(rawGooglc)!;
    const snapshot = snapshotTokenizedStockRecord(record, {
      observedAt: "2026-11-30T01:05:20Z",
      sourceUrl: "https://api.coinbase.com/v1/tokenized-stocks?page_size=500",
    });
    expect(snapshot.version).toBe("slopstream.tokenized-stock-snapshot.v1");
    expect(snapshot.recordHash).toMatch(/^[a-f0-9]{64}$/);
    expect(snapshot.snapshotHash).toMatch(/^[a-f0-9]{64}$/);
    expect(snapshot.recordHash).not.toBe(snapshot.snapshotHash);
    expect(snapshot.navAgeSeconds).toBe(300);
    expect(hasFreshNavReference(snapshot, 600)).toBe(true);
    expect(hasFreshNavReference(snapshot, 60)).toBe(false);
  });

  it("rejects a non-ISO observation time", () => {
    const record = normalizeTokenizedStockRecord(rawGooglc)!;
    expect(() =>
      snapshotTokenizedStockRecord(record, { observedAt: "not a date" }),
    ).toThrow("observedAt");
  });
});

describe("fetchTokenizedStockSnapshot", () => {
  it("paginates until the requested symbol is found", async () => {
    const urls: string[] = [];
    const fetcher = (async (input: URL | RequestInfo) => {
      urls.push(String(input));
      if (urls.length === 1) {
        return jsonResponse({
          tokens: [
            {
              contract_address: "0xabc",
              symbol: "TSLAc",
              name: "Tesla",
              decimals: 8,
            },
          ],
          next_page_token: "page-2",
        });
      }
      return jsonResponse({ tokens: [rawGooglc] });
    }) as typeof fetch;

    const snapshot = await fetchTokenizedStockSnapshot({
      symbol: "googlc",
      fetcher,
      now: () => new Date("2026-11-30T01:05:20Z"),
      baseUrl: "https://api.coinbase.com/v1/tokenized-stocks",
    });

    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("page_size=500");
    expect(urls[1]).toContain("page_token=page-2");
    expect(snapshot.symbol).toBe("GOOGLc");
    expect(snapshot.observedAt).toBe("2026-11-30T01:05:20.000Z");
    expect(snapshot.record.navPrice).toBe(rawGooglc.nav_price);
  });

  it("throws when the symbol is absent", async () => {
    const fetcher = (async () =>
      jsonResponse({ tokens: [] })) as unknown as typeof fetch;
    await expect(
      fetchTokenizedStockSnapshot({ symbol: "GOOGLc", fetcher }),
    ).rejects.toThrow("not found");
  });

  it("throws on HTTP errors and invalid symbols", async () => {
    const fetcher = (async () =>
      jsonResponse({}, 503)) as unknown as typeof fetch;
    await expect(
      fetchTokenizedStockSnapshot({ symbol: "GOOGLc", fetcher }),
    ).rejects.toThrow("503");
    await expect(
      fetchTokenizedStockSnapshot({ symbol: "not valid!", fetcher }),
    ).rejects.toThrow("invalid tokenized-stock symbol");
  });
});
