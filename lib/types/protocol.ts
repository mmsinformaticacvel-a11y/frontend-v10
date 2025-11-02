import { PublicKey } from '@solana/web3.js';

export interface ProtocolState {
  deployOwner: PublicKey;
  treasuryOwner: PublicKey;
  protocolAdmin: PublicKey;
  emergencyAdmin: PublicKey;
  usdcMint: PublicKey;
  lastroVault: PublicKey;
  paused: boolean;
  isExemptFromLock: boolean;
  bump: number;
  seed: string;
  tokensCreated: number[];
}

export interface TokenInfo {
  tokenId: number;
  mint: PublicKey;
  name: string;
  symbol: string;
  uri: string;
  decimals: number;
  supply: bigint;
  launchTimestamp: bigint;
  collateralRatio: number;
  lockDurationSeconds: bigint;
  exemptTransferAccounts: PublicKey[];
  bump: number;
}
