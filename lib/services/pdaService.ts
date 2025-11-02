import { PublicKey } from '@solana/web3.js';
import { PROGRAM_ID, STATE_SEED } from '../constants';

/**
 * Deriva Token Info PDA usando token_mint (correção crítica!)
 */
export function deriveTokenInfoPDA(tokenMint: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), tokenMint.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Deriva Extra Account Meta List PDA para Transfer Hook
 */
export function deriveExtraAccountMetaListPDA(tokenMint: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('extra-account-metas'), tokenMint.toBuffer()],
    PROGRAM_ID
  );
}

/**
 * Deriva State PDA
 */
export function deriveStatePDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(STATE_SEED)],
    PROGRAM_ID
  );
}
