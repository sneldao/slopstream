import {
  createTickerShowScript,
  TICKER_SHOW_SPOKEN_DISCLOSURE,
  type TickerShowFactKey,
  type TickerShowFormat,
  type TickerShowScript,
  type TickerShowScriptInput,
} from "./tickerShow.js";
import type { TokenizedStockSnapshot } from "./tokenizedStocks.js";

function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

function formatDecimal(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits });
}

function episodeSuffix(snapshot: TokenizedStockSnapshot): string {
  const d = new Date(Date.parse(snapshot.observedAt));
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp =
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `t${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}z`;
  return `${stamp}_${snapshot.snapshotHash.slice(0, 8)}`;
}

function utcClock(iso: string): string {
  const d = new Date(Date.parse(iso));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
}

function withDisclosure(script: string): string {
  return `${script.trim()} ${TICKER_SHOW_SPOKEN_DISCLOSURE}`;
}

export function estimateSpokenSeconds(script: string): number {
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(words / 2.4);
}

export function draftTickerShowP0Scripts(
  snapshot: TokenizedStockSnapshot,
  createdAt: string = new Date().toISOString(),
): TickerShowScript[] {
  if (Number.isNaN(Date.parse(createdAt))) {
    throw new Error("createdAt must be an ISO timestamp");
  }
  const record = snapshot.record;
  if (
    record.navPrice === undefined ||
    record.navPriceUpdatedAt === undefined ||
    record.totalSupply === undefined ||
    record.multiplier === undefined
  ) {
    throw new Error(
      "snapshot missing required NAV, supply, or multiplier reference fields",
    );
  }
  const referenceValue = formatUsd(record.navPrice);
  const referenceTime = utcClock(record.navPriceUpdatedAt);
  const supply = formatDecimal(record.totalSupply, 1);
  const multiplier = formatDecimal(record.multiplier, 6);
  const generation = {
    method: "human_authored_template" as const,
    notes:
      "P0 deterministic template copy bound to the persisted source snapshot; media generation has not run yet.",
  };
  const make = (
    format: TickerShowFormat,
    id: string,
    title: string,
    body: string,
    summary: string,
    factsUsed: TickerShowFactKey[],
  ): TickerShowScriptInput => {
    const script = withDisclosure(body);
    return {
      id,
      format,
      title,
      targetDurationSec: estimateSpokenSeconds(script),
      script,
      summary,
      factsUsed,
      generation,
      createdAt,
    };
  };
  const episode = episodeSuffix(snapshot);
  const inputs = [
    make(
      "morning_market_weather",
      `ticker_googlc_morning_weather_${episode}`,
      "Morning Market Weather",
      `GOOGLc wakes up inside Base beneath a bright synthetic ticker tape. The reference board reads ${referenceValue}, timestamped ${referenceTime}. The supply field reads ${supply}, and the multiplier field reads ${multiplier}. Nobody explains the weather. The Market simply adjusts the sky.`,
      "GOOGLc wakes beneath the market weather while public reference fields become environmental conditions.",
      ["navPrice", "navPriceUpdatedAt", "totalSupply", "multiplier"],
    ),
    make(
      "certificate_inner_monologue",
      `ticker_googlc_inner_monologue_${episode}`,
      "The Certificate's Inner Monologue",
      "I am GOOGLc. I have an ISIN, a multiplier, a supply, and a reference value that updates whether or not I emotionally feel updated. Am I a share? A certificate? A token? A character? Somewhere beyond the glass, Alphabet remains Alphabet. I remain the representation with better lighting.",
      "GOOGLc questions whether it is a share, certificate, token, meme, or character.",
      ["isin", "multiplier", "totalSupply", "navPrice"],
    ),
    make(
      "neighborhood_tickers",
      `ticker_googlc_neighborhood_tickers_${episode}`,
      "Neighborhood Tickers",
      "At the tokenized-stock complex, NVDAc alphabetizes lightning, TSLAc argues with the driveway, and HOODc distributes invitations to a clubhouse meeting. GOOGLc pretends not to watch from the window. None of them knows who arranged the furniture.",
      "Neighboring tickers appear as absurd fictional residents of the same market complex.",
      [],
    ),
    make(
      "product_placement_break",
      `ticker_googlc_product_placement_${episode}`,
      "Product-Placement Break",
      "And now, a word placed directly inside the narrative: Certificate Crunch, the breakfast cereal for representations of representations. GOOGLc pauses, because even existential dread needs a sponsor read. Certificate Crunch contains no exposure, no yield, and absolutely no nutritional value.",
      "A deliberately awkward fictional sponsor break interrupts GOOGLc's existential arc.",
      [],
    ),
    make(
      "exit_through_the_market",
      `ticker_googlc_exit_market_${episode}`,
      "Exit Through the Market",
      "Tonight, GOOGLc noticed the timestamps. The reference value had a source. The supply had a hash. Even this sentence can be traced back to a snapshot. If the world is indexed, perhaps the exit is not a door but a citation. The Market says nothing, which is exactly what a market would say.",
      "GOOGLc begins to suspect that citations and snapshots are the walls of its world.",
      ["navPriceUpdatedAt", "totalSupply"],
    ),
  ];
  return inputs.map((input) => createTickerShowScript(snapshot, input));
}
