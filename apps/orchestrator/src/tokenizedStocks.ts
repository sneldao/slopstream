import { createHash } from "node:crypto";

export const TOKENIZED_STOCKS_API_URL =
  "https://api.coinbase.com/v1/tokenized-stocks";
export const TOKENIZED_STOCK_SNAPSHOT_VERSION =
  "slopstream.tokenized-stock-snapshot.v1";
export const TOKENIZED_STOCK_REFERENCE_DISCLAIMER =
  "Reference data only; not an execution price or financial advice.";

const PAGE_SIZE = 500;
const MAX_PAGES = 10;
const FETCH_TIMEOUT_MS = 15_000;
const SYMBOL_PATTERN = /^[A-Z0-9][A-Z0-9.-]{0,19}$/i;

export interface TokenizedStockRecord {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  iconUrl?: string;
  totalSupply?: number;
  isin?: string;
  multiplier?: number;
  navPrice?: number;
  navPriceUpdatedAt?: string;
  description?: string;
  firstMintDate?: string;
  adgmIsin?: string;
}

export interface TokenizedStockSnapshot {
  version: typeof TOKENIZED_STOCK_SNAPSHOT_VERSION;
  symbol: string;
  sourceUrl: string;
  observedAt: string;
  record: TokenizedStockRecord;
  recordHash: string;
  snapshotHash: string;
  navAgeSeconds?: number;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function numberField(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function isoField(value: unknown): string | undefined {
  const text = stringField(value);
  return text && !Number.isNaN(Date.parse(text)) ? text : undefined;
}

export function normalizeTokenizedStockRecord(
  value: unknown,
): TokenizedStockRecord | null {
  if (!isObject(value)) return null;
  const contractAddress = stringField(value.contract_address);
  const symbol = stringField(value.symbol);
  const name = stringField(value.name);
  const decimals = numberField(value.decimals);
  if (!contractAddress || !symbol || !name || decimals === undefined) {
    return null;
  }
  return {
    contractAddress,
    symbol,
    name,
    decimals,
    ...(stringField(value.icon_url)
      ? { iconUrl: stringField(value.icon_url) }
      : {}),
    ...(numberField(value.total_supply) !== undefined
      ? { totalSupply: numberField(value.total_supply) }
      : {}),
    ...(stringField(value.isin) ? { isin: stringField(value.isin) } : {}),
    ...(numberField(value.multiplier) !== undefined
      ? { multiplier: numberField(value.multiplier) }
      : {}),
    ...(numberField(value.nav_price) !== undefined
      ? { navPrice: numberField(value.nav_price) }
      : {}),
    ...(isoField(value.nav_price_updated_at)
      ? { navPriceUpdatedAt: isoField(value.nav_price_updated_at) }
      : {}),
    ...(stringField(value.description)
      ? { description: stringField(value.description) }
      : {}),
    ...(isoField(value.first_mint_date)
      ? { firstMintDate: isoField(value.first_mint_date) }
      : {}),
    ...(stringField(value.adgm_isin)
      ? { adgmIsin: stringField(value.adgm_isin) }
      : {}),
  };
}

export function validateTokenizedStockRecord(
  value: unknown,
): TokenizedStockRecord | null {
  if (!isObject(value)) return null;
  const contractAddress = stringField(value.contractAddress);
  const symbol = stringField(value.symbol);
  const name = stringField(value.name);
  const decimals = numberField(value.decimals);
  if (!contractAddress || !symbol || !name || decimals === undefined) {
    return null;
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(contractAddress)) return null;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) return null;
  const optionalStrings = [
    "iconUrl",
    "isin",
    "description",
    "adgmIsin",
  ] as const;
  for (const key of optionalStrings) {
    if (value[key] !== undefined && stringField(value[key]) === undefined) {
      return null;
    }
  }
  const optionalNumbers = ["totalSupply", "multiplier", "navPrice"] as const;
  for (const key of optionalNumbers) {
    if (value[key] !== undefined && numberField(value[key]) === undefined) {
      return null;
    }
  }
  const optionalDates = ["navPriceUpdatedAt", "firstMintDate"] as const;
  for (const key of optionalDates) {
    if (value[key] !== undefined && isoField(value[key]) === undefined) {
      return null;
    }
  }
  return {
    contractAddress,
    symbol,
    name,
    decimals,
    ...(stringField(value.iconUrl)
      ? { iconUrl: stringField(value.iconUrl) }
      : {}),
    ...(numberField(value.totalSupply) !== undefined
      ? { totalSupply: numberField(value.totalSupply) }
      : {}),
    ...(stringField(value.isin) ? { isin: stringField(value.isin) } : {}),
    ...(numberField(value.multiplier) !== undefined
      ? { multiplier: numberField(value.multiplier) }
      : {}),
    ...(numberField(value.navPrice) !== undefined
      ? { navPrice: numberField(value.navPrice) }
      : {}),
    ...(isoField(value.navPriceUpdatedAt)
      ? { navPriceUpdatedAt: isoField(value.navPriceUpdatedAt) }
      : {}),
    ...(stringField(value.description)
      ? { description: stringField(value.description) }
      : {}),
    ...(isoField(value.firstMintDate)
      ? { firstMintDate: isoField(value.firstMintDate) }
      : {}),
    ...(stringField(value.adgmIsin)
      ? { adgmIsin: stringField(value.adgmIsin) }
      : {}),
  };
}

function canonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => canonicalValue(item));
  if (isObject(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) out[key] = canonicalValue(value[key]);
    }
    return out;
  }
  return value;
}

