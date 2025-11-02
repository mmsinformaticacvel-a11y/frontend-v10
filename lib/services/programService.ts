import { AnchorProvider, Program, BN } from '@coral-xyz/anchor';  // ← Adicionar BN
import { Connection, PublicKey } from '@solana/web3.js';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import { getConfig } from '../constants';
import { IDL } from './idl';

export function getProgram(wallet: AnchorWallet, connection?: Connection) {
  const config = getConfig();
  const conn = connection || new Connection(config.rpcEndpoint, 'confirmed');

  const provider = new AnchorProvider(conn, wallet, {
    commitment: 'confirmed',
  });

  const program = new Program(
    IDL as any,
    config.programId,
    provider
  );

  return program;
}

export async function depositCollateralTx(
  program: Program,
  amount: number,
  treasuryUsdcAccount: PublicKey,
  lastroVault: PublicKey,
  usdcMint: PublicKey,
  state: PublicKey,
  treasuryOwner: PublicKey,
  tokenProgram: PublicKey
) {
  // Usar BN em vez de BigInt
  const amountLamports = new BN(Math.floor(amount * 1_000_000));
  
  const tx = await program.methods
    .depositCollateral(amountLamports)  // ← BN object
    .accounts({
      state,
      treasuryOwner,
      treasuryUsdcAccount,
      lastroVault,
      usdcMint,
      tokenProgram,
    })
    .rpc();
  
  return tx;
}

export async function withdrawCollateralTx(
  program: Program,
  amount: number,
  destination: PublicKey,
  lastroVault: PublicKey,
  usdcMint: PublicKey,
  state: PublicKey,
  treasuryOwner: PublicKey,
  tokenProgram: PublicKey
) {
  // Usar BN em vez de BigInt
  const amountLamports = new BN(Math.floor(amount * 1_000_000));
  
  const tx = await program.methods
    .treasuryWithdrawCollateral(amountLamports)
    .accounts({
      state,
      treasuryOwner,
      lastroVault,
      usdcMint,
      destination,
      tokenProgram,
    })
    .rpc();
  
  return tx;
}

