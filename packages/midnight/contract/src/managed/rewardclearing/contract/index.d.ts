import type * as __compactRuntime from "@midnight-ntwrk/compact-runtime";

export type Witnesses<PS> = {
  localSecretKey(
    context: __compactRuntime.WitnessContext<Ledger, PS>,
  ): [PS, Uint8Array];
  claimSecret(
    context: __compactRuntime.WitnessContext<Ledger, PS>,
  ): [PS, Uint8Array];
};

export type ImpureCircuits<PS> = {
  createRewardPool(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    poolEligibleAmount_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, []>>;
  claimReward(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    claimAmountCents_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
};

export type ProvableCircuits<PS> = {
  createRewardPool(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    poolEligibleAmount_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, []>>;
  claimReward(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    claimAmountCents_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
};

export type PureCircuits = {
  publicKey(sk_0: Uint8Array, sequence_0: Uint8Array): Uint8Array;
};

export type Circuits<PS> = {
  publicKey(
    context: __compactRuntime.CircuitContext<PS>,
    sk_0: Uint8Array,
    sequence_0: Uint8Array,
  ): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
  createRewardPool(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    poolEligibleAmount_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, []>>;
  claimReward(
    context: __compactRuntime.CircuitContext<PS>,
    poolBidId_0: Uint8Array,
    claimAmountCents_0: bigint,
  ): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
};

export type Ledger = {
  readonly eligibleAmount: bigint;
  readonly bidId: Uint8Array;
  readonly poolOpen: boolean;
  readonly lastClaimNullifier: Uint8Array;
  readonly prevClaimNullifier1: Uint8Array;
  readonly prevClaimNullifier2: Uint8Array;
  readonly prevClaimNullifier3: Uint8Array;
  readonly owner: Uint8Array;
  readonly sequence: bigint;
};

export declare class Contract<
  PS = any,
  W extends Witnesses<PS> = Witnesses<PS>,
> {
  witnesses: W;
  circuits: Circuits<PS>;
  impureCircuits: ImpureCircuits<PS>;
  provableCircuits: ProvableCircuits<PS>;
  constructor(witnesses: W);
  initialState(
    context: __compactRuntime.ConstructorContext<PS>,
  ): Promise<__compactRuntime.ConstructorResult<PS>>;
}

export declare function ledger(
  state: __compactRuntime.StateValue | __compactRuntime.ChargedState,
): Ledger;
export declare const pureCircuits: PureCircuits;
export declare const expectedVk: Record<string, string>;
export declare const circuitSignatures: __compactRuntime.CircuitSignatures;
export declare const declaredInterfaces: __compactRuntime.DeclaredInterfaces;
