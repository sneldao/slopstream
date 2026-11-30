# Slopstream — Wave 3 Submission Pack

> Privacy-first attention settlement for a live AI-generated ad stream.
> **Stripe moves dollars. Midnight proves facts.**

## Frozen judging reference

Use the `wave3-midnight-final` tag for this Wave 3 review:
<https://github.com/sneldao/slopstream/tree/wave3-midnight-final>. The static
`wave3-midnight-judging` branch points at the same state. `main` may continue
moving after the deadline; the frozen reference is the judgeable Midnight
submission.

## The privacy thesis

Slopstream proves an ad slot met a verified-attention threshold **without
revealing who watched, what they answered, or building a profiling database**.
Brands cannot see viewers, viewers cannot be linked across segments, and rival
brands cannot see exact spend. The unusual demo surface is an infinite
AI-generated ad stream; the product underneath is verified attention with
programmable privacy.

## Wave 2 → Wave 3 progress

| Area              | Wave 2 submission             | Wave 3 submission                                                    |
| ----------------- | ----------------------------- | -------------------------------------------------------------------- |
| Contracts         | 1 (`ProofOfAttention`)        | 3 (`ProofOfAttention`, `RewardClearing`, `PreviewRightsThreshold`)   |
| Exported circuits | 3                             | 10                                                                   |
| Caller gating     | documented hole               | verifier-key/owner gating in circuits                                |
| Verification      | receipt label only            | tx hash threaded end-to-end plus `/verify` independent-check surface |
| Tests             | app suites                    | app suites plus zero-install circuit mirrors                         |
| Network           | midnight-js 4 / ledger 8      | **midnight-js 5 / Wallet SDK 2 / ledger 9 migration**                |
| Toolchain         | Compact 0.31.1, language 0.23 | **Compact 0.36.1, language 0.28, runtime 0.21**                      |
| Proof server      | 8.1.3                         | **9.0.2**                                                            |

The ledger-9 migration is meaningful Wave 3 work, not a version bump for its
own sake: preprod upgraded in place to ledger 9 on 2026-11-09, so the previous
deployment path could no longer deserialize network parameters or transact.
This submission includes the migrated contracts, managed artifacts, provider
configuration, private-state access pattern, and deployment wiring.

## Compact contracts and circuits

- **ProofOfAttention** — `submitAttentionProof` (verifier-key gated,
  4-deep nullifier replay window, verified count and threshold status),
  `setAttentionThreshold`, `publicKey`.
- **RewardClearing** — `createRewardPool`, `claimReward` (per-claim nullifier),
  `publicKey`.
- **PreviewRightsThreshold** — `recordSpend` (commits private spend),
  `proveQualification` (reveals only the boolean), `setSpendThreshold`,
  `publicKey`.

## How judges can verify

Start with [`JUDGES.md`](JUDGES.md). The shortest offline path is:

```bash
node --test contracts/test/*.test.mjs      # 18/18 passing
pnpm --filter @slopstream/shared build
pnpm --filter @slopstream/verifier build
pnpm --filter @slopstream/verifier test    # 6/6 passing
pnpm --filter @slopstream/api test         # verifier integration included
```

The committed managed artifacts under `packages/midnight/contract/src/managed/`
were produced with Compact `0.36.1`, language `0.28.0`, runtime `0.21.0`.
The contracts themselves are in `contracts/src/` and declare
`pragma language_version 0.28;`.

## Deployment status at submission

Ledger-9 preprod deployment is complete. `contracts/preprod/deployment.json`
is the authoritative record and contains all three contract addresses and
deployment transaction ids:

- `ProofOfAttention` — `6deba7642eb0ce2fc46c0948c13825ffdd175eac71ee61d13321d93ccc198fc2`
- `RewardClearing` — `7ea8e4e2549fc3b4cc95833affd7b83d135d8a66a5781d390d1eb394ef44c2af`
- `PreviewRightsThreshold` — `a0ca6b795bf31eac4ef3586533ef99d2a1cbd55672bac3c2b8a2dc1493b1d9db`

The public `/verify` surface is prefilled with the deployed
`ProofOfAttention` contract and exposes the committed deployment evidence,
so judges do not need to copy contract identifiers out of the repository.
All three Compact contracts compile successfully, their artifacts are
committed, circuit-mirror tests pass, and the verifier/application integration
is testable locally.

## Honest limits

- Backend ledger remains authoritative for clearing during the hackathon;
  on-chain records are corroborating evidence and non-repudiation.
- `BidClearing.compact` is still a sketch; the auction engine lives in
  `apps/api`.
- Listener wallets are not yet Dust-funded end-user wallets; deployment and
  proof submission run from the service wallet.
- Not audited. Preprod, not mainnet.

## Roadmap

Next: record live nullifier/tx-hash evidence in `/verify`, move bid clearing
on-chain, and run a small pilot with one live brand and ten listeners.

License: Apache-2.0. Repository topic: `midnightntwrk`.
