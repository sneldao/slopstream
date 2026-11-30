# Base StocksMaxxing Plan — The Ticker Show

> Working plan for the Base Builder Quest: Stocks Maxxing Season. Created
> 2026-11-30. Product vision lives in [../product/ticker-show.md](../product/ticker-show.md);
> this file owns the contest execution plan.

## Execution status: paused for Midnight Wave 3 deadline

As of **2026-11-30**, this Base track is deliberately paused until the
Midnight Buildathon Wave 3 submission window closes. The fal/Ticker Show
media pass is **not urgent**: do not add `FAL_KEY`, run paid generation, or
spend submission-critical attention on it today.

This pause does not change the Base thesis or deadline. StocksMaxxing is due
**Dec 12, 11:59 PM UTC**, while the Midnight submission is the immediate
hard deadline. The long-term architecture remains complementary:

- Base: public provenance for tokenized-stock reference inputs and community
  media distribution.
- Midnight: private attention proofs, reward clearing, spend-threshold
  proofs, and listener privacy.
- Slopstream: the shared broadcast/catalog/attention infrastructure.

When the Midnight submission is complete, resume this track from the already
persisted GOOGLc snapshot and five provenance-bound scripts. Any future fal
spend still requires fresh explicit approval in that conversation.

## Deadline and submission shape

Official quest page: <https://www.base.org/stocksmaxxing>  
Official rules: <https://www.base.org/stocksmaxxing/rules>

- Quest period: **Nov 5 → Dec 12, 2026**.
- Submission deadline: **Dec 12, 11:59 PM UTC**.
- Required public post: X post with a video demo (for example Loom), tagging
  `@buildonbase`.
- Required form: the official submission form linked from the quest page.
- Pre-existing code may be used when the entrant owns it, but the form must
  clearly describe what was built during the quest period.
- Testnet deployments are acceptable and are not judged less favorably.
- A project must meaningfully build on or integrate with Base.
- Projects enabling trading for US users are not eligible. Do not build a
  trading, execution, custody, advice, or yield product.

## Contest thesis

> **The Ticker Show is a synthetic reality channel where GOOGLc is the main
> character: market reference data becomes plot, product placement becomes
> programming, and viewers influence what happens next without surrendering
> their identity.**

Public pitch line once live:

> Google imagines personalized TV starring you. We built TV starring the ticker.

This is a media/community product around tokenized-stock culture, not a
financial interface. It uses Slopstream's existing generation, rotation,
challenge, receipt, and broadcast infrastructure as the reusable base.

## Track decision

Primary track: **Meme and Community Economies**.

Why:

- the core artifact is a community/media object around a tokenized equity;
- the creative hook is memetic and culturally legible;
- it does not require trading or custody;
- it can still demonstrate meaningful Base integration through reference-data
  ingress, provenance anchoring, and nonfinancial community coordination.

Do not force the project into **Programmable Stock Markets** unless we build a
real market primitive. Do not claim **Agentic Stock Finance** unless the agent
does economically meaningful research or treasury behavior beyond content
generation.

## Partner posture: Clanker target, token launch undecided

Recommended posture: **target Clanker as the amplification/distribution partner,
but do not make Clanker token launching a product dependency yet.**

Why Clanker is attractive:

- its audience is native to absurd financial memes;
- the partner messaging explicitly includes a stock-meme category;
- its stated support is amplification, launch assistance, and industry intros —
  the thing this project most lacks;
- The Ticker Show is easier for that audience to understand than a sober
  tokenized-equity dashboard.

Why not unconditional:

- Clanker is primarily a token launchpad, and partner support may expect a
  token launch even though the main Base track says launching a token is
  optional;
- a token tied to GOOGLc, attention rewards, yield, revenue, or stock exposure
  is explicitly out of bounds for this project;
- launching even a “community” token can make the artifact look like a
  speculative memecoin rather than media infrastructure.

Decision gate before any token launch:

1. confirm with the Clanker partner group whether a Clanker-launched token is
   required for partner-prize eligibility;
2. if yes, decide explicitly whether the benefit is worth the distraction;
3. any token must be non-custodial, non-yield, non-stock-backed, and unrelated
   to attention payouts or investment returns;
4. no launch happens merely to satisfy the contest without user approval.

Fallback partners if Clanker requires a token we do not want:

- **Stonks Exchange** — strongest thematic stock-community fit and largest
  partner reward, but likely expects deeper stock-market alignment;
- **BaseStonk** — tokenized-stock-specific, potentially useful API/agent access;
- **Feel.cash** — concept/lore support may fit the creative angle.

The build should remain partner-portable until the partner requirement is
confirmed.

## What counts as new work during the quest

Reused pre-existing work to disclose:

- Slopstream stream/orchestrator/API surfaces;
- evergreen catalog and rotation concepts;
- generation provider interfaces and asset pipeline;
- attention challenge/proof architecture;
- `/air/*` machine-readable broadcast ideas;
- Midnight privacy/proof work as background infrastructure, if referenced.

New quest-period work:

