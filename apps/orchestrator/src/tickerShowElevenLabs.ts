import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

import {
  TICKER_SHOW_IMAGE_ASPECT_RATIO,
  TICKER_SHOW_IMAGE_MODEL,
  TICKER_SHOW_IMAGE_RESOLUTION,
  TICKER_SHOW_TTS_OUTPUT_FORMAT,
  type TickerShowImageInput,
  type TickerShowImageOutput,
  type TickerShowMediaProvider,
  type TickerShowSpeechInput,
} from "./tickerShowMedia.js";

const IMAGE_POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS_IMAGE = 60;

export interface ElevenLabsTickerShowMediaProviderConfig {
  apiKey: string;
  maxProviderCalls: number;
  fetcher?: typeof fetch;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class ElevenLabsTickerShowMediaProvider implements TickerShowMediaProvider {
  private readonly client: ElevenLabsClient;
  private readonly fetcher: typeof fetch;
  private callsUsed = 0;

  constructor(
    private readonly config: ElevenLabsTickerShowMediaProviderConfig,
  ) {
    this.client = new ElevenLabsClient({ apiKey: config.apiKey });
    this.fetcher = config.fetcher ?? fetch;
  }

  get providerCallsUsed(): number {
    return this.callsUsed;
  }

  private spendCall(): void {
    if (this.callsUsed >= this.config.maxProviderCalls) {
      throw new Error(
        `Ticker Show media generation call budget exhausted (${this.config.maxProviderCalls} provider calls)`,
      );
    }
    this.callsUsed += 1;
  }

  async synthesizeSpeech(input: TickerShowSpeechInput): Promise<Uint8Array> {
    this.spendCall();
    const audioStream = await this.client.textToSpeech.convert(input.voiceId, {
      text: input.script.script,
      modelId: input.modelId,
      outputFormat: TICKER_SHOW_TTS_OUTPUT_FORMAT,
    });
    const response = new Response(audioStream);
    return new Uint8Array(await response.arrayBuffer());
  }

  async generateImage(
    input: TickerShowImageInput,
  ): Promise<TickerShowImageOutput> {
    this.spendCall();
    const generation = await this.client.flows.image.create({
      modelId: TICKER_SHOW_IMAGE_MODEL,
      prompt: input.prompt,
      aspectRatio: TICKER_SHOW_IMAGE_ASPECT_RATIO,
      resolution: TICKER_SHOW_IMAGE_RESOLUTION,
    });

    let result = await this.client.flows.image.get(generation.id);
    for (let i = 0; i < MAX_POLL_ATTEMPTS_IMAGE; i++) {
      if (result.status === "completed") break;
      if (result.status === "failed") {
        throw new Error(
          `image generation failed for ${input.script.id}: ${result.failureReason ?? "unknown"}`,
        );
      }
      await delay(IMAGE_POLL_INTERVAL_MS);
      result = await this.client.flows.image.get(generation.id);
    }
    if (result.status !== "completed" || !result.contentUrl) {
      throw new Error(`image generation timed out for ${input.script.id}`);
    }
    const imageResponse = await this.fetcher(result.contentUrl);
    if (!imageResponse.ok) {
      throw new Error(
        `image download failed for ${input.script.id}: ${imageResponse.status}`,
      );
    }
    return {
      bytes: new Uint8Array(await imageResponse.arrayBuffer()),
      generationId: generation.id,
    };
  }
}
