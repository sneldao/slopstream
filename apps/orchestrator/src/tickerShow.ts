import {
  canonicalJson,
  sha256Canonical,
  type TokenizedStockSnapshot,
} from "./tokenizedStocks.js";

export const TICKER_SHOW_SCRIPT_VERSION = "slopstream.ticker-show-script.v1";
export const TICKER_SHOW_CHANNEL_ID = "googlc-main";
export const TICKER_SHOW_SPOKEN_DISCLOSURE =
  "Unofficial generated parody. Not financial advice; reference data may be stale.";
export const TICKER_SHOW_DISCLOSURES = [
  "Unofficial AI-generated parody/commentary.",
  "Not affiliated with or endorsed by Alphabet, Google, Coinbase, Base, or Clanker.",
  "Not financial advice. Reference data may be stale and is not an execution price.",
] as const;

export const TICKER_SHOW_FORMATS = [
  "morning_market_weather",
  "certificate_inner_monologue",
  "neighborhood_tickers",
  "product_placement_break",
  "exit_through_the_market",
] as const;

export type TickerShowFormat = (typeof TICKER_SHOW_FORMATS)[number];

export const TICKER_SHOW_FACT_KEYS = [
  "contractAddress",
  "isin",
  "adgmIsin",
  "navPrice",
  "navPriceUpdatedAt",
  "totalSupply",
  "multiplier",
  "firstMintDate",
] as const;

export type TickerShowFactKey = (typeof TICKER_SHOW_FACT_KEYS)[number];

export type TickerShowGenerationMethod =
  | "human_authored"
  | "human_authored_template"
  | "model_assisted"
  | "model_generated";

export interface TickerShowFactualInputs {
  contractAddress?: string;
  isin?: string;
  adgmIsin?: string;
  navPrice?: number;
  navPriceUpdatedAt?: string;
  totalSupply?: number;
  multiplier?: number;
  firstMintDate?: string;
}

export interface TickerShowGeneration {
  method: TickerShowGenerationMethod;
  model?: string;
  notes?: string;
}

export interface TickerShowScript {
  version: typeof TICKER_SHOW_SCRIPT_VERSION;
  id: string;
  channelId: string;
  symbol: string;
  format: TickerShowFormat;
  title: string;
  targetDurationSec: number;
  script: string;
  summary: string;
  sourceSnapshotHash: string;
  sourceObservedAt: string;
  createdAt: string;
  factualInputs: TickerShowFactualInputs;
  factsUsed: TickerShowFactKey[];
  generation: TickerShowGeneration;
  disclosures: string[];
  scriptHash: string;
}

export interface TickerShowScriptInput {
  id: string;
  format: TickerShowFormat;
  title: string;
  targetDurationSec: number;
  script: string;
  summary: string;
  factsUsed: TickerShowFactKey[];
  generation: TickerShowGeneration;
  createdAt?: string;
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

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function sha256Hex(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

export function tickerShowFactualInputs(
  snapshot: TokenizedStockSnapshot,
): TickerShowFactualInputs {
  const record = snapshot.record;
  return {
    contractAddress: record.contractAddress,
    ...(record.isin ? { isin: record.isin } : {}),
    ...(record.adgmIsin ? { adgmIsin: record.adgmIsin } : {}),
    ...(record.navPrice !== undefined ? { navPrice: record.navPrice } : {}),
    ...(record.navPriceUpdatedAt
      ? { navPriceUpdatedAt: record.navPriceUpdatedAt }
      : {}),
    ...(record.totalSupply !== undefined
      ? { totalSupply: record.totalSupply }
      : {}),
    ...(record.multiplier !== undefined
      ? { multiplier: record.multiplier }
      : {}),
    ...(record.firstMintDate ? { firstMintDate: record.firstMintDate } : {}),
  };
}

function unsignedScript(
  script: Omit<TickerShowScript, "scriptHash">,
): Omit<TickerShowScript, "scriptHash"> {
  return script;
}

export function createTickerShowScript(
  snapshot: TokenizedStockSnapshot,
  input: TickerShowScriptInput,
): TickerShowScript {
  const createdAt = input.createdAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(createdAt))) {
    throw new Error("createdAt must be an ISO timestamp");
  }
  const unsigned = unsignedScript({
    version: TICKER_SHOW_SCRIPT_VERSION,
    id: input.id,
    channelId: TICKER_SHOW_CHANNEL_ID,
    symbol: snapshot.symbol,
    format: input.format,
    title: input.title,
    targetDurationSec: input.targetDurationSec,
    script: input.script,
    summary: input.summary,
    sourceSnapshotHash: snapshot.snapshotHash,
    sourceObservedAt: snapshot.observedAt,
    createdAt,
    factualInputs: tickerShowFactualInputs(snapshot),
    factsUsed: input.factsUsed,
    generation: input.generation,
    disclosures: [...TICKER_SHOW_DISCLOSURES],
  });
  const script = { ...unsigned, scriptHash: sha256Canonical(unsigned) };
  const valid = validateTickerShowScript(script);
  if (!valid) throw new Error(`invalid ticker-show script: ${input.id}`);
  return valid;
}

function validFactKey(value: unknown): value is TickerShowFactKey {
  return TICKER_SHOW_FACT_KEYS.includes(value as TickerShowFactKey);
}