- tokenized-stock reference-data ingress for GOOGLc;
- ticker-specific narrative schema and generated scripts;
- provenance manifests binding generated media to source-data snapshots;
- The Ticker Show catalog entries and channel view;
- Base provenance/curation integration;
- demo video, public post, and submission form.

## Scope ladder

### P0 — prove the voice and data spine

Must be small enough to finish immediately.

1. Fetch and normalize the public GOOGLc tokenized-stock record.
2. Persist a timestamped source-data snapshot.
3. Generate or hand-write 3–5 scripts in recurring formats:
   - Morning Market Weather;
   - The Certificate's Inner Monologue;
   - Neighborhood Tickers;
   - Product-Placement Break;
   - Exit Through the Market teaser.
4. Produce a static storyboard/animatic or low-cost media pack.
5. Include visible disclosures: unofficial AI-generated parody/commentary;
   not financial advice; reference data may be stale.

### P1 — make it Slopstream infrastructure

1. Convert scripts into evergreen catalog entries using the existing catalog
   shape and media validation.
2. Add a channel definition for `googlc-main` rather than hardcoding one-off
   demo state.
3. Attach a provenance manifest to every segment:
   - source-data hash and timestamps;
   - generation inputs/model versions;
   - media/transcript/challenge hashes;
   - airing slot.
4. Air entries through the existing rotation/challenge machinery.
5. Expose structured machine-readable channel state through `/air/*` or a thin
   channel endpoint.

### P2 — meaningful Base integration

At least one of these should ship before submission:

1. anchor segment/provenance manifest hashes on Base Sepolia or Base;
2. read token metadata/contract state directly from Base rather than only the
   Coinbase HTTP API;
3. implement nonfinancial plot voting backed by wallet signatures or Base
   attestations;
4. publish an independently checkable provenance verification page.

Preferred minimum: **Base Sepolia provenance anchoring + public verification
page**. Testnet is acceptable under the rules and avoids making the demo depend
on mainnet spend.

### P3 — stretch, only if P0–P2 are stable

- more tickers or a channel factory;
- community plot voting UI;
- Clanker-specific launch/amplification integration;
- partner airtime submissions;
- self-hosted generation cost benchmark on Vast;
- additional video fidelity.

## Current P0 artifact state

First data-spine artifacts were captured on 2026-11-30:

- persisted source snapshot:
  `ticker-show/snapshots/googlc/20261130T013827510Z_d6831ce2e87f.json`
- snapshot hash:
  `d6831ce2e87f129eb19814b78ee952a3b17b876db53d535cec3fa212ffd0118c`
- five script artifacts under `ticker-show/scripts/`, one for each P0 format;
  every script embeds `sourceSnapshotHash`, the exact factual-input subset used,
  spoken disclosures, machine-readable disclosures, and its own `scriptHash`.

Regeneration/verification command from the repo root:

```sh
pnpm --filter @slopstream/orchestrator ticker-show:capture-p0 -- \
  --snapshot-file ../../ticker-show/snapshots/googlc/20261130T013827510Z_d6831ce2e87f.json \
  --created-at 2026-11-30T01:38:27.517Z
```

With the same snapshot and creation timestamp the command is idempotent: it
validates the existing files and reports `written: false` rather than replacing
them. A fresh live capture can omit `--snapshot-file` and `--created-at`, but
new episodes should then be reviewed before use.

These are script/provenance artifacts only. No audio, image, video, catalog
entry, or onchain anchor has been generated yet.

## P0 media cost estimate (2026-11-30)

The five checked-in scripts total **1,774 characters** and roughly 116 spoken
seconds across target durations of 20–27 seconds each.

### Existing ElevenLabs route

Historical workspace analytics for the exact configured image model
(`gemini-3-pro-image`, 2K) show:

- **1,218 credits per 2K image**;
- approximately **$0.201 per image** in dollar-equivalent usage;
- five images: approximately **6,090 credits / $1.00**.

TTS using `eleven_flash_v2_5` through the API:

- 1,774 characters at the published Flash API rate of 0.5 credits/character:
  approximately **887 credits**;
- published list-price equivalent: approximately **$0.071**;
- observed workspace credit conversion makes a conservative dollar range closer
  to **$0.07–0.15**.

Estimated first-pass total: **about 6,977 credits / $1.08–1.15** before
retries. One full extra image retry per segment would add another **6,090
credits / about $1.00**. The API-reported workspace posture at check time was
`payg`, active, with **9,588 credits remaining** and usage-based overage
disabled; treat that as approximate until the first generation response proves
what the workspace actually deducts.

Runtime expectation: 6–12 minutes if run sequentially, mostly image polling;
implementation is the shorter path because the repo already uses the
ElevenLabs SDK, voice id, asset publishing path, and the exact image model.

### fal.ai route

A cheaper but unintegrated route:

- xAI TTS: about **$0.027** for 1,774 characters;
- MiniMax Speech Turbo: about **$0.106**;
- Z-Image Turbo at roughly 2MP per 16:9 image: about **$0.01/image**, or
  **$0.05** for five;
- Nano Banana Pro: **$0.15/image**, or **$0.75** for five.

