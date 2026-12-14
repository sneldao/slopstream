import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  buildTickerShowEvergreenEntry,
  createTickerShowMediaArtifact,
  detectGeneratedMediaType,
  generateTickerShowMediaArtifacts,
  TICKER_SHOW_BRAND_ID,
  TICKER_SHOW_IMAGE_MODEL,
  tickerShowCatalogEntryId,
  tickerShowImagePrompt,
  validateTickerShowMediaArtifact,
  verifyTickerShowMediaArtifactBytes,
  type TickerShowMediaProvider,
} from "./tickerShowMedia.js";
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

function snapshotFixture() {
  const record = normalizeTokenizedStockRecord(rawGooglc)!;
  return snapshotTokenizedStockRecord(record, {
    observedAt: "2026-11-30T01:05:20Z",
    sourceUrl: "https://api.coinbase.com/v1/tokenized-stocks?page_size=500",
  });
}

function bytesFor(prefix: number[], text: string): Uint8Array {
  const digest = createHash("sha256").update(text).digest();
  return new Uint8Array([...prefix, ...digest]);
}

class FakeProvider implements TickerShowMediaProvider {
  speechTexts: string[] = [];
  imagePrompts: string[] = [];

  async synthesizeSpeech(input: {
    script: { script: string };
  }): Promise<Uint8Array> {
    this.speechTexts.push(input.script.script);
    return bytesFor([0x49, 0x44, 0x33, 4, 0], input.script.script);
  }

  async generateImage(input: {
    prompt: string;
  }): Promise<{ bytes: Uint8Array; generationId: string }> {
    this.imagePrompts.push(input.prompt);
    return {
      bytes: bytesFor(
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
        input.prompt,
      ),
      generationId: "img_test",
    };
  }
}

function dirs() {
  const root = mkdtempSync(join(tmpdir(), "ticker-media-"));
  return {
    catalogDir: join(root, "catalog"),
    mediaDir: join(root, "media"),
    provenanceDir: join(root, "provenance"),
  };
}

