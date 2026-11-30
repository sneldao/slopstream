import * as __compactRuntime from "@midnight-ntwrk/compact-runtime";
__compactRuntime.checkRuntimeVersion("0.21.0");

const _descriptor_0 = __compactRuntime.CompactTypeBoolean;

const _descriptor_1 = new __compactRuntime.CompactTypeUnsignedInteger(
  18446744073709551615n,
  8,
);

const _descriptor_2 = new __compactRuntime.CompactTypeUnsignedInteger(
  65535n,
  2,
);

const _descriptor_3 = new __compactRuntime.CompactTypeBytes(32);

const _descriptor_4 = new __compactRuntime.CompactTypeVector(3, _descriptor_3);

const _descriptor_5 = new __compactRuntime.CompactTypeVector(2, _descriptor_3);

class _Either_0 {
  alignment() {
    return _descriptor_0
      .alignment()
      .concat(_descriptor_3.alignment().concat(_descriptor_3.alignment()));
  }
  fromValue(value_0) {
    return {
      is_left: _descriptor_0.fromValue(value_0),
      left: _descriptor_3.fromValue(value_0),
      right: _descriptor_3.fromValue(value_0),
    };
  }
  toValue(value_0) {
    return _descriptor_0
      .toValue(value_0.is_left)
      .concat(
        _descriptor_3
          .toValue(value_0.left)
          .concat(_descriptor_3.toValue(value_0.right)),
      );
  }
}

const _descriptor_6 = new _Either_0();

const _descriptor_7 = new __compactRuntime.CompactTypeUnsignedInteger(
  340282366920938463463374607431768211455n,
  16,
);

class _ContractAddress_0 {
  alignment() {
    return _descriptor_3.alignment();
  }
  fromValue(value_0) {
    return {
      bytes: _descriptor_3.fromValue(value_0),
    };
  }
  toValue(value_0) {
    return _descriptor_3.toValue(value_0.bytes);
  }
}

const _descriptor_8 = new _ContractAddress_0();

class _UserAddress_0 {
  alignment() {
    return _descriptor_3.alignment();
  }
  fromValue(value_0) {
    return {
      bytes: _descriptor_3.fromValue(value_0),
    };
  }
  toValue(value_0) {
    return _descriptor_3.toValue(value_0.bytes);
  }
}

const _descriptor_9 = new _UserAddress_0();

class _Either_1 {
  alignment() {
    return _descriptor_0
      .alignment()
      .concat(_descriptor_8.alignment().concat(_descriptor_9.alignment()));
  }
  fromValue(value_0) {
    return {
      is_left: _descriptor_0.fromValue(value_0),
      left: _descriptor_8.fromValue(value_0),
      right: _descriptor_9.fromValue(value_0),
    };
  }
  toValue(value_0) {
    return _descriptor_0
      .toValue(value_0.is_left)
      .concat(
        _descriptor_8
          .toValue(value_0.left)
          .concat(_descriptor_9.toValue(value_0.right)),
      );
  }
}

const _descriptor_10 = new _Either_1();

class _Maybe_0 {
  alignment() {
    return _descriptor_0.alignment().concat(_descriptor_10.alignment());
  }
  fromValue(value_0) {
    return {
      is_some: _descriptor_0.fromValue(value_0),
      value: _descriptor_10.fromValue(value_0),
    };
  }
  toValue(value_0) {
    return _descriptor_0
      .toValue(value_0.is_some)
      .concat(_descriptor_10.toValue(value_0.value));
  }
}

const _descriptor_11 = new _Maybe_0();

const _descriptor_12 = new __compactRuntime.CompactTypeUnsignedInteger(255n, 1);

const _descriptor_13 = new __compactRuntime.CompactTypeUnsignedInteger(
  4294967295n,
  4,
);