A low-cost fal bundle could be under **$0.10–0.20**, while a Nano Banana Pro
bundle is roughly **$0.78–0.86**. However, the repo currently has no fal
provider integration, no `FAL_KEY` in the generator environment, and no proven
voice/image prompt path. Saving about a dollar is not worth extra integration
risk for the first pass unless ElevenLabs credits or image access fail.

### Recommendation

Use **audio+image through the existing ElevenLabs route** for the first five
P0 segments, with a hard cap of one generation per script and manual review
before any retry. Do not start with video. Use fal later as a cost/quality
comparison if the channel proves out.

### Execution update: ElevenLabs image access blocker

The first paid generation attempt confirmed that ElevenLabs TTS works with the
configured voice, but the workspace cannot call the ElevenLabs Image API:
`402 paid_plan_required` — the endpoint requires a Pro plan or above. One
Morning Market Weather MP3 was generated before the image call failed closed;
its bytes are preserved in the content-addressed evergreen media store and
bound through `ticker-show/media-cache/` so the next run does not need to
repeat that TTS call.

The revised first-pass route is therefore:

- ElevenLabs `eleven_flash_v2_5` for the fixed scripts;
- fal `fal-ai/nano-banana-pro` for the five 16:9 2K PNG stills;
- one provider call per segment per stage, no automatic retries.

At fal's published Nano Banana Pro price of approximately **$0.15/image**, the
five images should cost about **$0.75**. Including all TTS, the complete pass
is roughly **$0.82–0.90**; because the first TTS artifact is cached, the
marginal cost of the remaining pass should be closer to **$0.80** plus any
provider rounding. The fal key is not currently present in the repo environment
and must be supplied as `FAL_KEY` before execution.

Execution command after the key is present in the shell or
`apps/generator/.env`:

```sh
pnpm --filter @slopstream/orchestrator ticker-show:generate-p0-media --   --execute --image-provider fal
```

## Build sequence

### Days 0–1 — data spine and scripts

- implement tokenized-stock client + normalization + tests;
- snapshot GOOGLc;
- write first scripts and review them for factual/IP boundaries;
- decide exact visual/audio generation route.

### Days 2–3 — catalog integration

- define channel metadata;
- produce or mint catalog entries;
- validate media hashes;
- prove rotation/challenges work locally.

### Days 4–5 — provenance + public demo surface

- manifest schema;
- verification view;
- Base Sepolia anchoring if feasible;
- deployment path.

### Days 6–7 — contest polish

- stable public URL;
- end-to-end demo path;
- partner feedback;
- cost/performance guardrails.

### Days 8–9 — video and narrative

- record the demo;
- tighten the one-minute hook;
- publish build-in-public updates;
- prepare reuse disclosure.

### Days 10–11 — submit early

- final public X post with video and `@buildonbase`;
- official form;
- verify links and commit hash;
- leave Dec 12 as buffer only.

## Demo arc

Target: 90–150 seconds.

1. **Cold open:** “Google imagines personalized TV starring you. This is TV
   starring the ticker.”
2. Show GOOGLc as a character in The Ticker Show.
3. Show one data-driven segment and its source-data timestamp.
4. Show provenance manifest/hash and explain that the media is bound to the
   inputs that shaped it.
5. Show a viewer challenge or aggregate attention receipt.
6. Show the next narrative direction influenced by attention/community input.
7. Close with the generalizable claim: machine-readable objects become media
   channels; Slopstream is the programmable broadcast layer.

## Non-negotiable boundaries

- no trading, execution, custody, issuance, redemption, or portfolio management;
- no US-facing trading enablement;
- no investment advice, recommendations, price targets, or performance claims;
- no attention rewards paid in tokenized stocks or securities;
- no implication that watching produces investment yield;
- no token launch without explicit user approval;
- no use of Truman Show footage, music, dialogue, logos, or protected assets;
- no implied affiliation with Alphabet, Google, Coinbase, Base, Clanker, or
  Paramount;
- no fabricated factual claims about real companies or people;
- label output as unofficial AI-generated parody/commentary and not financial
  advice.

## Success criteria

A valid submission is not enough. The artifact should make the larger vision
obvious in one minute:

> machine-readable objects are becoming media characters, and Slopstream is
> the network that broadcasts, verifies, and monetizes those channels.

Minimum successful outcome by Dec 12:

- public demo video;
- working channel/catalog slice;
- visible GOOGLc reference-data dependency;
- provenance manifest;
- at least one credible Base integration beyond a decorative mention;
- honest reuse disclosure;
- no compliance-overhanging token or trading feature.

## Open decisions

1. Does Clanker require a launched token for partner-prize eligibility?
2. Do we anchor provenance on Base Sepolia or use direct contract reads only?
3. Which generation route produces the first media pack: existing ElevenLabs
   pipeline, fal, local/open models, or hand-assembled animatic?
4. Is the first public artifact a full stream channel or a thin `/ticker`
   view over the same catalog?
5. What is the exact public name: `The Ticker Show`, `GOOGLc: The Ticker Show`,
   or another name with lower trademark collision risk?