export function canonicalJson(value: unknown, space?: number): string {
  return JSON.stringify(canonicalValue(value), null, space) ?? "null";
}

export function sha256Canonical(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function navAgeSeconds(
  record: TokenizedStockRecord,
  observedAt: string,
): number | undefined {
  if (!record.navPriceUpdatedAt) return undefined;
  const navMs = Date.parse(record.navPriceUpdatedAt);
  const observedMs = Date.parse(observedAt);
  if (Number.isNaN(navMs) || Number.isNaN(observedMs)) return undefined;
  return Math.max(0, Math.floor((observedMs - navMs) / 1000));
}

function unsignedSnapshot(
  record: TokenizedStockRecord,
  sourceUrl: string,
  observedAt: string,
): Omit<TokenizedStockSnapshot, "snapshotHash"> {
  const age = navAgeSeconds(record, observedAt);
  return {
    version: TOKENIZED_STOCK_SNAPSHOT_VERSION,
    symbol: record.symbol,
    sourceUrl,
    observedAt,
    record,
    recordHash: sha256Canonical(record),
    ...(age !== undefined ? { navAgeSeconds: age } : {}),
  };
}

export function snapshotTokenizedStockRecord(
  record: TokenizedStockRecord,
  opts: {
    observedAt?: string;
    sourceUrl?: string;
  } = {},
): TokenizedStockSnapshot {
  const observedAt = opts.observedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(observedAt))) {
    throw new Error("observedAt must be an ISO timestamp");
  }
  const unsigned = unsignedSnapshot(
    record,
    opts.sourceUrl ?? TOKENIZED_STOCKS_API_URL,
    observedAt,
  );
  return {
    ...unsigned,
    snapshotHash: sha256Canonical(unsigned),
  };
}

export function validateTokenizedStockSnapshot(
  value: unknown,
): TokenizedStockSnapshot | null {
  if (!isObject(value)) return null;
  if (value.version !== TOKENIZED_STOCK_SNAPSHOT_VERSION) return null;
  const symbol = stringField(value.symbol);
  const sourceUrl = stringField(value.sourceUrl);
  const observedAt = isoField(value.observedAt);
  const recordHash = stringField(value.recordHash);
  const snapshotHash = stringField(value.snapshotHash);
  const record = validateTokenizedStockRecord(value.record);
  if (
    !symbol ||
    !sourceUrl ||
    !observedAt ||
    !recordHash ||
    !snapshotHash ||
    !record
  ) {
    return null;
  }
  if (symbol !== record.symbol) return null;
  if (!/^[a-f0-9]{64}$/.test(recordHash)) return null;
  if (!/^[a-f0-9]{64}$/.test(snapshotHash)) return null;
  const navAge = numberField(value.navAgeSeconds);
  if (
    value.navAgeSeconds !== undefined &&
    (navAge === undefined || !Number.isInteger(navAge) || navAge < 0)
  ) {
    return null;
  }
  const unsigned = unsignedSnapshot(record, sourceUrl, observedAt);
  if (unsigned.recordHash !== recordHash) return null;
  if (unsigned.navAgeSeconds !== navAge) return null;
  if (sha256Canonical(unsigned) !== snapshotHash) return null;
  return { ...unsigned, snapshotHash };
}

export function hasFreshNavReference(
  snapshot: TokenizedStockSnapshot,
  maxAgeSeconds: number,
): boolean {
  return (
    snapshot.navAgeSeconds !== undefined &&
    snapshot.navAgeSeconds <= maxAgeSeconds
  );
}

export interface FetchTokenizedStockOptions {
  symbol: string;
  baseUrl?: string;
  fetcher?: typeof fetch;
  now?: () => Date;
}

interface ListResponse {
  tokens?: unknown[];
  next_page_token?: string;
}

export async function fetchTokenizedStockSnapshot(
  options: FetchTokenizedStockOptions,
): Promise<TokenizedStockSnapshot> {
  const symbol = options.symbol.trim();
  if (!SYMBOL_PATTERN.test(symbol)) {
    throw new Error(`invalid tokenized-stock symbol: ${options.symbol}`);
  }
  const fetcher = options.fetcher ?? fetch;
  const baseUrl = options.baseUrl ?? TOKENIZED_STOCKS_API_URL;
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(baseUrl);
    url.searchParams.set("page_size", String(PAGE_SIZE));
    if (pageToken) url.searchParams.set("page_token", pageToken);
    const res = await fetcher(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`tokenized-stocks API responded ${res.status}`);
    }
    const body = (await res.json()) as ListResponse;
    if (!Array.isArray(body.tokens)) {
      throw new Error("tokenized-stocks API response missing tokens array");
    }
    const records = body.tokens
      .map(normalizeTokenizedStockRecord)
      .filter((record): record is TokenizedStockRecord => record !== null);
    const match = records.find(
      (record) => record.symbol.toLowerCase() === symbol.toLowerCase(),
    );
    if (match) {
      return snapshotTokenizedStockRecord(match, {
        observedAt: (options.now?.() ?? new Date()).toISOString(),
        sourceUrl: url.toString(),
      });
    }
    if (!body.next_page_token) break;
    pageToken = body.next_page_token;
  }
  throw new Error(`tokenized stock not found: ${symbol}`);
}
