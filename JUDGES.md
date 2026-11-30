# Judges — Verify Slopstream in 5 Minutes

> Use the frozen `wave3-midnight-final` tag:
> <https://github.com/sneldao/slopstream/tree/wave3-midnight-final>. The static
> `wave3-midnight-judging` branch points at the same submission state. `main`
> may move after the deadline. Compile/tests require no wallet. Live preprod
> reads require only the public indexer configuration described in
> `packages/midnight/src/env.ts`.

## 1. Pin the frozen reference

```bash
git fetch origin tag wave3-midnight-final
git checkout wave3-midnight-final
git rev-parse HEAD
```

## 2. Inspect or recompile the Compact contracts

Current toolchain: **compactc 0.36.1 / Compact language 0.28 / runtime 0.21**.

```bash
compactc --version
compactc contracts/src/ProofOfAttention.compact /tmp/proofofattention
compactc contracts/src/RewardClearing.compact /tmp/rewardclearing
compactc contracts/src/PreviewRightsThreshold.compact /tmp/previewrights
```

Expected: compiler `0.36.1`, language `0.28.0`, runtime `0.21.0` in each
`compiler/contract-info.json`. Precompiled managed artifacts are committed at
`packages/midnight/contract/src/managed/` so judges do not need the compiler
just to inspect or run the TypeScript integration.

## 3. Run the zero-install circuit-mirror tests

```bash
node --test contracts/test/*.test.mjs
```

Expected at submission: **18/18 passing**. These tests mirror the domain tags,
revert strings, replay-window behavior, threshold flips, and refusal codes.

## 4. Run the app-level verifier path

```bash
pnpm install --frozen-lockfile
pnpm --filter @slopstream/shared build
pnpm --filter @slopstream/verifier build
pnpm --filter @slopstream/verifier test
pnpm --filter @slopstream/api test
```

The verifier must be built before the API integration test because the API
imports `@slopstream/verifier/server` as a workspace package export.

## 5. Inspect the privacy design

- `contracts/src/ProofOfAttention.compact` — attention proof, nullifier replay
  window, verifier-key gate.
- `contracts/src/RewardClearing.compact` — reward pool and exactly-once claim
  nullifier.
- `contracts/src/PreviewRightsThreshold.compact` — spend commitment and
  boolean threshold proof.
- `apps/web/app/verify/page.tsx` — independent verification surface.
- `apps/verifier/src/midnightVerifier.ts` — structural checks first, then
  on-chain proof recording; listener secrets do not leave the verifier process.

## 6. Deployment evidence

Check `contracts/preprod/deployment.json`. It contains completed live
ledger-9 evidence: all three contract addresses and deployment transaction
ids for `ProofOfAttention`, `RewardClearing`, and `PreviewRightsThreshold`.
The public `/verify` page is prefilled with the deployed `ProofOfAttention`
contract and links back to that committed record. The ledger-9 migration and
deployment wiring are judgeable in `packages/midnight/src/`, and the
deployment command is:

```bash
pnpm --filter @slopstream/midnight deploy:all
```

The command requires a funded preprod wallet seed, Blockfrost configuration,
and proof-server `9.0.2`; it is not expected to run in a judge's zero-config
offline review.