describe("ticker-show media artifact generation", () => {
  it("detects MP3 and PNG signatures and rejects unrelated bytes", () => {
    expect(
      detectGeneratedMediaType(bytesFor([0x49, 0x44, 0x33], "audio"), "audio"),
    ).toBe("audio/mpeg");
    expect(
      detectGeneratedMediaType(
        bytesFor([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "image"),
        "image",
      ),
    ).toBe("image/png");
    expect(() =>
      detectGeneratedMediaType(new Uint8Array([1, 2, 3]), "image"),
    ).toThrow("PNG");
  });

  it("builds a catalog-valid shaped evergreen entry bound to the fixed script", () => {
    const snapshot = snapshotFixture();
    const [script] = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    expect(script).toBeDefined();
    const audio = {
      key: `audio/${"a".repeat(64)}.mp3`,
      contentType: "audio/mpeg" as const,
      sha256: "a".repeat(64),
      byteLength: 10,
    };
    const visual = {
      key: `image/${"b".repeat(64)}.png`,
      contentType: "image/png" as const,
      sha256: "b".repeat(64),
      byteLength: 10,
    };
    const entry = buildTickerShowEvergreenEntry(script!, audio, visual);
    expect(entry.id).toBe(tickerShowCatalogEntryId(script!));
    expect(entry.brandId).toBe(TICKER_SHOW_BRAND_ID);
    expect(entry.tier).toBe("audio_image");
    expect(entry.transcript).toBe(script!.script);
    expect(entry.brief).toContain("Not financial advice");
    expect(entry.media.visual?.kind).toBe("image");
    expect(entry.style).toBe("synthetic-weather");
  });

  it("creates deterministic prompts without asking for real logos or financial claims", () => {
    const snapshot = snapshotFixture();
    const scripts = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    for (const script of scripts) {
      const prompt = tickerShowImagePrompt(script);
      expect(prompt).toContain(script.title);
      expect(prompt).toContain("Do not use real company logos");
      expect(prompt).toContain("No charts presented as financial advice");
      expect(prompt).not.toContain(String(script.factualInputs.navPrice));
      if (script.format === "product_placement_break") {
        expect(prompt).toContain("Certificate Crunch");
      } else {
        expect(prompt).toContain("No legible words");
      }
    }
    expect(new Set(scripts.map(tickerShowImagePrompt)).size).toBe(5);
  });

  it("generates provenance artifacts and evergreen entries with fake media bytes", async () => {
    const snapshot = snapshotFixture();
    const scripts = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    const provider = new FakeProvider();
    const output = dirs();
    const results = await generateTickerShowMediaArtifacts({
      scripts,
      snapshot,
      provider,
      ...output,
      voiceId: "voice_test",
      ttsModelId: "eleven_flash_v2_5",
      imageProvider: "elevenlabs",
      imageModelId: TICKER_SHOW_IMAGE_MODEL,
      generatedAt: "2026-11-30T02:00:00Z",
    });
    expect(results).toHaveLength(5);
    expect(provider.speechTexts).toEqual(
      scripts.map((script) => script.script),
    );
    expect(provider.imagePrompts).toHaveLength(5);
    for (const result of results) {
      expect(result.skipped).toBe(false);
      expect(existsSync(result.artifactPath)).toBe(true);
      expect(existsSync(result.catalogEntryPath)).toBe(true);
      expect(existsSync(result.audioPath)).toBe(true);
      expect(existsSync(result.visualPath)).toBe(true);
      expect(result.artifact.scriptHash).toBe(result.script.scriptHash);
      expect(result.artifact.sourceSnapshotHash).toBe(snapshot.snapshotHash);
      expect(result.artifact.audio.modelId).toBe("eleven_flash_v2_5");
      expect(result.artifact.visual.modelId).toBe(TICKER_SHOW_IMAGE_MODEL);
      expect(result.artifact.visual.prompt).toBe(
        tickerShowImagePrompt(result.script),
      );
      expect(validateTickerShowMediaArtifact(result.artifact)).toEqual(
        result.artifact,
      );
      expect(
        verifyTickerShowMediaArtifactBytes(result.artifact, output.mediaDir),
      ).toBe(true);
      const persisted = JSON.parse(readFileSync(result.artifactPath, "utf8"));
      expect(validateTickerShowMediaArtifact(persisted)).toEqual(
        result.artifact,
      );
    }
  });

  it("skips existing verified artifacts on rerun without provider calls", async () => {
    const snapshot = snapshotFixture();
    const scripts = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    const output = dirs();
    const firstProvider = new FakeProvider();
    await generateTickerShowMediaArtifacts({
      scripts,
      snapshot,
      provider: firstProvider,
      ...output,
      voiceId: "voice_test",
      ttsModelId: "eleven_flash_v2_5",
      imageProvider: "elevenlabs",
      imageModelId: TICKER_SHOW_IMAGE_MODEL,
      generatedAt: "2026-11-30T02:00:00Z",
    });
    const secondProvider = new FakeProvider();
    const rerun = await generateTickerShowMediaArtifacts({
      scripts,
      snapshot,
      provider: secondProvider,
      ...output,
      voiceId: "voice_test",
      ttsModelId: "eleven_flash_v2_5",
      imageProvider: "elevenlabs",
      imageModelId: TICKER_SHOW_IMAGE_MODEL,
      generatedAt: "2026-11-30T03:00:00Z",
    });
    expect(rerun.every((result) => result.skipped)).toBe(true);
    expect(secondProvider.speechTexts).toHaveLength(0);
    expect(secondProvider.imagePrompts).toHaveLength(0);
  });

  it("reuses verified cached audio after an image-generation failure", async () => {
    const snapshot = snapshotFixture();
    const [script] = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    const output = dirs();
    const audioCacheDir = join(output.provenanceDir, "cache");
    class ImageFailProvider extends FakeProvider {
      override async generateImage(): Promise<{
        bytes: Uint8Array;
        generationId: string;
      }> {
        throw new Error("image provider unavailable");
      }
    }
    const firstProvider = new ImageFailProvider();
    await expect(
      generateTickerShowMediaArtifacts({
        scripts: [script!],
        snapshot,
        provider: firstProvider,
        ...output,
        voiceId: "voice_test",
        ttsModelId: "eleven_flash_v2_5",
        imageProvider: "fal",
        imageModelId: "fal-ai/nano-banana-pro",
        audioCacheDir,
      }),
    ).rejects.toThrow("image provider unavailable");
    expect(firstProvider.speechTexts).toEqual([script!.script]);

    const secondProvider = new FakeProvider();
    const results = await generateTickerShowMediaArtifacts({
      scripts: [script!],
      snapshot,
      provider: secondProvider,
      ...output,
      voiceId: "voice_test",
      ttsModelId: "eleven_flash_v2_5",
      imageProvider: "fal",
      imageModelId: "fal-ai/nano-banana-pro",
      audioCacheDir,
      measureAudioDurationSec: async () => 29.2,
    });
    expect(secondProvider.speechTexts).toHaveLength(0);
    expect(secondProvider.imagePrompts).toHaveLength(1);
    expect(results[0]?.artifact.audio.provider).toBe("elevenlabs");
    expect(results[0]?.artifact.visual.provider).toBe("fal");
    expect(results[0]?.artifact.visual.modelId).toBe("fal-ai/nano-banana-pro");
    expect(results[0]?.artifact.durationSec).toBe(30);
    expect(results[0]?.catalogEntry.durationSec).toBe(30);
  });

  it("rejects provenance hash tampering", () => {
    const snapshot = snapshotFixture();
    const [script] = draftTickerShowP0Scripts(snapshot, "2026-11-30T01:06:00Z");
    const artifact = createTickerShowMediaArtifact({
      script: script!,
      generatedAt: "2026-11-30T02:00:00Z",
      catalogEntryId: tickerShowCatalogEntryId(script!),
      durationSec: script!.targetDurationSec,
      audio: {
        key: `audio/${"a".repeat(64)}.mp3`,
        contentType: "audio/mpeg",
        sha256: "a".repeat(64),
        byteLength: 10,
        provider: "elevenlabs",
        modelId: "eleven_flash_v2_5",
        voiceId: "voice_test",
        outputFormat: "mp3_44100_128",
      },
      visual: {
        key: `image/${"b".repeat(64)}.png`,
        contentType: "image/png",
        sha256: "b".repeat(64),
        byteLength: 10,
        provider: "elevenlabs",
        modelId: TICKER_SHOW_IMAGE_MODEL,
        prompt: "prompt",
        aspectRatio: "16:9",
        resolution: "2K",
      },
    });
    expect(validateTickerShowMediaArtifact(artifact)).toEqual(artifact);
    expect(
      validateTickerShowMediaArtifact({
        ...artifact,
        transcript: `${artifact.transcript} tampered`,
      }),
    ).toBeNull();
  });
});
