import { 
  Connection, 
  PublicKey, 
  Transaction, 
  TransactionInstruction,
  SystemProgram,
  ComputeBudgetProgram,
} from '@solana/web3.js';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';

export async function mintTokenRaw(
  connection: Connection,
  wallet: AnchorWallet,
  params: {
    tokenId: number;
    amount: number;  // em lamports (já com decimals)
  },
  programId: PublicKey,
  statePDA: PublicKey,
  lastroVault: PublicKey,
  destinationTokenAccount: PublicKey
): Promise<{ signature: string }> {
  
  // 1. Derivar o TokenInfo PDA usando token_id
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('token_info'),
      Buffer.from([params.tokenId]),  // ✅ Usar token_id como seed
    ],
    programId
  );

  // 2. Construir instrução MINT
  const mintDiscriminator = Buffer.from([100, 210, 57, 113, 46, 69, 84, 209]);  // Substitua pelo discriminator real
  
  const amountBuffer = Buffer.alloc(8);
  amountBuffer.writeBigUInt64LE(BigInt(params.amount));
  
  const mintData = Buffer.concat([mintDiscriminator, amountBuffer]);

  const mintInstruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: true },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: destinationTokenAccount, isSigner: false, isWritable: true },
      { pubkey: lastroVault, isSigner: false, isWritable: false },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    programId,
    data: mintData,
  });

  // 3. Criar transaction
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction()
    .add(ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }))
    .add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }))
    .add(mintInstruction);
  
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');

  return { signature };
}
