import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import type {
  EvergreenEntry,
  PublishedMediaContentType,
} from "@slopstream/shared";

import {
  tickerShowScriptMatchesSnapshot,
  type TickerShowFormat,
  type TickerShowScript,
} from "./tickerShow.js";
import {
  canonicalJson,
  sha256Canonical,
  type TokenizedStockSnapshot,
} from "./tokenizedStocks.js";

export const TICKER_SHOW_MEDIA_VERSION = "slopstream.ticker-show-media.v1";
export const TICKER_SHOW_BRAND_ID = "brand_ticker_show_googlc";
export const TICKER_SHOW_IMAGE_MODEL = "gemini-3-pro-image";
export const TICKER_SHOW_FAL_IMAGE_MODEL = "fal-ai/nano-banana-pro";
export const TICKER_SHOW_IMAGE_ASPECT_RATIO = "16:9";
export const TICKER_SHOW_IMAGE_RESOLUTION = "2K";
export const TICKER_SHOW_TTS_OUTPUT_FORMAT = "mp3_44100_128";

const SHA256_HEX = /^[a-f0-9]{64}$/;

export interface TickerShowMediaFileRef {
  key: string;
  contentType: PublishedMediaContentType;
  sha256: string;
  byteLength: number;
}

export interface TickerShowAudioMedia extends TickerShowMediaFileRef {
  provider: "elevenlabs";
  modelId: string;
  voiceId: string;
  outputFormat: typeof TICKER_SHOW_TTS_OUTPUT_FORMAT;
}

export interface TickerShowVisualMedia extends TickerShowMediaFileRef {
  provider: "elevenlabs" | "fal";
  modelId: string;
  prompt: string;
  aspectRatio: typeof TICKER_SHOW_IMAGE_ASPECT_RATIO;
  resolution: typeof TICKER_SHOW_IMAGE_RESOLUTION;
  generationId?: string;
}

export interface TickerShowMediaArtifact {
  version: typeof TICKER_SHOW_MEDIA_VERSION;
  id: string;
  scriptId: string;
  scriptHash: string;
  sourceSnapshotHash: string;
  channelId: string;
  symbol: string;
  format: TickerShowFormat;
  title: string;
  generatedAt: string;
  catalogEntryId: string;
  durationSec: number;
  transcript: string;
  summary: string;
  disclosures: string[];
  audio: TickerShowAudioMedia;
  visual: TickerShowVisualMedia;
  provenanceHash: string;
}

export interface TickerShowSpeechInput {
  script: TickerShowScript;
  voiceId: string;
  modelId: string;
}

export interface TickerShowImageInput {
  script: TickerShowScript;
  prompt: string;
}

export interface TickerShowImageOutput {
  bytes: Uint8Array;
  generationId?: string;
}

export interface TickerShowMediaProvider {
  synthesizeSpeech(input: TickerShowSpeechInput): Promise<Uint8Array>;
  generateImage(input: TickerShowImageInput): Promise<TickerShowImageOutput>;
}

export interface TickerShowAudioCacheRecord {
  version: "slopstream.ticker-show-audio-cache.v1";
  scriptId: string;
  scriptHash: string;
  voiceId: string;
  modelId: string;
  audio: TickerShowMediaFileRef;
}

export interface GeneratedTickerShowMedia {
  script: TickerShowScript;
  artifact: TickerShowMediaArtifact;
  catalogEntry: EvergreenEntry;
  artifactPath: string;
  catalogEntryPath: string;
  audioPath: string;
  visualPath: string;
  skipped: boolean;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonemptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isoString(value: unknown): value is string {
  return nonemptyString(value) && !Number.isNaN(Date.parse(value));
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function atomicWrite(path: string, bytes: Uint8Array | string): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, bytes);
  renameSync(tmp, path);
}

function writeJsonImmutable(path: string, value: unknown): boolean {
  const body = `${canonicalJson(value, 2)}\n`;
  if (existsSync(path)) {
    if (readFileSync(path, "utf8") === body) return false;
    throw new Error(`conflicting immutable artifact: ${path}`);
  }
  atomicWrite(path, body);
  return true;
}

