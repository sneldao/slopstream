import * as Rx from "rxjs";
import { unshieldedToken } from "@midnight-ntwrk/midnight-js-protocol/v9";
import {
  FluentWalletBuilder,
  MidnightWalletProvider,
} from "@midnight-ntwrk/testkit-js";

export { MidnightWalletProvider };

/**
 * Build the testkit wallet provider without its seed-printing convenience
 * wrapper, and tune indexer batching for the long preprod catch-up sync.
 * The defaults (10 events per batch plus 4ms spacing) are conservative for
 * interactive examples; deployment catch-up is bulk historical sync.
 */
export const buildTunedMidnightWalletProvider = async (
  logger: Logger,
  env: Parameters<typeof FluentWalletBuilder.forEnvironment>[0],
  seed: string,
): Promise<MidnightWalletProvider> => {
  const builder = FluentWalletBuilder.forEnvironment(env).withSeed(seed);
  const mutable = builder as unknown as {
    config: {
      batchUpdates?: { size?: number; timeout?: number; spacing?: number };
      skipLedgerV8DustHistory?: boolean;
      indexerClientConnection?: {
        bufferSize?: number;
        resumeThreshold?: number;
      };
    };
  };
  mutable.config.batchUpdates = { size: 500, timeout: 5, spacing: 0 };
  // Preprod crossed to ledger 9 on 2026-11-09. This deployer does not need
  // its ledger-8 dust transaction history to deploy now; starting dust sync at
  // the fork boundary avoids replaying millions of irrelevant pre-fork events.
  mutable.config.skipLedgerV8DustHistory = true;
  mutable.config.indexerClientConnection = {
    ...mutable.config.indexerClientConnection,
    bufferSize: 50_000,
    resumeThreshold: 1_000,
  };
  const { wallet, seeds, keystore } = await builder.buildWithoutStarting();
  return MidnightWalletProvider.withWallet(
    logger as never,
    env,
    wallet,
    seeds,
    keystore,
  );
};

type Logger = { info: (msg: string) => void; warn?: (msg: string) => void };

type ProgressLike = { isStrictlyComplete?: () => boolean };

type WalletSyncState = {
  shielded?: { progress?: ProgressLike };
  unshielded?: {
    progress?: ProgressLike;
    balances?: Record<string, bigint>;
    availableCoins?: Array<{
      utxo: { type?: unknown };
      meta?: { registeredForDustGeneration?: boolean };
    }>;
  };
  dust?: {
    progress?: ProgressLike;
    balance?: (date: Date) => bigint;
  };
  protocol?: { _tag?: string };
};

const complete = (progress: ProgressLike | undefined): boolean =>
  typeof progress?.isStrictlyComplete === "function" &&
  progress.isStrictlyComplete();

const syncComplete = (state: WalletSyncState): boolean =>
  complete(state.shielded?.progress) &&
  complete(state.unshielded?.progress) &&
  complete(state.dust?.progress) &&
  state.protocol?._tag === "Settled";

const firstState = async (
  walletProvider: MidnightWalletProvider,
): Promise<WalletSyncState> =>
  (await Rx.firstValueFrom(
    walletProvider.wallet.state(),
  )) as unknown as WalletSyncState;

/**
 * Wait for all three wallet eras/sub-wallets to reach the chain tip. Wallet
 * sync state is in-memory, so this is deliberately long-running on preprod.
 */
export const waitForWalletSync = async (
  walletProvider: MidnightWalletProvider,
  logger: Logger,
  timeoutMs = 2 * 60 * 60_000,
): Promise<WalletSyncState> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await firstState(walletProvider);
    const progressDetail = (progress: unknown): string => {
      const p = progress as
        | {
            appliedIndex?: bigint;
            highestIndex?: bigint;
            highestRelevantIndex?: bigint;
            isConnected?: boolean;
          }
        | undefined;
      if (!p) return "?";
      return `${p.appliedIndex ?? "?"}/${p.highestIndex ?? "?"} relevant=${p.highestRelevantIndex ?? "?"} connected=${p.isConnected ?? "?"}`;
    };
    const behind =
      state.protocol && "behind" in state.protocol
        ? ` behind=${(state.protocol.behind as readonly string[]).join("+")}`
        : "";
    const detail = `shielded=${complete(state.shielded?.progress)}[${progressDetail(state.shielded?.progress)}] unshielded=${complete(state.unshielded?.progress)}[${progressDetail(state.unshielded?.progress)}] dust=${complete(state.dust?.progress)}[${progressDetail(state.dust?.progress)}] protocol=${state.protocol?._tag ?? "?"}${behind}`;
    if (syncComplete(state)) {
      logger.info(`Wallet sync complete (${detail}).`);
      return state;
    }
    logger.info(`Waiting for wallet sync: ${detail} (15s)`);
    await new Promise((resolve) => setTimeout(resolve, 15_000));
  }
  throw new Error("Timed out waiting for wallet sync.");
};

/**
 * Ensure the deployer wallet has NIGHT and enough visible DUST for deployment.
 * The seed used for Wave 3 was already funded before the ledger-9 upgrade;
 * if its dust balance is zero after sync, register any unregistered NIGHT
 * UTXOs and wait for accrual.
 */
export const ensureFundsAndDust = async (
  walletProvider: MidnightWalletProvider,
  logger: Logger,
): Promise<void> => {
  let state = await waitForWalletSync(walletProvider, logger);
  const nightRaw = unshieldedToken().raw as unknown as string;
  const nightBalance = state.unshielded?.balances?.[nightRaw] ?? 0n;
  if (nightBalance === 0n) {
    throw new Error(
      "Deployer wallet has no NIGHT after full sync. Fund it manually, then rerun deploy:all.",
    );
  }

  let dust = state.dust?.balance?.(new Date()) ?? 0n;
  if (dust > 0n) {
    logger.info(`DUST balance available: ${dust}`);
    return;
  }

  const unregistered = (state.unshielded?.availableCoins ?? []).filter(
    (coin) =>
      coin.utxo.type === unshieldedToken().raw &&
      coin.meta?.registeredForDustGeneration === false,
  );
  if (unregistered.length === 0) {
    logger.info(
      "No unregistered NIGHT UTXOs found; waiting for existing registrations to accrue DUST.",
    );
  } else {
    logger.info(
      `Registering ${unregistered.length} NIGHT UTXO(s) for DUST generation...`,
    );
    const recipe =
      await walletProvider.wallet.registerNightUtxosForDustGeneration(
        unregistered as never,
        walletProvider.unshieldedKeystore.getPublicKey(),
        (payload: Uint8Array) =>
          walletProvider.unshieldedKeystore.signDataAsync(payload),
      );
    const finalized = await walletProvider.wallet.finalizeRecipe(recipe);
    const txId = await walletProvider.wallet.submitTransaction(finalized);
    logger.info(`DUST registration transaction submitted: ${txId}`);
  }

  const deadline = Date.now() + 2 * 60 * 60_000;
  while (Date.now() < deadline) {
    state = await waitForWalletSync(walletProvider, logger);
    dust = state.dust?.balance?.(new Date()) ?? 0n;
    if (dust > 0n) {
      logger.info(`DUST balance available: ${dust}`);
      return;
    }
    logger.info("DUST not visible yet; waiting 30s...");
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
  throw new Error("Timed out waiting for DUST balance.");
};
