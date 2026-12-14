# The Ticker Show — Vertical Channel Wedge

> Conceived 2026-11-30. Product vision and vertical memo, not committed build
> scope. The long-term frame lives in [overview.md](overview.md); build phasing
> lives in [roadmap.md](../technical/roadmap.md).

## One-line pitch

**The Ticker Show is an AI-generated reality channel where GOOGLc is the main
character: market reference data becomes plot, product placement becomes
programming, viewers influence what happens next, and attention is verified
without revealing who watched.**

Public pitch once the first channel is live:

> Google imagines personalized TV starring you. We built TV starring the ticker.

## Strategic role

The Ticker Show is a vertical proof of the broader Slopstream thesis:

> Generation is becoming abundant. The valuable layer is the system that
> schedules, distributes, verifies, and monetizes synthetic media.

A single tokenized stock is a good first vertical because it is already a
persistent, machine-readable media object. It has public metadata, a supply,
reference values, corporate actions, a community, and a continuous stream of
events. The project does not need to invent a fictional world from nothing;
the market supplies the writers' room.

The meme is the demo. The infrastructure is the product:

```text
machine-readable object
        ↓
continuous generated interpretation
        ↓
scheduled broadcast / rotation
        ↓
privacy-preserving attention signal
        ↓
community-influenced future programming
        ↓
sponsorship and machine-readable media economics
```

If this works for GOOGLc, the same channel machinery generalizes to other
tickers, product ecosystems, protocols, creators, games, and eventually
user-controlled personal channels.

## The Google inversion

Google's published patent application for “My Channel” describes a system
that would use viewing history, demographics, context, photos, videos, and a
synthesized voice to generate personalized programming around the viewer. It
is a patent application, not a launched product; reporting indicates the
application has been rejected and may still be amended or appealed. Treat it
as a market signal, not as evidence that the product exists or that the exact
implementation is free to copy.

The important signal is that personalization is moving from **recommending
existing media** to **generating the channel itself**.

Slopstream should not copy the surveillance-heavy version. The inversion is:

| Google-shaped personalization                        | Slopstream-shaped inversion                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| infer the viewer from watch history and demographics | explicit viewer/community inputs                                               |
| clone the viewer's likeness and voice                | cast the asset or community object as the protagonist                          |
| hide personalization logic inside the platform       | publish provenance and source inputs                                           |
| measure the viewer through platform surveillance     | prove attention without revealing identity                                     |
| insert ads into personalized programming             | make sponsorship/product placement explicit, strange, and economically legible |

The line to remember:

> **The viewer is not Truman. The asset is Truman.**

## The reality-show mapping

The Truman Show is the creative reference because it combines continuous
observation, an artificial world, hidden production systems, and product
placement. Use the mapping as a brief; do not use the film's assets, footage,
music, dialogue, or title as the public product identity.

| Reality-show element      | The Ticker Show                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Truman                    | GOOGLc, the tokenized certificate                                                                         |
| Seahaven                  | Base and the onchain market environment                                                                   |
| the audience              | the tokenized-stock and crypto-native community                                                           |
| hidden producers/director | NAV feeds, market makers, authorized participants, corporate actions, algorithms, and “The Market”        |
| Truman's life events      | reference-data movement, supply changes, multiplier adjustments, corporate actions, community events      |
| awkward product placement | deliberately artificial Slopstream sponsor breaks                                                         |
| Truman suspects the truth | the token realizes it is not Alphabet itself, but a certificate representing economic exposure to a share |

The existential joke is precise: the token is already a synthetic
representation of another financial object. Making it a media character is a
second layer of representation. The form matches the asset.

## Creative grammar

**Reality supplies the numbers; fiction supplies the psychology.**

Factual inputs may come from public tokenized-stock metadata, timestamps,
supply, multipliers, NAV/reference values, prospectuses, and corporate-action
records. Fictional treatment may give the token a voice, inner monologue,
neighbors, anxieties, and genre. Do not invent factual claims about Alphabet,
Coinbase, Base, executives, products, or financial condition.

Recurring segment types:

- **Morning Market Weather** — the token wakes up under today's market conditions.
- **The Certificate's Inner Monologue** — GOOGLc wonders whether it is a stock, token, meme, certificate, or television character.
- **Neighborhood Tickers** — other tokenized stocks appear as neighbors with exaggerated personalities.
- **Corporate Action Episode** — a multiplier or corporate action becomes a surreal life event.
- **The Director Speaks** — “The Market” changes the environment without explanation.
- **Product-Placement Break** — intentionally awkward generated advertising in the Slopstream tradition.
- **Audience Challenge** — the existing attention engine asks what just happened.
- **Exit Through the Market** — a longer arc in which the token starts to understand its own representational nature.

The existing Continuum format rotation is an asset here: documentary, news,
sports desk, infomercial, late-night radio, hype drop, and cinematic anthem can
all become treatments of the same underlying market state.

## Why GOOGLc specifically

GOOGLc is a strong first subject because the Google/”My Channel” reference is
directly legible: the company associated with the personalized-channel patent
application becomes the first tokenized stock with a generated channel of its
own. The joke is compact enough to explain in one line.

As of 2026-11-30, the public Base/Coinbase tokenized-stocks API exposes a
`GOOGLc` record for Alphabet Inc. with token metadata, supply, multiplier,
icon, description, and NAV/reference data. That makes the vertical concrete
without needing private market data or trading access.

