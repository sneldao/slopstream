import { describe, expect, it } from "vitest";
import {
  PREPROD_CONTRACTS,
  PROOF_OF_ATTENTION_CONTRACT_ADDRESS,
} from "./preprodDeployment";
import { isValidContractAddress } from "./verifyProof";

describe("preprod deployment evidence", () => {
  it("pins the three completed ledger-9 contracts", () => {
    expect(PREPROD_CONTRACTS).toHaveLength(3);
    expect(PREPROD_CONTRACTS.map((contract) => contract.label)).toEqual([
      "ProofOfAttention",
      "RewardClearing",
      "PreviewRightsThreshold",
    ]);
  });

  it("uses valid identifier-shaped addresses and 66-character transaction ids", () => {
    for (const contract of PREPROD_CONTRACTS) {
      expect(isValidContractAddress(contract.address)).toBe(true);
      expect(contract.address).toMatch(/^[0-9a-f]{64}$/);
      expect(contract.deployTx).toMatch(/^00[0-9a-f]{64}$/);
    }
    expect(PREPROD_CONTRACTS[0].address).toBe(
      PROOF_OF_ATTENTION_CONTRACT_ADDRESS,
    );
  });
});