function extensionFor(contentType: PublishedMediaContentType): string {
  switch (contentType) {
    case "audio/mpeg":
      return "mp3";
    case "image/png":
      return "png";
    case "video/mp4":
      return "mp4";
    default:
      throw new Error(`unsupported media content type: ${contentType}`);
  }
}

export function detectGeneratedMediaType(
  bytes: Uint8Array,
  kind: "audio" | "image",
): PublishedMediaContentType {
  if (kind === "audio") {
    const id3 =
      bytes.length > 3 &&
      bytes[0] === 0x49 &&
      bytes[1] === 0x44 &&
      bytes[2] === 0x33;
    const frameSync =
      bytes.length > 2 && bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0;
    if (id3 || frameSync) return "audio/mpeg";
    throw new Error("generated audio is not recognizable MP3 bytes");
  }
  const png =
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  if (png) return "image/png";
  throw new Error("generated image is not recognizable PNG bytes");
}

export function persistGeneratedMediaBytes(
  bytes: Uint8Array,
  kind: "audio" | "image",
  mediaDir: string,
): { file: TickerShowMediaFileRef; path: string; written: boolean } {
  if (bytes.byteLength === 0) throw new Error(`generated ${kind} is empty`);
  const contentType = detectGeneratedMediaType(bytes, kind);
  const sha256 = sha256Hex(bytes);
  const key = `${kind}/${sha256}.${extensionFor(contentType)}`;
  const path = join(mediaDir, key);
  if (existsSync(path)) {
    const existing = readFileSync(path);
    if (sha256Hex(existing) !== sha256) {
      throw new Error(
        `conflicting media bytes at content-addressed path: ${path}`,
      );
    }
    return {
      file: { key, contentType, sha256, byteLength: bytes.byteLength },
      path,
      written: false,
    };
  }
  atomicWrite(path, bytes);
  return {
    file: { key, contentType, sha256, byteLength: bytes.byteLength },
    path,
    written: true,
  };
}

const STYLE_BY_FORMAT: Record<TickerShowFormat, string> = {
  morning_market_weather: "synthetic-weather",
  certificate_inner_monologue: "certificate-noir",
  neighborhood_tickers: "ticker-neighborhood",
  product_placement_break: "sponsor-collage",
  exit_through_the_market: "citation-exit",
};

const SCENE_BY_FORMAT: Record<TickerShowFormat, string> = {
  morning_market_weather:
    "a luminous certificate character waking beneath impossible weather made of ticker tape, reference-data panels, clouds, and broadcast lights",
  certificate_inner_monologue:
    "a solitary luminous certificate character in a noir broadcast room, looking through glass at a distant abstract corporate skyline",
  neighborhood_tickers:
    "several distinct fictional token characters as eccentric neighbors in a surreal suburban cul-de-sac built from market infrastructure",
  product_placement_break:
    "an intentionally awkward retro television commercial set interrupting a reality show, centered on a fictional cereal box labeled only Certificate Crunch",
  exit_through_the_market:
    "a luminous certificate character discovering a door-sized citation portal in the wall of a vast indexed market archive",
};

export function tickerShowStyleFor(format: TickerShowFormat): string {
  return STYLE_BY_FORMAT[format];
}

export function tickerShowCatalogEntryId(script: TickerShowScript): string {
  return `evergreen_${script.id.replace(/^ticker_/, "")}`;
}

export function tickerShowImagePrompt(script: TickerShowScript): string {
  const textRule =
    script.format === "product_placement_break"
      ? "The only legible words anywhere in the image are the fictional phrase Certificate Crunch on the cereal box."
      : "No legible words, letters, numbers, logos, or watermarks anywhere in the image.";
  return [
    `Premium editorial illustration for The Ticker Show, episode "${script.title}".`,
    `Scene: ${SCENE_BY_FORMAT[script.format]}.`,
    "The protagonist is a fictional embodied certificate token, not a real person.",
    "Visual language: cinematic synthetic reality television, meticulous flat-shaded editorial detail, teal and midnight-blue palette with warm phosphor highlights, dramatic broadcast lighting, subtle paper texture, high composition quality.",
    "Clearly fictional parody imagery. Do not use real company logos, real stock symbols, real people, celebrity likenesses, or trademarked characters.",
    `${textRule} No charts presented as financial advice.`,
    "Wide 16:9 composition with negative space suitable for a broadcast still.",
  ].join(" ");
}

