import type {
  TickerShowImageInput,
  TickerShowImageOutput,
} from "./tickerShowMedia.js";

export interface FalImageProviderConfig {
  apiKey: string;
  fetcher?: typeof fetch;
  endpoint?: string;
  maxProviderCalls: number;
}

interface FalImageFile {
  url?: string;
  content_type?: string;
}

interface FalImageResponse {
  images?: FalImageFile[];
}

export class FalNanoBananaProImageProvider {
  private readonly fetcher: typeof fetch;
  private readonly endpoint: string;
  private callsUsed = 0;

  constructor(private readonly config: FalImageProviderConfig) {
    this.fetcher = config.fetcher ?? fetch;
    this.endpoint = config.endpoint ?? "https://fal.run/fal-ai/nano-banana-pro";
  }

  get providerCallsUsed(): number {
    return this.callsUsed;
  }

  private spendCall(): void {
    if (this.callsUsed >= this.config.maxProviderCalls) {
      throw new Error(
        `fal image generation call budget exhausted (${this.config.maxProviderCalls} provider calls)`,
      );
    }
    this.callsUsed += 1;
  }

  async generateImage(
    input: TickerShowImageInput,
  ): Promise<TickerShowImageOutput> {
    this.spendCall();
    const response = await this.fetcher(this.endpoint, {
      method: "POST",
      headers: {
        authorization: `Key ${this.config.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        prompt: input.prompt,
        num_images: 1,
        aspect_ratio: "16:9",
        output_format: "png",
        resolution: "2K",
        limit_generations: true,
        enable_web_search: false,
      }),
      signal: AbortSignal.timeout(180_000),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(
        `fal image generation failed for ${input.script.id}: ${response.status} ${body.slice(0, 300)}`,
      );
    }
    const payload = (await response.json()) as FalImageResponse;
    const image = payload.images?.[0];
    if (!image?.url) {
      throw new Error(
        `fal image generation returned no image for ${input.script.id}`,
      );
    }
    const imageResponse = await this.fetcher(image.url, {
      signal: AbortSignal.timeout(60_000),
    });
    if (!imageResponse.ok) {
      throw new Error(
        `fal image download failed for ${input.script.id}: ${imageResponse.status}`,
      );
    }
    return {
      bytes: new Uint8Array(await imageResponse.arrayBuffer()),
    };
  }
}
