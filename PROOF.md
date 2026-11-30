# Proof — What Was Proven, Where, How to Recheck

## Wave 3 technical facts

| Item | Wave 3 state |
| --- | --- |
| Compact compiler | `0.36.1` |
| Compact language | `0.28.0` |
| Compact runtime | `0.21.0` |
| midnight-js | `5.0.1` |
| Wallet SDK | `2.0.1` |
| proof-server | `9.0.2` |
| Network target | preprod, ledger 9 |
| Contracts | 3 |
| Exported circuits | 10 |

Preprod upgraded in place to ledger 9 on 2026-11-09. The previous ledger-8 /
midnight-js-4 deployment path failed at network-parameter deserialization;
the current repository contains the ledger-9 migration rather than hiding that
infrastructure change.

## Circuits

| Contract | Circuits |
| --- | --- |
| `ProofOfAttention.compact` | `submitAttentionProof`, `setAttentionThreshold`, `publicKey` |
| `RewardClearing.compact` | `createRewardPool`, `claimReward`, `publicKey` |
| `PreviewRightsThreshold.compact` | `recordSpend`, `proveQualification`, `setSpendThreshold`, `publicKey` |

## Verification performed before submission

| Suite | Result |
| --- | --- |
| `node --test contracts/test/*.test.mjs` | 18/18 passing |
| `pnpm --filter @slopstream/midnight typecheck` | passing |
| `pnpm --filter @slopstream/midnight build` | passing |
| `pnpm --filter @slopstream/verifier test` | 6/6 passing |
| `pnpm --filter @slopstream/api test` | 111/111 passing after building verifier |

## Live deployment evidence

`contracts/preprod/deployment.json` is the authoritative deployment record.
At the final documentation pass it still contained placeholders while the
ledger-9 wallet sync/deployment was in flight. That is intentionally explicit:
no fabricated addresses or transaction hashes are claimed.

If deployment completes after this file is written, the JSON should contain
real contract addresses and deployment transaction hashes, and `/verify` can
be used with a `midnight_<hex>` nullifier from a real receipt.

## Honest limits

- Backend clearing remains authoritative during the hackathon.
- On-chain records provide auditability/non-repudiation, not yet independent
  settlement.
- `BidClearing.compact` remains a sketch, not a hidden claim.
- Visitor-wallet writes are not yet funded end-user wallets.
- Not audited; preprod only.