export function buildTickerShowEvergreenEntry(
  script: TickerShowScript,
  audio: TickerShowMediaFileRef,
  visual: TickerShowMediaFileRef,
  durationSec: number = Math.floor(script.targetDurationSec),
): EvergreenEntry {
  return {
    id: tickerShowCatalogEntryId(script),
    version: 1,
    brandId: TICKER_SHOW_BRAND_ID,
    tier: "audio_image",
    durationSec: Math.floor(durationSec),
    transcript: script.script,
    summary: script.summary,
    brief:
      "Unofficial AI-generated parody/commentary. Not affiliated with or endorsed by Alphabet, Google, Coinbase, Base, or Clanker. " +
      `Not financial advice; reference data may be stale. ${script.summary}`,
    media: {
      audio: {
        key: audio.key,
        contentType: audio.contentType,
        sha256: audio.sha256,
        kind: "audio",
      },
      visual: {
        key: visual.key,
        contentType: visual.contentType,
        sha256: visual.sha256,
        kind: "image",
      },
    },
    style: tickerShowStyleFor(script.format),
  };
}

export function tickerShowMediaArtifactPath(
  script: TickerShowScript,
  provenanceDir: string,
): string {
  return join(provenanceDir, `${script.id}.media.json`);
}

function unsignedArtifact(
  artifact: Omit<TickerShowMediaArtifact, "provenanceHash">,
): Omit<TickerShowMediaArtifact, "provenanceHash"> {
  return artifact;
}

export function createTickerShowMediaArtifact(input: {
  script: TickerShowScript;
  generatedAt: string;
  catalogEntryId: string;
  durationSec: number;
  audio: TickerShowAudioMedia;
  visual: TickerShowVisualMedia;
}): TickerShowMediaArtifact {
  if (!isoString(input.generatedAt)) throw new Error("generatedAt must be ISO");
  const unsigned = unsignedArtifact({
    version: TICKER_SHOW_MEDIA_VERSION,
    id: `${input.script.id}_media`,
    scriptId: input.script.id,
    scriptHash: input.script.scriptHash,
    sourceSnapshotHash: input.script.sourceSnapshotHash,
    channelId: input.script.channelId,
    symbol: input.script.symbol,
    format: input.script.format,
    title: input.script.title,
    generatedAt: input.generatedAt,
    catalogEntryId: input.catalogEntryId,
    durationSec: Math.floor(input.durationSec),
    transcript: input.script.script,
    summary: input.script.summary,
    disclosures: [...input.script.disclosures],
    audio: input.audio,
    visual: input.visual,
  });
  const artifact = { ...unsigned, provenanceHash: sha256Canonical(unsigned) };
  const valid = validateTickerShowMediaArtifact(artifact);
  if (!valid)
    throw new Error(`invalid ticker-show media artifact: ${input.script.id}`);
  return valid;
}

function validFileRef(value: unknown): TickerShowMediaFileRef | null {
  if (!isObject(value)) return null;
  if (
    !nonemptyString(value.key) ||
    value.key.startsWith("/") ||
    value.key.includes("..")
  )
    return null;
  if (!SHA256_HEX.test(String(value.sha256))) return null;
  if (!Number.isSafeInteger(value.byteLength) || Number(value.byteLength) <= 0)
    return null;
  if (
    !["audio/mpeg", "image/png", "video/mp4"].includes(
      String(value.contentType),
    )
  ) {
    return null;
  }
  return value as unknown as TickerShowMediaFileRef;
}

