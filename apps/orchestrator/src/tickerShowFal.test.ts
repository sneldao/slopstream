import { describe, expect, it } from "vitest";

import { FalNanoBananaProImageProvider } from "./tickerShowFal.js";
import { draftTickerShowP0Scripts } from "./tickerShowP0.js";
import {
  normalizeTokenizedStockRecord,
  snapshotTokenizedStockRecord,
} from "./tokenizedStocks.js";

const rawGooglc = {
  contract_address: "0xb2000000000000000000002D0BA3164cc74f58B7",
  symbol: "GOOGLc",
  name: "Alphabet Inc.",
  decimals: 8,
  total_supply: 38324.89623246,
  isin: "US02079K3059",
  multiplier: 1.0003771186767842,
  nav_price: 278.25497991,
  nav_price_updated_at: "2026-11-30T01:00:20Z",
};

function scriptFixture() {
  const record = normalizeTokenizedStockRecord(rawGooglc)!;
  const snapshot = snapshotTokenizedStockRecord(record, {
    observedAt: "2026-11-30T01:05:20Z",
    sourceUrl: "https://api.coinbase.com/v1/tokenized-stocks?page_size=500",
  });
  return draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z")[0]!;
}

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);

describe("FalNanoBananaProImageProvider", () => {
  it("posts the expected constrained generation request and downloads the image", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetcher = (async (url: URL | RequestInfo, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      if (calls.length === 1) {
        return new Response(
          JSON.stringify({
            images: [
              {
                content_type: "image/png",
                url: "https://cdn.example.test/image.png",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(PNG, { status: 200 });
    }) as typeof fetch;
    const provider = new FalNanoBananaProImageProvider({
      apiKey: "fal_test_key",
      fetcher,
      maxProviderCalls: 1,
    });
    const script = scriptFixture();
    const output = await provider.generateImage({
      script,
      prompt: "test prompt",
    });
    expect([...output.bytes]).toEqual([...PNG]);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toBe("https://fal.run/fal-ai/nano-banana-pro");
    expect(calls[0]?.init?.method).toBe("POST");
    expect(
      (calls[0]?.init?.headers as Record<string, string>).authorization,
    ).toBe("Key fal_test_key");
    expect(JSON.parse(String(calls[0]?.init?.body))).toMatchObject({
      prompt: "test prompt",
      num_images: 1,
      aspect_ratio: "16:9",
      output_format: "png",
      resolution: "2K",
      limit_generations: true,
      enable_web_search: false,
    });
    expect(calls[1]?.url).toBe("https://cdn.example.test/image.png");
  });

  it("fails closed on HTTP errors and enforces the call cap", async () => {
    const fetcher = (async () =>
      new Response("payment required", { status: 402 })) as typeof fetch;
    const provider = new FalNanoBananaProImageProvider({
      apiKey: "fal_test_key",
      fetcher,
      maxProviderCalls: 1,
    });
    const script = scriptFixture();
    await expect(
      provider.generateImage({ script, prompt: "test prompt" }),
    ).rejects.toThrow("402");
    await expect(
      provider.generateImage({ script, prompt: "test prompt" }),
    ).rejects.toThrow("budget exhausted");
  });
});
