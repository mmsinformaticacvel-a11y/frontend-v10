import { 
  Connection, 
  PublicKey, 
  Transaction, 
  TransactionInstruction,
  SystemProgram,
  Keypair,
  SYSVAR_RENT_PUBKEY
} from '@solana/web3.js';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';

function writeU64LE(buffer: Buffer, value: bigint, offset: number) {
  const low = Number(value & 0xFFFFFFFFn);
  const high = Number(value >> 32n);
  
  buffer.writeUInt32LE(low, offset);
  buffer.writeUInt32LE(high, offset + 4);
}

export async function depositCollateralRaw(
  connection: Connection,
  wallet: AnchorWallet,
  amount: number,
  treasuryUsdcAccount: PublicKey,
  lastroVault: PublicKey,
  usdcMint: PublicKey,
  state: PublicKey,
  programId: PublicKey,
  tokenProgram: PublicKey
): Promise<string> {
  const amountLamports = Math.floor(amount * 1_000_000);

  const discriminator = Buffer.from([156, 131, 142, 116, 146, 247, 162, 120]);
  const amountBuffer = Buffer.alloc(8);
  writeU64LE(amountBuffer, BigInt(amountLamports), 0);
  const data = Buffer.concat([discriminator, amountBuffer]);

  const keys = [
    { pubkey: state, isSigner: false, isWritable: false },
    { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
    { pubkey: treasuryUsdcAccount, isSigner: false, isWritable: true },
    { pubkey: lastroVault, isSigner: false, isWritable: true },
    { pubkey: usdcMint, isSigner: false, isWritable: false },
    { pubkey: tokenProgram, isSigner: false, isWritable: false },
  ];

  const instruction = new TransactionInstruction({
    keys,
    programId,
    data,
  });

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized');

  const transaction = new Transaction().add(instruction);
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  const signed = await wallet.signTransaction(transaction);
  
  const signature = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });
  
  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');
  
  return signature;
}

export async function withdrawCollateralRaw(
  connection: Connection,
  wallet: AnchorWallet,
  amount: number,
  destination: PublicKey,
  lastroVault: PublicKey,
  usdcMint: PublicKey,
  state: PublicKey,
  programId: PublicKey,
  tokenProgram: PublicKey
): Promise<string> {
  const amountLamports = Math.floor(amount * 1_000_000);

  const discriminator = Buffer.from([227, 104, 3, 48, 81, 220, 134, 240]);
  const amountBuffer = Buffer.alloc(8);
  writeU64LE(amountBuffer, BigInt(amountLamports), 0);
  const data = Buffer.concat([discriminator, amountBuffer]);

  const keys = [
    { pubkey: state, isSigner: false, isWritable: false },
    { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
    { pubkey: lastroVault, isSigner: false, isWritable: true },
    { pubkey: usdcMint, isSigner: false, isWritable: false },
    { pubkey: destination, isSigner: false, isWritable: true },
    { pubkey: tokenProgram, isSigner: false, isWritable: false },
  ];

  const instruction = new TransactionInstruction({
    keys,
    programId,
    data,
  });

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction().add(instruction);
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  const signed = await wallet.signTransaction(transaction);
  
  const signature = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });
  
  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');
  
  return signature;
}