function validAudio(value: unknown): TickerShowAudioMedia | null {
  const file = validFileRef(value);
  if (!file || !isObject(value)) return null;
  if (value.provider !== "elevenlabs") return null;
  if (!nonemptyString(value.modelId) || !nonemptyString(value.voiceId))
    return null;
  if (value.outputFormat !== TICKER_SHOW_TTS_OUTPUT_FORMAT) return null;
  if (file.contentType !== "audio/mpeg" || !file.key.startsWith("audio/"))
    return null;
  return value as unknown as TickerShowAudioMedia;
}

function validVisual(value: unknown): TickerShowVisualMedia | null {
  const file = validFileRef(value);
  if (!file || !isObject(value)) return null;
  if (value.provider !== "elevenlabs" && value.provider !== "fal") return null;
  if (!nonemptyString(value.modelId)) return null;
  if (!nonemptyString(value.prompt)) return null;
  if (value.aspectRatio !== TICKER_SHOW_IMAGE_ASPECT_RATIO) return null;
  if (value.resolution !== TICKER_SHOW_IMAGE_RESOLUTION) return null;
  if (!file.key.startsWith("image/")) return null;
  if (file.contentType !== "image/png") return null;
  if (value.generationId !== undefined && !nonemptyString(value.generationId))
    return null;
  return value as unknown as TickerShowVisualMedia;
}

export function validateTickerShowMediaArtifact(
  value: unknown,
): TickerShowMediaArtifact | null {
  if (!isObject(value)) return null;
  const allowed = new Set([
    "version",
    "id",
    "scriptId",
    "scriptHash",
    "sourceSnapshotHash",
    "channelId",
    "symbol",
    "format",
    "title",
    "generatedAt",
    "catalogEntryId",
    "durationSec",
    "transcript",
    "summary",
    "disclosures",
    "audio",
    "visual",
    "provenanceHash",
  ]);
  if (Object.keys(value).some((key) => !allowed.has(key))) return null;
  if (value.version !== TICKER_SHOW_MEDIA_VERSION) return null;
  if (!nonemptyString(value.id) || !nonemptyString(value.scriptId)) return null;
  if (!SHA256_HEX.test(String(value.scriptHash))) return null;
  if (!SHA256_HEX.test(String(value.sourceSnapshotHash))) return null;
  if (!SHA256_HEX.test(String(value.provenanceHash))) return null;
  if (!nonemptyString(value.channelId) || !nonemptyString(value.symbol))
    return null;
  if (!nonemptyString(value.format) || !nonemptyString(value.title))
    return null;
  if (!isoString(value.generatedAt)) return null;
  if (
    !nonemptyString(value.catalogEntryId) ||
    !String(value.catalogEntryId).startsWith("evergreen_")
  )
    return null;
  if (!Number.isSafeInteger(value.durationSec) || Number(value.durationSec) < 5)
    return null;
  if (!nonemptyString(value.transcript) || !nonemptyString(value.summary))
    return null;
  if (
    !Array.isArray(value.disclosures) ||
    value.disclosures.some((item) => !nonemptyString(item))
  )
    return null;
  const audio = validAudio(value.audio);
  const visual = validVisual(value.visual);
  if (!audio || !visual) return null;
  const unsigned: Omit<TickerShowMediaArtifact, "provenanceHash"> = {
    version: TICKER_SHOW_MEDIA_VERSION,
    id: value.id,
    scriptId: value.scriptId,
    scriptHash: value.scriptHash as string,
    sourceSnapshotHash: value.sourceSnapshotHash as string,
    channelId: value.channelId,
    symbol: value.symbol,
    format: value.format as TickerShowFormat,
    title: value.title,
    generatedAt: value.generatedAt,
    catalogEntryId: value.catalogEntryId,
    durationSec: value.durationSec as number,
    transcript: value.transcript,
    summary: value.summary,
    disclosures: value.disclosures as string[],
    audio,
    visual,
  };
  if (sha256Canonical(unsigned) !== value.provenanceHash) return null;
  return { ...unsigned, provenanceHash: value.provenanceHash as string };
}

