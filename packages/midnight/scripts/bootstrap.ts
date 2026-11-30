import { createHash } from "node:crypto";
import {
  buildSlopstreamStack,
  ProofOfAttentionApi,
  type SlopstreamStack,
} from "../src/index.js";
import { ensureFundsAndDust } from "../src/wallet.js";
import pino from "pino";

export const logger = pino({
  transport: {
    target: "pino-pretty",
    options: { colorize: true, translateTime: "HH:MM:ss" },
  },
  level: process.env.LOG_LEVEL ?? "info",
});

export const getWalletSeed = (): string => {
  const seed = process.env.MIDNIGHT_WALLET_SEED;
  if (!seed || !/^[0-9a-fA-F]{64}$/.test(seed)) {
    throw new Error(
      "Set MIDNIGHT_WALLET_SEED to a 64-hex-character wallet seed (the deploy script writes one to packages/midnight/.wallet-seed).",
    );
  }
  return seed;
};

export const getContractAddress = (): string => {
  const address = process.env.PROOF_OF_ATTENTION_CONTRACT_ADDRESS;
  if (!address) {
    throw new Error(
      "Set PROOF_OF_ATTENTION_CONTRACT_ADDRESS to the deployed contract address.",
    );
  }
  return address;
};

export const bootstrap = async (opts: {
  fund?: boolean;
  /** Skip the faucet request and go straight to balance check. Use when the
   *  wallet was funded manually (e.g. via the faucet UI with captcha). */
  skipFaucetRequest?: boolean;
}): Promise<{
  stack: SlopstreamStack;
  api: ProofOfAttentionApi;
  shutdown: () => Promise<void>;
}> => {
  const seed = getWalletSeed();
  const stack = await buildSlopstreamStack(seed, logger);

  if (opts.fund) {
    await ensureFundsAndDust(stack.walletProvider, logger);
  }

  const providers = stack.providersFor("proofofattention");
  const address = process.env.PROOF_OF_ATTENTION_CONTRACT_ADDRESS;
  const api = address
    ? await ProofOfAttentionApi.join(providers, address, logger)
    : await ProofOfAttentionApi.deploy(providers, logger);

  logger.info(
    `ProofOfAttention contract address: ${api.deployedContractAddress}`,
  );

  return {
    stack,
    api,
    shutdown: async () => {
      await stack.stop();
    },
  };
};

export const waitForDust = async (stack: SlopstreamStack): Promise<void> => {
  await ensureFundsAndDust(stack.walletProvider, logger);
};

export const hashIdTo32Bytes = (id: string): Uint8Array =>
  new Uint8Array(createHash("sha256").update(id).digest());