// ✅ NOVA FUNÇÃO: Create Token
export async function createTokenRaw(
  connection: Connection,
  wallet: AnchorWallet,
  params: {
    tokenId: number;           // ✅ NOVO
    name: string;
    symbol: string;
    uri: string;
    initialRatio: number;
    lockDurationDays: number;  // ✅ NOVO
  },
  programId: PublicKey,
  statePDA: PublicKey,
  usdcMint: PublicKey
): Promise<{ signature: string; mintAddress: PublicKey; tokenInfoPDA: PublicKey }> {
  
  // 1. Gerar novo Keypair para o mint
  const mintKeypair = Keypair.generate();
  console.log('🔑 Mint Address:', mintKeypair.publicKey.toBase58());

  // 2. Derivar Token Info PDA
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintKeypair.publicKey.toBuffer()],
    programId
  );
  console.log('📋 Token Info PDA:', tokenInfoPDA.toBase58());

  // 3. ✅ Preparar dados da instrução (ORDEM CORRETA)
  const discriminator = Buffer.from([84, 52, 204, 228, 24, 140, 234, 75]);

  // token_id: u8
  const tokenIdBuffer = Buffer.alloc(1);
  tokenIdBuffer.writeUInt8(params.tokenId);

  // name: String
  const nameBytes = Buffer.from(params.name);
  const nameLen = Buffer.alloc(4);
  nameLen.writeUInt32LE(nameBytes.length);

  // symbol: String
  const symbolBytes = Buffer.from(params.symbol);
  const symbolLen = Buffer.alloc(4);
  symbolLen.writeUInt32LE(symbolBytes.length);

  // uri: String
  const uriBytes = Buffer.from(params.uri);
  const uriLen = Buffer.alloc(4);
  uriLen.writeUInt32LE(uriBytes.length);

  // initial_ratio: u32
  const initialRatioBuffer = Buffer.alloc(4);
  initialRatioBuffer.writeUInt32LE(params.initialRatio);

  // lock_duration_days: u16
  const lockDurationBuffer = Buffer.alloc(2);
  lockDurationBuffer.writeUInt16LE(params.lockDurationDays);

  const data = Buffer.concat([
    discriminator,
    tokenIdBuffer,
    nameLen,
    nameBytes,
    symbolLen,
    symbolBytes,
    uriLen,
    uriBytes,
    initialRatioBuffer,
    lockDurationBuffer,
  ]);

  // 4. Construir accounts
  const keys = [
   { pubkey: statePDA, isSigner: false, isWritable: true },              // state
   { pubkey: tokenInfoPDA, isSigner: false, isWritable: true },          // token_info
   { pubkey: mintKeypair.publicKey, isSigner: true, isWritable: true },  // mint
   { pubkey: wallet.publicKey, isSigner: true, isWritable: true },       // admin
   { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },// token_program
   { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
   { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },   // rent
  ];


  const instruction = new TransactionInstruction({
    keys,
    programId,
    data,
  });

  // 5. Buscar blockhash FRESCO
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction().add(instruction);
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;
  
  // 6. Assinar com mintKeypair
  transaction.partialSign(mintKeypair);
  
  // 7. Assinar com wallet
  const signed = await wallet.signTransaction(transaction);

  // 8. Enviar
  const signature = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });

  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');

  console.log('✅ Token criado com sucesso!');
  console.log('📝 Signature:', signature);

  return {
    signature,
    mintAddress: mintKeypair.publicKey,
    tokenInfoPDA,
  };
}
// ✅ NOVA FUNÇÃO: Inicializar Metadata do Token
export async function initializeTokenMetadata(
  connection: Connection,
  wallet: AnchorWallet,
  mintAddress: PublicKey,
  programId: PublicKey,
  statePDA: PublicKey
): Promise<string> {
  
  console.log('📋 Inicializando metadata do token...');
  console.log('🪙 Mint:', mintAddress.toBase58());

  // 1. Derivar Token Info PDA
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintAddress.toBuffer()],
    programId
  );

  // 2. Discriminator do IDL
  const discriminator = Buffer.from([43, 164, 58, 193, 28, 252, 97, 72]); // create_token_metadata

  const data = discriminator;

  // 3. Construir accounts
  const keys = [
    { pubkey: statePDA, isSigner: false, isWritable: false },
    { pubkey: tokenInfoPDA, isSigner: false, isWritable: false },
    { pubkey: mintAddress, isSigner: false, isWritable: true },
    { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
    { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
  ];

  const instruction = new TransactionInstruction({
    keys,
    programId,
    data,
  });

  // 4. Criar e enviar
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction().add(instruction);
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;
  
  const signed = await wallet.signTransaction(transaction);

  const signature = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });

  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');

  console.log('✅ Metadata inicializado!');
  console.log('📝 Signature:', signature);

  return signature;
}