export function verifyTickerShowMediaArtifactBytes(
  artifact: TickerShowMediaArtifact,
  mediaDir: string,
): boolean {
  for (const file of [artifact.audio, artifact.visual]) {
    const path = join(mediaDir, file.key);
    if (!existsSync(path)) return false;
    const bytes = readFileSync(path);
    if (bytes.byteLength !== file.byteLength) return false;
    if (sha256Hex(bytes) !== file.sha256) return false;
  }
  return true;
}

function validAudioCacheRecord(
  value: unknown,
): TickerShowAudioCacheRecord | null {
  if (!isObject(value)) return null;
  if (value.version !== "slopstream.ticker-show-audio-cache.v1") return null;
  if (
    !nonemptyString(value.scriptId) ||
    !SHA256_HEX.test(String(value.scriptHash))
  )
    return null;
  if (!nonemptyString(value.voiceId) || !nonemptyString(value.modelId))
    return null;
  const audio = validFileRef(value.audio);
  if (
    !audio ||
    audio.contentType !== "audio/mpeg" ||
    !audio.key.startsWith("audio/")
  )
    return null;
  return {
    version: "slopstream.ticker-show-audio-cache.v1",
    scriptId: value.scriptId,
    scriptHash: value.scriptHash as string,
    voiceId: value.voiceId,
    modelId: value.modelId,
    audio,
  };
}

export function tickerShowAudioCachePath(
  script: TickerShowScript,
  cacheDir: string,
): string {
  return join(cacheDir, `${script.id}.audio.json`);
}

export function writeTickerShowAudioCache(
  script: TickerShowScript,
  cacheDir: string,
  record: TickerShowAudioCacheRecord,
): void {
  writeJsonImmutable(tickerShowAudioCachePath(script, cacheDir), record);
}

function readVerifiedAudioCache(input: {
  script: TickerShowScript;
  cacheDir: string;
  mediaDir: string;
  voiceId: string;
  ttsModelId: string;
}): { record: TickerShowAudioCacheRecord; path: string } | null {
  const cachePath = tickerShowAudioCachePath(input.script, input.cacheDir);
  if (!existsSync(cachePath)) return null;
  const record = validAudioCacheRecord(
    JSON.parse(readFileSync(cachePath, "utf8")),
  );
  if (!record) throw new Error(`invalid ticker-show audio cache: ${cachePath}`);
  if (
    record.scriptId !== input.script.id ||
    record.scriptHash !== input.script.scriptHash ||
    record.voiceId !== input.voiceId ||
    record.modelId !== input.ttsModelId
  ) {
    throw new Error(
      `ticker-show audio cache does not match current script or voice: ${cachePath}`,
    );
  }
  const audioPath = join(input.mediaDir, record.audio.key);
  if (!existsSync(audioPath))
    throw new Error(`cached audio bytes missing: ${audioPath}`);
  const bytes = readFileSync(audioPath);
  if (
    bytes.byteLength !== record.audio.byteLength ||
    sha256Hex(bytes) !== record.audio.sha256
  ) {
    throw new Error(`cached audio bytes failed verification: ${audioPath}`);
  }
  return { record, path: audioPath };
}

