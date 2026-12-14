import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { ElevenLabsTickerShowMediaProvider } from "../tickerShowElevenLabs.js";
import { FalNanoBananaProImageProvider } from "../tickerShowFal.js";
import {
  generateTickerShowMediaArtifacts,
  TICKER_SHOW_FAL_IMAGE_MODEL,
  TICKER_SHOW_IMAGE_MODEL,
  type TickerShowMediaProvider,
  tickerShowCatalogEntryId,
  tickerShowImagePrompt,
} from "../tickerShowMedia.js";
import { TICKER_SHOW_FORMATS, type TickerShowScript } from "../tickerShow.js";
import { loadTickerShowScripts } from "../tickerShowStore.js";
import { loadTokenizedStockSnapshots } from "../tokenizedStockStore.js";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(name);
}

function findRepoRoot(start: string): string {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir)
      throw new Error(`could not find repo root from ${start}`);
    dir = parent;
  }
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required for --execute`);
  return value;
}

function selectEpisode(
  scripts: TickerShowScript[],
  snapshotHash: string | undefined,
): { snapshotHash: string; scripts: TickerShowScript[] } {
  const hashes = [
    ...new Set(scripts.map((script) => script.sourceSnapshotHash)),
  ].sort();
  const selectedHash = snapshotHash ?? hashes.at(-1);
  if (!selectedHash) throw new Error("no ticker-show scripts found");
  if (!hashes.includes(selectedHash)) {
    throw new Error(`no scripts found for snapshot hash ${selectedHash}`);
  }
  const selected = scripts.filter(
    (script) => script.sourceSnapshotHash === selectedHash,
  );
  const byFormat = new Map(selected.map((script) => [script.format, script]));
  const missing = TICKER_SHOW_FORMATS.filter((format) => !byFormat.has(format));
  if (missing.length > 0) {
    throw new Error(
      `snapshot ${selectedHash} is missing formats: ${missing.join(", ")}`,
    );
  }
  return {
    snapshotHash: selectedHash,
    scripts: TICKER_SHOW_FORMATS.map((format) => byFormat.get(format)!),
  };
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot(process.cwd());
  const scriptsDir = resolve(
    argValue("--scripts-dir") ?? join(repoRoot, "ticker-show", "scripts"),
  );
  const snapshotsDir = resolve(
    argValue("--snapshots-dir") ?? join(repoRoot, "ticker-show", "snapshots"),
  );
  const catalogDir = resolve(
    argValue("--catalog-dir") ?? join(repoRoot, "evergreen", "catalog"),
  );
  const mediaDir = resolve(
    argValue("--media-dir") ?? join(repoRoot, "evergreen", "media"),
  );
  const provenanceDir = resolve(
    argValue("--provenance-dir") ?? join(repoRoot, "ticker-show", "media"),
  );
  const execute = hasFlag("--execute");

  const loadedScripts = loadTickerShowScripts(scriptsDir).map(
    (item) => item.script,
  );
  const episode = selectEpisode(loadedScripts, argValue("--snapshot-hash"));
  const snapshots = loadTokenizedStockSnapshots(snapshotsDir);
  const snapshot = snapshots.find(
    (item) => item.snapshot.snapshotHash === episode.snapshotHash,
  )?.snapshot;
  if (!snapshot)
    throw new Error(`persisted snapshot not found: ${episode.snapshotHash}`);

  if (!execute) {
    console.log(
      JSON.stringify(
        {
          mode: "dry-run",
          snapshotHash: episode.snapshotHash,
          imageModel: TICKER_SHOW_IMAGE_MODEL,
          segments: episode.scripts.map((script) => ({
            id: script.id,
            format: script.format,
            scriptHash: script.scriptHash,
            targetDurationSec: script.targetDurationSec,
            catalogEntryId: tickerShowCatalogEntryId(script),
            imagePrompt: tickerShowImagePrompt(script),
          })),
        },
        null,
        2,
      ),
    );
    return;
  }

  const envFile = resolve(
    argValue("--env-file") ?? join(repoRoot, "apps", "generator", ".env"),
  );
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const apiKey = requiredEnv("ELEVENLABS_API_KEY");
  const voiceId = requiredEnv("ELEVENLABS_VOICE_ID");
  const ttsModelId =
    process.env.ELEVENLABS_TTS_MODEL?.trim() || "eleven_flash_v2_5";
  const imageProvider = argValue("--image-provider") ?? "elevenlabs";
  if (imageProvider !== "elevenlabs" && imageProvider !== "fal") {
    throw new Error("--image-provider must be elevenlabs or fal");
  }
  const elevenlabs = new ElevenLabsTickerShowMediaProvider({
    apiKey,
    maxProviderCalls: episode.scripts.length,
  });
  let provider: TickerShowMediaProvider = elevenlabs;
  let imageModelId: string = TICKER_SHOW_IMAGE_MODEL;
  let fal: FalNanoBananaProImageProvider | undefined;
  if (imageProvider === "fal") {
    fal = new FalNanoBananaProImageProvider({
      apiKey: requiredEnv("FAL_KEY"),
      maxProviderCalls: episode.scripts.length,
    });
    imageModelId = TICKER_SHOW_FAL_IMAGE_MODEL;
    provider = {
      synthesizeSpeech: (input) => elevenlabs.synthesizeSpeech(input),
      generateImage: (input) => fal!.generateImage(input),
    };
  }
  const audioCacheDir = resolve(
    argValue("--audio-cache-dir") ??
      join(repoRoot, "ticker-show", "media-cache"),
  );
  const measureAudioDurationSec = async (
    path: string,
  ): Promise<number | undefined> => {
    try {
      const { execFile } = await import("node:child_process");
      const { promisify } = await import("node:util");
      const execFileAsync = promisify(execFile);
      const { stdout } = await execFileAsync("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        path,
      ]);
      const duration = Number(stdout.trim());
      return Number.isFinite(duration) && duration > 0 ? duration : undefined;
    } catch {
      return undefined;
    }
  };
  const results = await generateTickerShowMediaArtifacts({
    scripts: episode.scripts,
    snapshot,
    provider,
    catalogDir,
    mediaDir,
    provenanceDir,
    voiceId,
    ttsModelId,
    imageProvider,
    imageModelId,
    audioCacheDir,
    measureAudioDurationSec,
  });
  console.log(
    JSON.stringify(
      {
        mode: "execute",
        snapshotHash: episode.snapshotHash,
        imageProvider,
        imageModelId,
        elevenLabsProviderCallsUsed: elevenlabs.providerCallsUsed,
        falProviderCallsUsed: fal?.providerCallsUsed ?? 0,
        segments: results.map((result) => ({
          id: result.script.id,
          format: result.script.format,
          skipped: result.skipped,
          catalogEntryId: result.catalogEntry.id,
          artifactPath: result.artifactPath,
          catalogEntryPath: result.catalogEntryPath,
          audio: {
            sha256: result.artifact.audio.sha256,
            byteLength: result.artifact.audio.byteLength,
            path: result.audioPath,
          },
          visual: {
            sha256: result.artifact.visual.sha256,
            byteLength: result.artifact.visual.byteLength,
            path: result.visualPath,
          },
          durationSec: result.artifact.durationSec,
          provenanceHash: result.artifact.provenanceHash,
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