export class Contract {
  witnesses;
  constructor(...args_0) {
    if (args_0.length !== 1) {
      throw new __compactRuntime.CompactError(
        `Contract constructor: expected 1 argument, received ${args_0.length}`,
      );
    }
    const witnesses_0 = args_0[0];
    if (typeof witnesses_0 !== "object") {
      throw new __compactRuntime.CompactError(
        "first (witnesses) argument to Contract constructor is not an object",
      );
    }
    if (typeof witnesses_0.localSecretKey !== "function") {
      throw new __compactRuntime.CompactError(
        "first (witnesses) argument to Contract constructor does not contain a function-valued field named localSecretKey",
      );
    }
    if (typeof witnesses_0.actualSpendCents !== "function") {
      throw new __compactRuntime.CompactError(
        "first (witnesses) argument to Contract constructor does not contain a function-valued field named actualSpendCents",
      );
    }
    this.witnesses = witnesses_0;
    this.circuits = {
      async publicKey(context, ...args_1) {
        return { result: pureCircuits.publicKey(...args_1), context };
      },
      setSpendThreshold: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(
            `setSpendThreshold: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`,
          );
        }
        const contextOrig_0 = args_1[0];
        const newThreshold_0 = args_1[1];
        if (!(
          typeof contextOrig_0 === "object" &&
          contextOrig_0.callContext.currentQueryContext != undefined
        )) {
          __compactRuntime.typeError(
            "setSpendThreshold",
            "argument 1 (as invoked from Typescript)",
            "PreviewRightsThreshold.compact line 57 char 1",
            "CircuitContext",
            contextOrig_0,
          );
        }
        if (!(
          typeof newThreshold_0 === "bigint" &&
          newThreshold_0 >= 0n &&
          newThreshold_0 <= 18446744073709551615n
        )) {
          __compactRuntime.typeError(
            "setSpendThreshold",
            "argument 1 (argument 2 as invoked from Typescript)",
            "PreviewRightsThreshold.compact line 57 char 1",
            "Uint<0..18446744073709551616>",
            newThreshold_0,
          );
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_1.toValue(newThreshold_0),
            alignment: _descriptor_1.alignment(),
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: [],
        };
        const result_0 = await this._setSpendThreshold_0(
          context,
          partialProofData,
          newThreshold_0,
        );
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return {
          result: result_0,
          context: context,
          gasCost: context.callContext.currentGasCost,
        };
      },
      recordSpend: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(
            `recordSpend: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`,
          );
        }
        const contextOrig_0 = args_1[0];
        const spendCents_0 = args_1[1];
        if (!(
          typeof contextOrig_0 === "object" &&
          contextOrig_0.callContext.currentQueryContext != undefined
        )) {
          __compactRuntime.typeError(
            "recordSpend",
            "argument 1 (as invoked from Typescript)",
            "PreviewRightsThreshold.compact line 65 char 1",
            "CircuitContext",
            contextOrig_0,
          );
        }
        if (!(
          typeof spendCents_0 === "bigint" &&
          spendCents_0 >= 0n &&
          spendCents_0 <= 18446744073709551615n
        )) {
          __compactRuntime.typeError(
            "recordSpend",
            "argument 1 (argument 2 as invoked from Typescript)",
            "PreviewRightsThreshold.compact line 65 char 1",
            "Uint<0..18446744073709551616>",
            spendCents_0,
          );
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_1.toValue(spendCents_0),
            alignment: _descriptor_1.alignment(),
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: [],
        };
        const result_0 = await this._recordSpend_0(
          context,
          partialProofData,
          spendCents_0,
        );
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return {
          result: result_0,
          context: context,
          gasCost: context.callContext.currentGasCost,
        };
      },
      proveQualification: async (...args_1) => {
        if (args_1.length !== 1) {
          throw new __compactRuntime.CompactError(
            `proveQualification: expected 1 argument (as invoked from Typescript), received ${args_1.length}`,
          );
        }
        const contextOrig_0 = args_1[0];
        if (!(
          typeof contextOrig_0 === "object" &&
          contextOrig_0.callContext.currentQueryContext != undefined
        )) {
          __compactRuntime.typeError(
            "proveQualification",
            "argument 1 (as invoked from Typescript)",
            "PreviewRightsThreshold.compact line 77 char 1",
            "CircuitContext",
            contextOrig_0,
          );
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: { value: [], alignment: [] },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: [],
        };
        const result_0 = await this._proveQualification_0(
          context,
          partialProofData,
        );
        partialProofData.output = {
          value: _descriptor_0.toValue(result_0),
          alignment: _descriptor_0.alignment(),
        };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return {
          result: result_0,
          context: context,
          gasCost: context.callContext.currentGasCost,
        };
      },
    };
    this.impureCircuits = {
      setSpendThreshold: this.circuits.setSpendThreshold,
      recordSpend: this.circuits.recordSpend,
      proveQualification: this.circuits.proveQualification,
    };
    this.provableCircuits = {
      setSpendThreshold: this.circuits.setSpendThreshold,
      recordSpend: this.circuits.recordSpend,
      proveQualification: this.circuits.proveQualification,
    };
  }
  async initialState(...args_0) {
    if (args_0.length !== 1) {
      throw new __compactRuntime.CompactError(
        `Contract state constructor: expected 1 argument (as invoked from Typescript), received ${args_0.length}`,
      );
    }
    const constructorContext_0 = args_0[0];
    if (typeof constructorContext_0 !== "object") {
      throw new __compactRuntime.CompactError(
        `Contract state constructor: expected 'constructorContext' in argument 1 (as invoked from Typescript) to be an object`,
      );
    }
    if (!("initialPrivateState" in constructorContext_0)) {
      throw new __compactRuntime.CompactError(
        `Contract state constructor: expected 'initialPrivateState' in argument 1 (as invoked from Typescript)`,
      );
    }
    if (!("initialZswapLocalState" in constructorContext_0)) {
      throw new __compactRuntime.CompactError(
        `Contract state constructor: expected 'initialZswapLocalState' in argument 1 (as invoked from Typescript)`,
      );
    }
    if (typeof constructorContext_0.initialZswapLocalState !== "object") {
      throw new __compactRuntime.CompactError(
        `Contract state constructor: expected 'initialZswapLocalState' in argument 1 (as invoked from Typescript) to be an object`,
      );
    }
    const state_0 = new __compactRuntime.ContractState();
    let stateValue_0 = __compactRuntime.StateValue.newArray();
    stateValue_0 = stateValue_0.arrayPush(
      __compactRuntime.StateValue.newNull(),
    );
    stateValue_0 = stateValue_0.arrayPush(
      __compactRuntime.StateValue.newNull(),
    );
    stateValue_0 = stateValue_0.arrayPush(
      __compactRuntime.StateValue.newNull(),
    );
    stateValue_0 = stateValue_0.arrayPush(
      __compactRuntime.StateValue.newNull(),
    );
    stateValue_0 = stateValue_0.arrayPush(
      __compactRuntime.StateValue.newNull(),
    );
    state_0.data = new __compactRuntime.ChargedState(stateValue_0);
    state_0.setOperation(
      "setSpendThreshold",
      new __compactRuntime.ContractOperation(),
    );
    state_0.setOperation(
      "recordSpend",
      new __compactRuntime.ContractOperation(),
    );
    state_0.setOperation(
      "proveQualification",
      new __compactRuntime.ContractOperation(),
    );
    const context = __compactRuntime.createCircuitContext({
      circuitId: "constructor",
      contractAddress: __compactRuntime.dummyContractAddress(),
      coinPublicKeyOrZswapState:
        constructorContext_0.initialZswapLocalState.coinPublicKey,
      contractState: state_0.data,
      privateState: constructorContext_0.initialPrivateState,
    });
    const partialProofData = {
      input: { value: [], alignment: [] },
      output: undefined,
      publicTranscript: [],
      privateTranscriptOutputs: [],
    };
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(0n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_1.toValue(0n),
            alignment: _descriptor_1.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(1n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_0.toValue(false),
            alignment: _descriptor_0.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(2n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_3.toValue(new Uint8Array(32)),
            alignment: _descriptor_3.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(3n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_3.toValue(new Uint8Array(32)),
            alignment: _descriptor_3.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(4n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_1.toValue(0n),
            alignment: _descriptor_1.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    const tmp_0 = 10000n;
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(0n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_1.toValue(tmp_0),
            alignment: _descriptor_1.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(1n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_0.toValue(false),
            alignment: _descriptor_0.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(2n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_3.toValue(
              new Uint8Array([
                115, 108, 111, 112, 115, 116, 114, 101, 97, 109, 58, 112, 114,
                116, 58, 122, 101, 114, 111, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
                0,
              ]),
            ),
            alignment: _descriptor_3.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    const tmp_1 = 1n;
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        idx: {
          cached: false,
          pushPath: true,
          path: [
            {
              tag: "value",
              value: {
                value: _descriptor_12.toValue(4n),
                alignment: _descriptor_12.alignment(),
              },
            },
          ],
        },
      },
      {
        addi: {
          immediate: parseInt(
            __compactRuntime.valueToBigInt(
              {
                value: _descriptor_2.toValue(tmp_1),
                alignment: _descriptor_2.alignment(),
              }.value,
            ),
          ),
        },
      },
      { ins: { cached: true, n: 1 } },
    ]);
    const tmp_2 = this._publicKey_0(
      this._localSecretKey_0(context, partialProofData),
      __compactRuntime.convertBigintToBytes(
        32,
        _descriptor_1.fromValue(
          __compactRuntime.queryLedgerState(context, partialProofData, [
            { dup: { n: 0 } },
            {
              idx: {
                cached: false,
                pushPath: false,
                path: [
                  {
                    tag: "value",
                    value: {
                      value: _descriptor_12.toValue(4n),
                      alignment: _descriptor_12.alignment(),
                    },
                  },
                ],
              },
            },
            { popeq: { cached: true, result: undefined } },
          ]).value,
        ),
        "PreviewRightsThreshold.compact line 43 char 48",
      ),
    );
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(3n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_3.toValue(tmp_2),
            alignment: _descriptor_3.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    state_0.data = new __compactRuntime.ChargedState(
      context.callContext.currentQueryContext.state.state,
    );
    return {
      currentContractState: state_0,
      currentPrivateState: context.callContext.currentPrivateState,
      currentZswapLocalState: context.callContext.currentZswapLocalState,
    };
  }
  _persistentHash_0(value_0) {
    const result_0 = __compactRuntime.persistentHash(_descriptor_4, value_0);
    return result_0;
  }
  _persistentHash_1(value_0) {
    const result_0 = __compactRuntime.persistentHash(_descriptor_5, value_0);
    return result_0;
  }
  _localSecretKey_0(context, partialProofData) {
    const witnessContext_0 = __compactRuntime.createWitnessContext(
      ledger(context.callContext.currentQueryContext.state),
      context.callContext.currentPrivateState,
      context.callContext.currentQueryContext.address,
    );
    const [nextPrivateState_0, result_0] =
      this.witnesses.localSecretKey(witnessContext_0);
    context.callContext.currentPrivateState = nextPrivateState_0;
    if (!(
      result_0.buffer instanceof ArrayBuffer &&
      result_0.BYTES_PER_ELEMENT === 1 &&
      result_0.length === 32
    )) {
      __compactRuntime.typeError(
        "localSecretKey",
        "return value",
        "PreviewRightsThreshold.compact line 47 char 1",
        "Bytes<32>",
        result_0,
      );
    }
    partialProofData.privateTranscriptOutputs.push({
      value: _descriptor_3.toValue(result_0),
      alignment: _descriptor_3.alignment(),
    });
    return result_0;
  }
  _actualSpendCents_0(context, partialProofData) {
    const witnessContext_0 = __compactRuntime.createWitnessContext(
      ledger(context.callContext.currentQueryContext.state),
      context.callContext.currentPrivateState,
      context.callContext.currentQueryContext.address,
    );
    const [nextPrivateState_0, result_0] =
      this.witnesses.actualSpendCents(witnessContext_0);
    context.callContext.currentPrivateState = nextPrivateState_0;
    if (!(
      typeof result_0 === "bigint" &&
      result_0 >= 0n &&
      result_0 <= 18446744073709551615n
    )) {
      __compactRuntime.typeError(
        "actualSpendCents",
        "return value",
        "PreviewRightsThreshold.compact line 50 char 1",
        "Uint<0..18446744073709551616>",
        result_0,
      );
    }
    partialProofData.privateTranscriptOutputs.push({
      value: _descriptor_1.toValue(result_0),
      alignment: _descriptor_1.alignment(),
    });
    return result_0;
  }
  _publicKey_0(sk_0, sequence_0) {
    return this._persistentHash_0([
      new Uint8Array([
        115, 108, 111, 112, 115, 116, 114, 101, 97, 109, 58, 112, 107, 58, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ]),
      sequence_0,
      sk_0,
    ]);
  }
  async _setSpendThreshold_0(context, partialProofData, newThreshold_0) {
    __compactRuntime.assert(
      this._equal_0(
        _descriptor_3.fromValue(
          __compactRuntime.queryLedgerState(context, partialProofData, [
            { dup: { n: 0 } },
            {
              idx: {
                cached: false,
                pushPath: false,
                path: [
                  {
                    tag: "value",
                    value: {
                      value: _descriptor_12.toValue(3n),
                      alignment: _descriptor_12.alignment(),
                    },
                  },
                ],
              },
            },
            { popeq: { cached: false, result: undefined } },
          ]).value,
        ),
        this._publicKey_0(
          this._localSecretKey_0(context, partialProofData),
          __compactRuntime.convertBigintToBytes(
            32,
            _descriptor_1.fromValue(
              __compactRuntime.queryLedgerState(context, partialProofData, [
                { dup: { n: 0 } },
                {
                  idx: {
                    cached: false,
                    pushPath: false,
                    path: [
                      {
                        tag: "value",
                        value: {
                          value: _descriptor_12.toValue(4n),
                          alignment: _descriptor_12.alignment(),
                        },
                      },
                    ],
                  },
                },
                { popeq: { cached: true, result: undefined } },
              ]).value,
            ),
            "PreviewRightsThreshold.compact line 58 char 47",
          ),
        ),
      ),
      "Not the contract owner",
    );
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(0n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_1.toValue(newThreshold_0),
            alignment: _descriptor_1.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    const tmp_0 = 1n;
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        idx: {
          cached: false,
          pushPath: true,
          path: [
            {
              tag: "value",
              value: {
                value: _descriptor_12.toValue(4n),
                alignment: _descriptor_12.alignment(),
              },
            },
          ],
        },
      },
      {
        addi: {
          immediate: parseInt(
            __compactRuntime.valueToBigInt(
              {
                value: _descriptor_2.toValue(tmp_0),
                alignment: _descriptor_2.alignment(),
              }.value,
            ),
          ),
        },
      },
      { ins: { cached: true, n: 1 } },
    ]);
    return [];
  }
  async _recordSpend_0(context, partialProofData, spendCents_0) {
    __compactRuntime.assert(
      this._equal_1(
        _descriptor_3.fromValue(
          __compactRuntime.queryLedgerState(context, partialProofData, [
            { dup: { n: 0 } },
            {
              idx: {
                cached: false,
                pushPath: false,
                path: [
                  {
                    tag: "value",
                    value: {
                      value: _descriptor_12.toValue(3n),
                      alignment: _descriptor_12.alignment(),
                    },
                  },
                ],
              },
            },
            { popeq: { cached: false, result: undefined } },
          ]).value,
        ),
        this._publicKey_0(
          this._localSecretKey_0(context, partialProofData),
          __compactRuntime.convertBigintToBytes(
            32,
            _descriptor_1.fromValue(
              __compactRuntime.queryLedgerState(context, partialProofData, [
                { dup: { n: 0 } },
                {
                  idx: {
                    cached: false,
                    pushPath: false,
                    path: [
                      {
                        tag: "value",
                        value: {
                          value: _descriptor_12.toValue(4n),
                          alignment: _descriptor_12.alignment(),
                        },
                      },
                    ],
                  },
                },
                { popeq: { cached: true, result: undefined } },
              ]).value,
            ),
            "PreviewRightsThreshold.compact line 66 char 47",
          ),
        ),
      ),
      "Not the contract owner",
    );
    const tmp_0 = this._persistentHash_1([
      new Uint8Array([
        115, 108, 111, 112, 115, 116, 114, 101, 97, 109, 58, 115, 112, 101, 110,
        100, 58, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ]),
      __compactRuntime.convertBigintToBytes(
        32,
        spendCents_0,
        "PreviewRightsThreshold.compact line 67 char 98",
      ),
    ]);
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(2n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_3.toValue(tmp_0),
            alignment: _descriptor_3.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    if (
      spendCents_0 >=
      _descriptor_1.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(0n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: false, result: undefined } },
        ]).value,
      )
    ) {
      __compactRuntime.queryLedgerState(context, partialProofData, [
        {
          push: {
            storage: false,
            value: __compactRuntime.StateValue.newCell({
              value: _descriptor_12.toValue(1n),
              alignment: _descriptor_12.alignment(),
            }).encode(),
          },
        },
        {
          push: {
            storage: true,
            value: __compactRuntime.StateValue.newCell({
              value: _descriptor_0.toValue(true),
              alignment: _descriptor_0.alignment(),
            }).encode(),
          },
        },
        { ins: { cached: false, n: 1 } },
      ]);
    }
    const tmp_1 = 1n;
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        idx: {
          cached: false,
          pushPath: true,
          path: [
            {
              tag: "value",
              value: {
                value: _descriptor_12.toValue(4n),
                alignment: _descriptor_12.alignment(),
              },
            },
          ],
        },
      },
      {
        addi: {
          immediate: parseInt(
            __compactRuntime.valueToBigInt(
              {
                value: _descriptor_2.toValue(tmp_1),
                alignment: _descriptor_2.alignment(),
              }.value,
            ),
          ),
        },
      },
      { ins: { cached: true, n: 1 } },
    ]);
    return [];
  }
  async _proveQualification_0(context, partialProofData) {
    let t_0;
    __compactRuntime.assert(
      ((t_0 = this._actualSpendCents_0(context, partialProofData)),
      t_0 >=
        _descriptor_1.fromValue(
          __compactRuntime.queryLedgerState(context, partialProofData, [
            { dup: { n: 0 } },
            {
              idx: {
                cached: false,
                pushPath: false,
                path: [
                  {
                    tag: "value",
                    value: {
                      value: _descriptor_12.toValue(0n),
                      alignment: _descriptor_12.alignment(),
                    },
                  },
                ],
              },
            },
            { popeq: { cached: false, result: undefined } },
          ]).value,
        )),
      "Spend below threshold",
    );
    __compactRuntime.assert(
      this._equal_2(
        _descriptor_3.fromValue(
          __compactRuntime.queryLedgerState(context, partialProofData, [
            { dup: { n: 0 } },
            {
              idx: {
                cached: false,
                pushPath: false,
                path: [
                  {
                    tag: "value",
                    value: {
                      value: _descriptor_12.toValue(2n),
                      alignment: _descriptor_12.alignment(),
                    },
                  },
                ],
              },
            },
            { popeq: { cached: false, result: undefined } },
          ]).value,
        ),
        this._persistentHash_1([
          new Uint8Array([
            115, 108, 111, 112, 115, 116, 114, 101, 97, 109, 58, 115, 112, 101,
            110, 100, 58, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          ]),
          __compactRuntime.convertBigintToBytes(
            32,
            this._actualSpendCents_0(context, partialProofData),
            "PreviewRightsThreshold.compact line 79 char 97",
          ),
        ]),
      ),
      "Spend commitment mismatch",
    );
    __compactRuntime.queryLedgerState(context, partialProofData, [
      {
        push: {
          storage: false,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_12.toValue(1n),
            alignment: _descriptor_12.alignment(),
          }).encode(),
        },
      },
      {
        push: {
          storage: true,
          value: __compactRuntime.StateValue.newCell({
            value: _descriptor_0.toValue(true),
            alignment: _descriptor_0.alignment(),
          }).encode(),
        },
      },
      { ins: { cached: false, n: 1 } },
    ]);
    return true;
  }
  _equal_0(x0, y0) {
    if (!x0.every((x, i) => y0[i] === x)) {
      return false;
    }
    return true;
  }
  _equal_1(x0, y0) {
    if (!x0.every((x, i) => y0[i] === x)) {
      return false;
    }
    return true;
  }
  _equal_2(x0, y0) {
    if (!x0.every((x, i) => y0[i] === x)) {
      return false;
    }
    return true;
  }
}
export function ledger(stateOrChargedState) {
  const state =
    stateOrChargedState instanceof __compactRuntime.StateValue
      ? stateOrChargedState
      : stateOrChargedState.state;
  const chargedState =
    stateOrChargedState instanceof __compactRuntime.StateValue
      ? new __compactRuntime.ChargedState(stateOrChargedState)
      : stateOrChargedState;
  const context = {
    callContext: {
      currentQueryContext: new __compactRuntime.QueryContext(
        chargedState,
        __compactRuntime.dummyContractAddress(),
      ),
      currentGasCost: __compactRuntime.emptyRunningCost(),
    },
    costModel: __compactRuntime.CostModel.initialCostModel(),
  };
  const partialProofData = {
    input: { value: [], alignment: [] },
    output: undefined,
    publicTranscript: [],
    privateTranscriptOutputs: [],
  };
  return {
    get spendThreshold() {
      return _descriptor_1.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(0n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: false, result: undefined } },
        ]).value,
      );
    },
    get qualified() {
      return _descriptor_0.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(1n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: false, result: undefined } },
        ]).value,
      );
    },
    get spendCommitment() {
      return _descriptor_3.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(2n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: false, result: undefined } },
        ]).value,
      );
    },
    get owner() {
      return _descriptor_3.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(3n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: false, result: undefined } },
        ]).value,
      );
    },
    get sequence() {
      return _descriptor_1.fromValue(
        __compactRuntime.queryLedgerState(context, partialProofData, [
          { dup: { n: 0 } },
          {
            idx: {
              cached: false,
              pushPath: false,
              path: [
                {
                  tag: "value",
                  value: {
                    value: _descriptor_12.toValue(4n),
                    alignment: _descriptor_12.alignment(),
                  },
                },
              ],
            },
          },
          { popeq: { cached: true, result: undefined } },
        ]).value,
      );
    },
  };
}
const _emptyContext = {
  callContext: {
    currentQueryContext: new __compactRuntime.QueryContext(
      new __compactRuntime.ContractState().data,
      __compactRuntime.dummyContractAddress(),
    ),
    currentGasCost: __compactRuntime.emptyRunningCost(),
  },
};
const _dummyContract = new Contract({
  localSecretKey: (...args) => undefined,
  actualSpendCents: (...args) => undefined,
});
export const pureCircuits = {
  publicKey: (...args_0) => {
    if (args_0.length !== 2) {
      throw new __compactRuntime.CompactError(
        `publicKey: expected 2 arguments (as invoked from Typescript), received ${args_0.length}`,
      );
    }
    const sk_0 = args_0[0];
    const sequence_0 = args_0[1];
    if (!(
      sk_0.buffer instanceof ArrayBuffer &&
      sk_0.BYTES_PER_ELEMENT === 1 &&
      sk_0.length === 32
    )) {
      __compactRuntime.typeError(
        "publicKey",
        "argument 1",
        "PreviewRightsThreshold.compact line 52 char 1",
        "Bytes<32>",
        sk_0,
      );
    }
    if (!(
      sequence_0.buffer instanceof ArrayBuffer &&
      sequence_0.BYTES_PER_ELEMENT === 1 &&
      sequence_0.length === 32
    )) {
      __compactRuntime.typeError(
        "publicKey",
        "argument 2",
        "PreviewRightsThreshold.compact line 52 char 1",
        "Bytes<32>",
        sequence_0,
      );
    }
    return _dummyContract._publicKey_0(sk_0, sequence_0);
  },
};
export const expectedVk = {
  proveQualification:
    "07b732e8d84160b39359cb888b0ff6784218f32e3ee3e319979d2ba1bc5aba81",
  recordSpend:
    "624ff38e82fa59458844eb22b42bf5d3f77521d0f49e2c058b58fb1fc5f1a008",
  setSpendThreshold:
    "742144bc7aa032ba841f220cb466bd22f2af970d69256ce7e07b10a90a2768ed",
};

export const circuitSignatures = {
  publicKey: {
    pure: true,
    provable: false,
    argumentTypes: [
      { tag: "Bytes", length: 32 },
      { tag: "Bytes", length: 32 },
    ],
    resultType: { tag: "Bytes", length: 32 },
  },
  setSpendThreshold: {
    pure: false,
    provable: true,
    argumentTypes: [{ tag: "Uint", maxval: "18446744073709551615" }],
    resultType: { tag: "Tuple", types: [] },
  },
  recordSpend: {
    pure: false,
    provable: true,
    argumentTypes: [{ tag: "Uint", maxval: "18446744073709551615" }],
    resultType: { tag: "Tuple", types: [] },
  },
  proveQualification: {
    pure: false,
    provable: true,
    argumentTypes: [],
    resultType: { tag: "Boolean" },
  },
};

export const declaredInterfaces = {};

//# sourceMappingURL=index.js.map
