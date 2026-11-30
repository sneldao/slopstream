export const PROOF_OF_ATTENTION_CONTRACT_ADDRESS =
  "6deba7642eb0ce2fc46c0948c13825ffdd175eac71ee61d13321d93ccc198fc2";

export const PREPROD_DEPLOYMENT_RECORD_URL =
  "https://github.com/sneldao/slopstream/blob/main/contracts/preprod/deployment.json";

export const PREPROD_CONTRACTS = [
  {
    label: "ProofOfAttention",
    address: PROOF_OF_ATTENTION_CONTRACT_ADDRESS,
    deployTx:
      "00e6080bdef787b014894d43b47b3971ae2d1344b4a44b1420fbb27ae4e4f2c8c1",
  },
  {
    label: "RewardClearing",
    address: "7ea8e4e2549fc3b4cc95833affd7b83d135d8a66a5781d390d1eb394ef44c2af",
    deployTx:
      "00ce3003a3891b69dadef54d7443746b02705a097bc4d71b8dbd8466d331612d65",
  },
  {
    label: "PreviewRightsThreshold",
    address: "a0ca6b795bf31eac4ef3586533ef99d2a1cbd55672bac3c2b8a2dc1493b1d9db",
    deployTx:
      "0060068afad8ea541e6df821f16ae4b8614cfc874b6cd3f699ae0dc9e4ef300ef3",
  },
] as const;