export async function generateTickerShowMediaArtifacts(input: {
  scripts: TickerShowScript[];
  snapshot: TokenizedStockSnapshot;
  provider: TickerShowMediaProvider;
  catalogDir: string;
  mediaDir: string;
  provenanceDir: string;
  voiceId: string;
  ttsModelId: string;
  imageProvider: "elevenlabs" | "fal";
  imageModelId: string;
  audioCacheDir?: string;
  measureAudioDurationSec?: (
    path: string,
    file: TickerShowMediaFileRef,
  ) => Promise<number | undefined>;
  generatedAt?: string;
}): Promise<GeneratedTickerShowMedia[]> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  if (!isoString(generatedAt)) throw new Error("generatedAt must be ISO");
  const results: GeneratedTickerShowMedia[] = [];
  for (const script of input.scripts) {
    if (!tickerShowScriptMatchesSnapshot(script, input.snapshot)) {
      throw new Error(`script does not match snapshot: ${script.id}`);
    }
    const artifactPath = tickerShowMediaArtifactPath(
      script,
      input.provenanceDir,
    );
    const catalogEntryPath = join(
      input.catalogDir,
      `${tickerShowCatalogEntryId(script)}.json`,
    );
    if (existsSync(artifactPath)) {
      const artifact = validateTickerShowMediaArtifact(
        JSON.parse(readFileSync(artifactPath, "utf8")),
      );
      if (!artifact)
        throw new Error(`invalid existing media artifact: ${artifactPath}`);
      if (artifact.scriptHash !== script.scriptHash) {
        throw new Error(
          `existing media artifact is bound to another script: ${artifactPath}`,
        );
      }
      if (!verifyTickerShowMediaArtifactBytes(artifact, input.mediaDir)) {
        throw new Error(
          `existing media artifact bytes failed verification: ${artifactPath}`,
        );
      }
      const catalogEntry = JSON.parse(
        readFileSync(catalogEntryPath, "utf8"),
      ) as EvergreenEntry;
      results.push({
        script,
        artifact,
        catalogEntry,
        artifactPath,
        catalogEntryPath,
        audioPath: join(input.mediaDir, artifact.audio.key),
        visualPath: join(input.mediaDir, artifact.visual.key),
        skipped: true,
      });
      continue;
    }

    let audioStored: { file: TickerShowMediaFileRef; path: string };
    const cachedAudio = input.audioCacheDir
      ? readVerifiedAudioCache({
          script,
          cacheDir: input.audioCacheDir,
          mediaDir: input.mediaDir,
          voiceId: input.voiceId,
          ttsModelId: input.ttsModelId,
        })
      : null;
    if (cachedAudio) {
      audioStored = { file: cachedAudio.record.audio, path: cachedAudio.path };
    } else {
      const audioBytes = await input.provider.synthesizeSpeech({
        script,
        voiceId: input.voiceId,
        modelId: input.ttsModelId,
      });
      audioStored = persistGeneratedMediaBytes(
        audioBytes,
        "audio",
        input.mediaDir,
      );
      if (input.audioCacheDir) {
        writeTickerShowAudioCache(script, input.audioCacheDir, {
          version: "slopstream.ticker-show-audio-cache.v1",
          scriptId: script.id,
          scriptHash: script.scriptHash,
          voiceId: input.voiceId,
          modelId: input.ttsModelId,
          audio: audioStored.file,
        });
      }
    }
    const measuredDurationSec = input.measureAudioDurationSec
      ? await input.measureAudioDurationSec(audioStored.path, audioStored.file)
      : undefined;
    const durationSec = Math.max(
      5,
      Math.ceil(measuredDurationSec ?? script.targetDurationSec),
    );
    const prompt = tickerShowImagePrompt(script);
    const image = await input.provider.generateImage({ script, prompt });
    const visualStored = persistGeneratedMediaBytes(
      image.bytes,
      "image",
      input.mediaDir,
    );

    const catalogEntry = buildTickerShowEvergreenEntry(
      script,
      audioStored.file,
      visualStored.file,
      durationSec,
    );
    writeJsonImmutable(catalogEntryPath, catalogEntry);

    const artifact = createTickerShowMediaArtifact({
      script,
      generatedAt,
      catalogEntryId: catalogEntry.id,
      durationSec,
      audio: {
        ...audioStored.file,
        provider: "elevenlabs",
        modelId: input.ttsModelId,
        voiceId: input.voiceId,
        outputFormat: TICKER_SHOW_TTS_OUTPUT_FORMAT,
      },
      visual: {
        ...visualStored.file,
        provider: input.imageProvider,
        modelId: input.imageModelId,
        prompt,
        aspectRatio: TICKER_SHOW_IMAGE_ASPECT_RATIO,
        resolution: TICKER_SHOW_IMAGE_RESOLUTION,
        ...(image.generationId ? { generationId: image.generationId } : {}),
      },
    });
    writeJsonImmutable(artifactPath, artifact);
    results.push({
      script,
      artifact,
      catalogEntry,
      artifactPath,
      catalogEntryPath,
      audioPath: audioStored.path,
      visualPath: visualStored.path,
      skipped: false,
    });
  }
  return results;
}
