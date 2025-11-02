export const IDL = {
  "version": "0.1.0",
  "name": "protocol_10",
  "instructions": [
    {
      "name": "depositCollateral",
      "accounts": [
        { "name": "state", "isMut": false, "isSigner": false },
        { "name": "treasuryOwner", "isMut": true, "isSigner": true },
        { "name": "treasuryUsdcAccount", "isMut": true, "isSigner": false },
        { "name": "lastroVault", "isMut": true, "isSigner": false },
        { "name": "usdcMint", "isMut": false, "isSigner": false },
        { "name": "tokenProgram", "isMut": false, "isSigner": false }
      ],
      "args": [
        { "name": "amount", "type": "u64" }
      ]
    },
    {
      "name": "treasuryWithdrawCollateral",
      "accounts": [
        { "name": "state", "isMut": false, "isSigner": false },
        { "name": "treasuryOwner", "isMut": true, "isSigner": true },
        { "name": "lastroVault", "isMut": true, "isSigner": false },
        { "name": "usdcMint", "isMut": false, "isSigner": false },
        { "name": "destination", "isMut": true, "isSigner": false },
        { "name": "tokenProgram", "isMut": false, "isSigner": false }
      ],
      "args": [
        { "name": "amount", "type": "u64" }
      ]
    }
  ]
};

export type Protocol10 = typeof IDL;