## Base integration boundary

The integration must be meaningful, but it must not turn the project into a
trading product.

Appropriate uses:

- read tokenized-stock metadata, supply, multipliers, NAV/reference values,
  prospectus links, and corporate actions;
- use timestamped reference-data changes as episode triggers;
- anchor episode/segment manifest hashes on Base;
- anchor source-data snapshot hashes so viewers can verify what market state
  shaped a segment;
- use Base-backed attestations or nonfinancial voting for community plot
  direction;
- expose machine-readable structured metadata for agents.

Not appropriate for this wedge:

- trading, execution, custody, issuance, redemption, or portfolio management;
- enabling trading for US users;
- investment advice, recommendations, price targets, or performance claims;
- token-gating that requires holding a tokenized security;
- attention rewards paid in tokenized stocks or any implication that watching
  produces investment yield;
- treating NAV/reference data as a live executable price.

The safest product frame is **media, education, parody, and community
infrastructure around tokenized stock culture** — not a financial interface.

## Provenance model

Every generated segment should carry a manifest:

```text
segment id
channel id (googlc-main)
airing slot id
created_at
source-data snapshot hash
source-data timestamps
generation inputs / prompt lineage
model and pipeline versions
media content hashes
transcript hash
challenge-set hash
public disclosures
```

P1 can store this manifest in the catalog. The stronger version anchors a
manifest hash on Base. That makes a useful claim possible:

> This synthetic episode was generated from this publicly inspectable market
> state at this time, and the aired media has not changed since.

Provenance does not make the content true. It makes the generation conditions
inspectable. That distinction must stay explicit.

## Attention and community loop

The product loop should be:

```text
market/reference data event
        ↓
generated narrative beat
        ↓
aired segment
        ↓
optional attention challenge
        ↓
aggregate/private attention receipt
        ↓
community response or plot vote
        ↓
future programming weight
```

Attention data remains aggregate by default. A viewer can prove they watched
without becoming the object of surveillance. Community voting, if added,
should concern nonfinancial creative direction — genre, recurring characters,
episode arcs — not investment decisions.

## Rights, parody, and disclosure

This project sits close to several sensitive boundaries. The rules are part
of the product design:

- Do not use Truman Show footage, stills, music, logos, or substantial dialogue.
- Do not use Google/Alphabet branding in a way that implies affiliation or endorsement.
- Label every segment as unofficial AI-generated parody/commentary.
- Include “not financial advice” where market data is shown.
- Do not fabricate facts about real companies or people.
- Keep fictional elements obviously fictional.
- Maintain takedown and correction paths from the first public pilot.
- Treat review labor as a real cost even when generation is cheap.

A safe public name is **The Ticker Show** or **GOOGLc: The Ticker Show** with
clear disclaimers. “Truman” can remain internal creative shorthand.

## Milestone slices

### P0 — Static proof of voice

- one fixed GOOGLc reference-data snapshot;
- three to five generated segments;
- one product-placement break;
- local transcript/challenge metadata;
- clearly labeled parody/not-financial-advice copy.

Goal: prove the creative voice is funny and legible.

### P1 — Data-driven vertical catalog

- recurring job reads public tokenized-stock reference data;
- segment manifests record source snapshots;
- generated entries use the existing evergreen catalog shape;
- rotation and attention challenges reuse the current stream machinery;
- no separate microsite unless it is a thin channel view over the same catalog.

Goal: prove this is Slopstream infrastructure, not a one-off meme video.

### P2 — Verifiable provenance and community direction

- anchor manifest hashes on Base;
- publish a verify view for segment provenance;
- collect nonfinancial community plot votes;
- expose structured channel state through `/air/*`-style machine-readable APIs.

Goal: prove the verified-media loop, not merely the joke.

### P3 — Channel factory

- abstract GOOGLc-specific configuration into a channel definition;
- support additional tickers or communities;
- define per-channel data ingress, voice, disclosure, moderation, and provenance policy;
- let partner communities operate channels under human review.

Goal: turn the vertical demo into the first instance of the programmable
broadcast network.

## Failure modes

- **Too thin:** one joke video with no reusable infrastructure. Mitigate by
  requiring catalog/rotation/provenance integration in P1.
- **Too broad:** a general stock-media platform before one channel is funny.
  Mitigate by making GOOGLc excellent first.
- **Too financial:** perceived as trading or investment promotion. Mitigate
  with no execution, no advice, no yield, and timestamped reference data only.
- **Too invasive:** drifting toward viewer likeness or behavioral profiling.
  Mitigate with explicit inputs and private attention proofs.
- **Too IP-heavy:** looking like unauthorized Google or Truman Show fanfic.
  Mitigate by using the tropes, not the protected assets.
- **Too cruel:** fictionalizing a real company in a misleading way. Mitigate
  with factual-data boundaries and obvious parody framing.

## Decision rule

Pursue The Ticker Show when it can be built as a narrow vertical instance of
the existing Slopstream machinery. Do not pursue it as a detached microsite or
as a trading product. The test is whether a viewer can understand the larger
vision from one minute of the artifact:

> machine-readable objects are becoming media characters, and Slopstream is
> the network that broadcasts, verifies, and monetizes those channels.
