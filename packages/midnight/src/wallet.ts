import * as Rx from "rxjs";
import { unshieldedToken } from "@midnight-ntwrk/midnight-js-protocol/v9";
import {
  DEFAULT_DUST_OPTIONS,
  FluentWalletBuilder,
  MidnightWalletProvider,
  WalletFactory,
  WalletSeeds,
} from "@midnight-ntwrk/testkit-js";
import { createKeystore } from "@midnightntwrk/wallet-sdk";
import {
  CustomForkingDustWallet,
  dustVariantConfigurations,
} from "@midnightntwrk/wallet-sdk-dust-wallet";
import { V1Builder } from "@midnightntwrk/wallet-sdk-dust-wallet/v1";
import {
  SyncService,
  V2Builder,
} from "@midnightntwrk/wallet-sdk-dust-wallet/v2";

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
  const baseBuilder = FluentWalletBuilder.forEnvironment(env);
  const mutable = baseBuilder as unknown as {
    config: {
      batchUpdates?: { size?: number; timeout?: number; spacing?: number };
      skipLedgerV8DustHistory?: boolean;
      indexerClientConnection?: {
        bufferSize?: number;
        resumeThreshold?: number;
      };
    };
  };
  const config = mutable.config;
  config.batchUpdates = { size: 500, timeout: 5, spacing: 0 };
  config.skipLedgerV8DustHistory = true;
  config.indexerClientConnection = {
    ...config.indexerClientConnection,
    bufferSize: 50_000,
    resumeThreshold: 1_000,
  };

  const seeds = WalletSeeds.fromMasterSeed(seed);
  const unshieldedKeystore = createKeystore(
    { kind: "schnorr", secret: seeds.unshielded },
    env.walletNetworkId,
  );

  // Keep the normal cross-fork dust wallet shape, but replace only its
  // ledger-9 variant's synchronization with the projections-based fast path.
  // Unlike a single-variant dust wallet, this still activates at forks.v9, so
  // the facade's active protocol version can settle correctly after catch-up.
  const dustBase = {
    ...(config as object),
    costParameters: DEFAULT_DUST_OPTIONS,
  } as Parameters<typeof dustVariantConfigurations>[0];
  const dustConfigs = dustVariantConfigurations(dustBase);
  const dustConfigWithProbes = {
    ...dustBase,
    // Preprod is known to be past the ledger-9 boundary. Pinning the probe
    // avoids a slow/fragile indexer version lookup and starts directly in the
    // V2 variant that supports projections sync.
    chainVersionProbe: async () =>
      (config as { forks?: { v9?: bigint } }).forks?.v9 ?? 2_000_000n,
  } as never;
  const v2DustBuilder = new V2Builder()
    .withDefaults()
    .withSync(
      SyncService.makeEventLessSyncService,
      SyncService.makeEventLessSyncCapability,
    )
    .withStartAuxDefaults()
    .withMigration(dustConfigs.migration);
  const FastSyncDustWallet = CustomForkingDustWallet(
    dustConfigWithProbes,
    {
      builder: new V1Builder().withDefaults(),
      configuration: dustConfigs.v1 as never,
    },
    {
      builder: v2DustBuilder,
      configuration: dustConfigs.v2 as never,
    },
  );

  const [shieldedWallet, unshieldedWallet] = await Promise.all([
    WalletFactory.createShieldedWallet(config as never, seeds.shielded),
    WalletFactory.createUnshieldedWallet(config as never, unshieldedKeystore),
  ]);
  const dustWallet = FastSyncDustWallet.startWithSeed(seeds.dust);
  const wallet = await WalletFactory.createWalletFacade(
    config as never,
    shieldedWallet,
    unshieldedWallet,
    dustWallet as never,
  );

  return MidnightWalletProvider.withWallet(
    logger as never,
    env,
    wallet,
    seeds,
    unshieldedKeystore,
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
