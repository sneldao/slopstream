import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getWalletSeed, logger } from "./bootstrap.js";
import {
  buildSlopstreamStack,
  ProofOfAttentionApi,
  RewardClearingApi,
  PreviewRightsApi,
} from "../src/index.js";
import { ensureFundsAndDust } from "../src/wallet.js";

// Wave 3 deploy: all three contracts from one funded wallet, then write the
// deployment record the verifier, /verify page, and judges all read.

const walletSeedFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  ".wallet-seed",
);
const deploymentFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "contracts",
  "preprod",
  "deployment.json",
);

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const logProviderCause = (err: unknown): string => {
  const cause = (err as { cause?: unknown })?.cause;
  if (cause instanceof Error) return ` cause=${cause.name}: ${cause.message}`;
  return cause ? ` cause=${String(cause)}` : "";
};

const run = async (): Promise<void> => {
  const hasSeed = !!process.env.MIDNIGHT_WALLET_SEED;
  let seed: string;
  if (hasSeed) {
    seed = getWalletSeed();
  } else {
    seed = randomBytes(32).toString("hex");
    process.env.MIDNIGHT_WALLET_SEED = seed;
    await writeFile(walletSeedFile, `${seed}\n`, { mode: 0o600 });
    logger.warn(
      `No MIDNIGHT_WALLET_SEED set — generated a fresh seed at ${walletSeedFile} (gitignored, mode 0600). Back it up: it is the only copy of the deployer wallet.`,
    );
  }

  const stack = await buildSlopstreamStack(seed, logger);
  try {
    // Wallet SDK 2 / ledger 9: the same funded preprod wallet is synced across
    // the in-place fork; register UTXOs only if no dust is visible after sync.
    await ensureFundsAndDust(stack.walletProvider, logger);

    // Join when an address env var is set (idempotent re-runs), else deploy.
    const poaAddress = process.env.PROOF_OF_ATTENTION_CONTRACT_ADDRESS;
    const poaProviders = stack.providersFor("proofofattention");
    const deployWithSettlingRetry = async <T>(
      label: string,
      deploy: () => Promise<T>,
    ): Promise<T> => {
      // Back-to-back deployments can otherwise try to balance the next contract
      // before the wallet has observed the change/DUST effects of the previous
      // deployment transaction. Retry only the pre-submission balancing failure.
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          return await deploy();
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          if (!message.includes("balanceTx rejected") || attempt === 3)
            throw err;
          logger.warn(
            `${label}: balanceTx rejected before submission${logProviderCause(err)}; waiting 90s for wallet state to settle (attempt ${attempt}/3).`,
          );
          await sleep(90_000);
        }
      }
      throw new Error("unreachable");
    };

    const poa = poaAddress
      ? await ProofOfAttentionApi.join(poaProviders, poaAddress, logger)
      : await deployWithSettlingRetry("ProofOfAttention", () =>
          ProofOfAttentionApi.deploy(poaProviders, logger),
        );
    logger.info(`ProofOfAttention: ${poa.deployedContractAddress}`);
    logger.info("Waiting 45s before the next deployment transaction...");
    await sleep(45_000);

    const rcAddress = process.env.REWARD_CLEARING_CONTRACT_ADDRESS;
    const rcProviders = stack.providersFor("rewardclearing");
    const rc = rcAddress
      ? await RewardClearingApi.join(rcProviders, rcAddress, logger)
      : await deployWithSettlingRetry("RewardClearing", () =>
          RewardClearingApi.deploy(rcProviders, logger),
        );
    logger.info(`RewardClearing: ${rc.deployedContractAddress}`);
    logger.info("Waiting 45s before the next deployment transaction...");
    await sleep(45_000);

    const prtAddress = process.env.PREVIEW_RIGHTS_CONTRACT_ADDRESS;
    const prtProviders = stack.providersFor("previewrightsthreshold");
    const prt = prtAddress
      ? await PreviewRightsApi.join(prtProviders, prtAddress, logger)
      : await deployWithSettlingRetry("PreviewRightsThreshold", () =>
          PreviewRightsApi.deploy(prtProviders, logger),
        );
    logger.info(`PreviewRightsThreshold: ${prt.deployedContractAddress}`);

    const deployment = {
      network: "midnight-preprod",
      toolchain: { compact: "0.36.1", language: "0.28" },
      deployedAt: new Date().toISOString(),
      contracts: {
        ProofOfAttention: {
          address: poa.deployedContractAddress,
          deployTx: poa.deployedContract.deployTxData.public.txId,
          circuits: [
            "submitAttentionProof",
            "setAttentionThreshold",
            "publicKey",
          ],
        },
        RewardClearing: {
          address: rc.deployedContractAddress,
          deployTx: rc.deployedContract.deployTxData.public.txId,
          circuits: ["createRewardPool", "claimReward", "publicKey"],
        },
        PreviewRightsThreshold: {
          address: prt.deployedContractAddress,
          deployTx: prt.deployedContract.deployTxData.public.txId,
          circuits: [
            "setSpendThreshold",
            "recordSpend",
            "proveQualification",
            "publicKey",
          ],
        },
      },
      note: "Verifier wiring: set VERIFIER_MODE=midnight + PROOF_OF_ATTENTION_CONTRACT_ADDRESS in apps/verifier.",
    };
    await writeFile(deploymentFile, `${JSON.stringify(deployment, null, 2)}\n`);
    logger.info(`Deployment record written to ${deploymentFile}`);
    logger.info("==============================================");
    logger.info("DEPLOYED (Wave 3). Set these to run midnight mode:");
    logger.info(`  export MIDNIGHT_WALLET_SEED=${hasSeed ? "<seed>" : seed}`);
    logger.info(
      `  export PROOF_OF_ATTENTION_CONTRACT_ADDRESS=${poa.deployedContractAddress}`,
    );
    logger.info("==============================================");
  } finally {
    await stack.stop();
  }
};

run().catch((err) => {
  logger.error(
    `${err instanceof Error ? err.message : String(err)}${logProviderCause(err)}`,
  );
  process.exit(1);
});