function validateFactualInputs(value: unknown): TickerShowFactualInputs | null {
  if (!isObject(value)) return null;
  for (const key of Object.keys(value)) {
    if (!validFactKey(key)) return null;
  }
  for (const key of ["contractAddress", "isin", "adgmIsin"] as const) {
    if (value[key] !== undefined && !nonemptyString(value[key])) return null;
  }
  for (const key of ["navPrice", "totalSupply", "multiplier"] as const) {
    if (value[key] !== undefined && !finiteNumber(value[key])) return null;
  }
  for (const key of ["navPriceUpdatedAt", "firstMintDate"] as const) {
    if (value[key] !== undefined && !isoString(value[key])) return null;
  }
  return value as TickerShowFactualInputs;
}

function validateGeneration(value: unknown): TickerShowGeneration | null {
  if (!isObject(value)) return null;
  const methods: TickerShowGenerationMethod[] = [
    "human_authored",
    "human_authored_template",
    "model_assisted",
    "model_generated",
  ];
  if (!methods.includes(value.method as TickerShowGenerationMethod))
    return null;
  if (value.model !== undefined && !nonemptyString(value.model)) return null;
  if (value.notes !== undefined && !nonemptyString(value.notes)) return null;
  return {
    method: value.method as TickerShowGenerationMethod,
    ...(nonemptyString(value.model) ? { model: value.model } : {}),
    ...(nonemptyString(value.notes) ? { notes: value.notes } : {}),
  };
}

export function validateTickerShowScript(
  value: unknown,
): TickerShowScript | null {
  if (!isObject(value)) return null;
  const allowed = new Set([
    "version",
    "id",
    "channelId",
    "symbol",
    "format",
    "title",
    "targetDurationSec",
    "script",
    "summary",
    "sourceSnapshotHash",
    "sourceObservedAt",
    "createdAt",
    "factualInputs",
    "factsUsed",
    "generation",
    "disclosures",
    "scriptHash",
  ]);
  if (Object.keys(value).some((key) => !allowed.has(key))) return null;
  if (value.version !== TICKER_SHOW_SCRIPT_VERSION) return null;
  if (
    !nonemptyString(value.id) ||
    !/^ticker_[a-z0-9]+(?:_[a-z0-9]+)*$/.test(value.id)
  ) {
    return null;
  }
  if (value.channelId !== TICKER_SHOW_CHANNEL_ID) return null;
  if (!nonemptyString(value.symbol)) return null;
  if (!TICKER_SHOW_FORMATS.includes(value.format as TickerShowFormat)) {
    return null;
  }
  if (!nonemptyString(value.title)) return null;
  if (
    !finiteNumber(value.targetDurationSec) ||
    value.targetDurationSec < 5 ||
    value.targetDurationSec > 60
  ) {
    return null;
  }
  if (!nonemptyString(value.script) || !nonemptyString(value.summary)) {
    return null;
  }
  const lowerScript = value.script.toLowerCase();
  if (
    !lowerScript.includes("unofficial") ||
    !lowerScript.includes("not financial advice")
  ) {
    return null;
  }
  if (!sha256Hex(value.sourceSnapshotHash) || !sha256Hex(value.scriptHash)) {
    return null;
  }
  if (!isoString(value.sourceObservedAt) || !isoString(value.createdAt)) {
    return null;
  }
  const factualInputs = validateFactualInputs(value.factualInputs);
  if (!factualInputs) return null;
  if (
    !Array.isArray(value.factsUsed) ||
    value.factsUsed.some((key) => !validFactKey(key)) ||
    new Set(value.factsUsed).size !== value.factsUsed.length ||
    value.factsUsed.some(
      (key) => factualInputs[key as TickerShowFactKey] === undefined,
    )
  ) {
    return null;
  }
  const generation = validateGeneration(value.generation);
  if (!generation) return null;
  if (
    !Array.isArray(value.disclosures) ||
    value.disclosures.some((item) => !nonemptyString(item)) ||
    TICKER_SHOW_DISCLOSURES.some(
      (required) => !(value.disclosures as unknown[]).includes(required),
    )
  ) {
    return null;
  }
  const unsigned: Omit<TickerShowScript, "scriptHash"> = {
    version: TICKER_SHOW_SCRIPT_VERSION,
    id: value.id,
    channelId: TICKER_SHOW_CHANNEL_ID,
    symbol: value.symbol,
    format: value.format as TickerShowFormat,
    title: value.title,
    targetDurationSec: value.targetDurationSec,
    script: value.script,
    summary: value.summary,
    sourceSnapshotHash: value.sourceSnapshotHash,
    sourceObservedAt: value.sourceObservedAt,
    createdAt: value.createdAt,
    factualInputs,
    factsUsed: value.factsUsed as TickerShowFactKey[],
    generation,
    disclosures: value.disclosures as string[],
  };
  if (sha256Canonical(unsigned) !== value.scriptHash) return null;
  return { ...unsigned, scriptHash: value.scriptHash };
}

export function tickerShowScriptMatchesSnapshot(
  script: TickerShowScript,
  snapshot: TokenizedStockSnapshot,
): boolean {
  return (
    script.symbol === snapshot.symbol &&
    script.sourceSnapshotHash === snapshot.snapshotHash &&
    script.sourceObservedAt === snapshot.observedAt &&
    canonicalJson(script.factualInputs) ===
      canonicalJson(tickerShowFactualInputs(snapshot))
  );
}
