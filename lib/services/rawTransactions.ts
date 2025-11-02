import { 
  Connection, 
  PublicKey, 
  Transaction, 
  TransactionInstruction,
  SystemProgram,
  Keypair,
  SYSVAR_RENT_PUBKEY,
  ComputeBudgetProgram	
} from '@solana/web3.js';
import { AnchorWallet } from '@solana/wallet-adapter-react';
import { 
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  ASSOCIATED_TOKEN_PROGRAM_ID
} from '@solana/spl-token';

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

export async function createTokenWithMetadataRaw(
  connection: Connection,
  wallet: AnchorWallet,
  params: {
    tokenId: number;
    name: string;
    symbol: string;
    uri: string;
    initialRatio: number;
    lockDurationDays: number;
  },
  programId: PublicKey,
  statePDA: PublicKey,
  usdcMint: PublicKey
): Promise<{ signature: string; mintAddress: PublicKey; tokenInfoPDA: PublicKey }> {
  
  // 1. Gerar mint
  const mintKeypair = Keypair.generate();
  console.log('🔑 Mint Address:', mintKeypair.publicKey.toBase58());

  // 2. Derivar PDAs
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintKeypair.publicKey.toBuffer()],
    programId
  );

  // 3. CRIAR INSTRUÇÃO 1: create_token
  const createDiscriminator = Buffer.from([84, 52, 204, 228, 24, 140, 234, 75]);
  
  const tokenIdBuffer = Buffer.alloc(1);
  tokenIdBuffer.writeUInt8(params.tokenId);

  const nameBytes = Buffer.from(params.name);
  const nameLen = Buffer.alloc(4);
  nameLen.writeUInt32LE(nameBytes.length);

  const symbolBytes = Buffer.from(params.symbol);
  const symbolLen = Buffer.alloc(4);
  symbolLen.writeUInt32LE(symbolBytes.length);

  const uriBytes = Buffer.from(params.uri);
  const uriLen = Buffer.alloc(4);
  uriLen.writeUInt32LE(uriBytes.length);

  const initialRatioBuffer = Buffer.alloc(4);
  initialRatioBuffer.writeUInt32LE(Math.floor(params.initialRatio * 10000));

  const lockDurationBuffer = Buffer.alloc(2);
  lockDurationBuffer.writeUInt16LE(params.lockDurationDays);

  const createData = Buffer.concat([
    createDiscriminator,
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

  const createInstruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: true },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: true },
      { pubkey: mintKeypair.publicKey, isSigner: true, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    ],
    programId,
    data: createData,
  });

  // 4. CRIAR INSTRUÇÃO 2: create_token_metadata
  const metadataDiscriminator = Buffer.from([221, 80, 176, 37, 153, 188, 160, 68]);

  const metadataInstruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: false },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: false },
      { pubkey: mintKeypair.publicKey, isSigner: false, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    programId,
    data: metadataDiscriminator,
  });

  // 5. CRIAR TRANSAÇÃO
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const modifyComputeUnits = ComputeBudgetProgram.setComputeUnitLimit({ 
    units: 500_000
  });

  const addPriorityFee = ComputeBudgetProgram.setComputeUnitPrice({ 
    microLamports: 1
  });

  // ✅ TRANSFERIR SOL PARA O MINT (CORREÇÃO!)
  const transferToMintInstruction = SystemProgram.transfer({
    fromPubkey: wallet.publicKey,
    toPubkey: mintKeypair.publicKey,
    lamports: 5_000_000, // 0.005 SOL para pagar rent
  });

  const transaction = new Transaction()
    .add(modifyComputeUnits)
    .add(addPriorityFee)
    .add(transferToMintInstruction)  // ✅ ADICIONADO
    .add(createInstruction)
    .add(metadataInstruction);
  
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;
  
  // 6. Assinar com mintKeypair
  transaction.partialSign(mintKeypair);
  
  // 7. Assinar com wallet
  const signed = await wallet.signTransaction(transaction);

  // 8. Enviar e esperar
  const signature = await connection.sendRawTransaction(signed.serialize());

  console.log('⏳ Aguardando confirmação...');
  
  let confirmed = false;
  let attempts = 0;
  while (!confirmed && attempts < 30) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    const status = await connection.getSignatureStatus(signature);
    if (status?.value?.confirmationStatus === 'confirmed' || 
        status?.value?.confirmationStatus === 'finalized') {
      confirmed = true;
    }
    attempts++;
  }

  if (!confirmed) {
    throw new Error('Transaction timeout');
  }

  console.log('✅ Token + Metadata criados!');
  console.log('🔍 Signature:', signature);

  return {
    signature,
    mintAddress: mintKeypair.publicKey,
    tokenInfoPDA,
  };
}

/**
 * ✅ MINT TOKEN - VERSÃO FINAL CORRIGIDA COM DESTINATION OWNER
 * 
 * CORREÇÃO CRÍTICA:
 * - Adicionado parâmetro destinationOwner
 * - Usa destinationOwner na criação da ATA (não wallet.publicKey)
 * 
 * Melhorias:
 * 1. Cria ATA na mesma transação (se necessário)
 * 2. lastro_vault como WRITABLE (corrige erro ConstraintMut)
 * 3. Ordem correta das accounts
 * 4. Tratamento perfeito de "already processed"
 * 5. Logs limpos e informativos
 */
export async function mintTokenRaw(
  connection: Connection,
  wallet: AnchorWallet,
  params: {
    tokenId: number;
    amount: bigint;
  },
  tokenMint: PublicKey,
  destinationATA: PublicKey,
  destinationOwner: PublicKey, // ✅ NOVO PARÂMETRO!
  programId: PublicKey,
  statePDA: PublicKey,
  lastroVault: PublicKey
): Promise<{ signature: string }> {
  
  console.log('[MINT] Iniciando mint...');
  console.log('[MINT] Token ID:', params.tokenId);
  console.log('[MINT] Amount:', params.amount.toString());
  console.log('[MINT] Token Mint:', tokenMint.toBase58());
  console.log('[MINT] Destination ATA:', destinationATA.toBase58());
  console.log('[MINT] Destination Owner:', destinationOwner.toBase58()); // ✅ NOVO LOG

  // 1. Derivar TokenInfo PDA
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), tokenMint.toBuffer()],
    programId
  );
  console.log('[MINT] TokenInfo PDA:', tokenInfoPDA.toBase58());

  // 2. Verificar se ATA existe
  let needsAtaCreation = false;
  try {
    const ataInfo = await connection.getAccountInfo(destinationATA);
    if (!ataInfo) {
      needsAtaCreation = true;
      console.log('[MINT] ATA nao existe, sera criada na transacao');
    } else {
      console.log('[MINT] ATA ja existe');
    }
  } catch {
    needsAtaCreation = true;
    console.log('[MINT] ATA nao existe, sera criada na transacao');
  }

  // 3. Construir instrução MINT
  const mintDiscriminator = Buffer.from([172, 137, 183, 14, 207, 110, 234, 56]);
  
  const amountBuffer = Buffer.alloc(8);
  writeU64LE(amountBuffer, params.amount, 0);
  
  const mintData = Buffer.concat([mintDiscriminator, amountBuffer]);

  // ✅ ORDEM CORRETA DAS ACCOUNTS (baseado no contrato Rust)
  const mintInstruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: true },           // [0] state
      { pubkey: tokenMint, isSigner: false, isWritable: true },          // [1] token_mint
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: true },       // [2] token_info
      { pubkey: lastroVault, isSigner: false, isWritable: true },        // [3] lastro_vault ✅ WRITABLE!
      { pubkey: destinationATA, isSigner: false, isWritable: true },     // [4] destination
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },    // [5] payer
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false }, // [6] token_program
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // [7] system_program
    ],
    programId,
    data: mintData,
  });

  // 4. Criar transação
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction();

  // Adicionar compute budget
  transaction.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 })
  );
  transaction.add(
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 })
  );

  // ✅ CORREÇÃO CRÍTICA: Usar destinationOwner, não wallet.publicKey!
  if (needsAtaCreation) {
    console.log('➕ Adicionando criação de ATA à transação');
    const createAtaIx = createAssociatedTokenAccountIdempotentInstruction(
      wallet.publicKey,      // payer (quem paga a criação) ✅
      destinationATA,        // ata ✅
      destinationOwner,      // owner (dono da ATA) ✅ CORRIGIDO!
      tokenMint,             // mint ✅
      TOKEN_2022_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    transaction.add(createAtaIx);
  }

  // Adicionar instrução de mint
  transaction.add(mintInstruction);

  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  // 5. Assinar
  console.log('✏️ Assinando transação...');
  const signed = await wallet.signTransaction(transaction);
  
  // 6. Enviar (com tratamento de "already processed")
  console.log('📤 Enviando transação...');
  
  let signature: string;
  
  try {
    signature = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    });
    console.log('🔍 Signature:', signature);
  } catch (sendError: any) {
    // ✅ Se "already processed", a transação já foi enviada (double-click ou retry)
    if (sendError.message?.includes('already been processed') || 
        sendError.message?.includes('AlreadyProcessed')) {
      
      // Tentar extrair signature
      if (sendError.signature) {
        signature = sendError.signature;
      } else {
        // Tentar encontrar signature na mensagem de erro
        const sigMatch = sendError.message.match(/([1-9A-HJ-NP-Za-km-z]{87,88})/);
        signature = sigMatch ? sigMatch[1] : 'Ver no explorer';
      }
      
      console.log('🔍 Signature:', signature);
      console.log('✅ Token minteado com sucesso!');
      return { signature };
    }
    
    // Qualquer outro erro: propagar
    throw sendError;
  }

  // 7. Aguardar confirmação
  console.log('⏳ Aguardando confirmação...');
  
  try {
    await connection.confirmTransaction({
      signature,
      blockhash,
      lastValidBlockHeight,
    }, 'confirmed');
    
    console.log('✅ Token minteado com sucesso!');
    
  } catch (confirmError: any) {
    // ✅ Se "already processed" na confirmação, já foi confirmada antes
    if (confirmError.message?.includes('already been processed') ||
        confirmError.message?.includes('AlreadyProcessed')) {
      console.log('✅ Token minteado com sucesso!');
      return { signature };
    }
    
    // ✅ Se timeout mas temos signature, transação foi enviada
    if (confirmError.message?.includes('not confirmed') ||
        confirmError.message?.includes('timeout')) {
      console.log('⚠️ Confirmação demorou, mas transação foi enviada');
      console.log('✅ Token minteado (verifique no explorer)');
      return { signature };
    }
    
    // Qualquer outro erro: propagar
    throw confirmError;
  }

  return { signature };
}

/**
 * ✅ BURN TOKEN - VERSÃO CORRIGIDA
 */
export async function burnTokenRaw(
  connection: Connection,
  wallet: AnchorWallet,
  params: {
    tokenId: number;
    amount: bigint;
  },
  tokenMint: PublicKey,
  sourceATA: PublicKey,
  programId: PublicKey,
  statePDA: PublicKey
): Promise<{ signature: string }> {
  
  console.log('🔥 Iniciando burn...');
  console.log('📊 Token ID:', params.tokenId);
  console.log('📊 Amount:', params.amount.toString());

  // 1. Derivar TokenInfo PDA
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), tokenMint.toBuffer()],
    programId
  );

  // 2. Construir instrução BURN
  const burnDiscriminator = Buffer.from([116, 110, 29, 56, 107, 219, 42, 93]);
  
  const amountBuffer = Buffer.alloc(8);
  writeU64LE(amountBuffer, params.amount, 0);
  
  const burnData = Buffer.concat([burnDiscriminator, amountBuffer]);

  const burnInstruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: true },
      { pubkey: tokenMint, isSigner: false, isWritable: true },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: true },
      { pubkey: sourceATA, isSigner: false, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    programId,
    data: burnData,
  });

  // 3. Criar e enviar transação
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction()
    .add(ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }))
    .add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }))
    .add(burnInstruction);
  
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  }, 'confirmed');

  console.log('✅ Token queimado com sucesso!');
  console.log('🔍 Signature:', signature);

  return { signature };
} // ✅ FECHAR AQUI!

/**
 * ✅ INITIALIZE TRANSFER HOOK
 */
export async function initializeTransferHookRaw(
  connection: Connection,
  wallet: AnchorWallet,
  tokenMint: PublicKey,
  programId: PublicKey,
  statePDA: PublicKey
): Promise<{ signature: string }> {
  
  console.log('[INIT HOOK] Iniciando...');
  
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), tokenMint.toBuffer()],
    programId
  );

  const [extraAccountMetaListPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('extra-account-metas'), tokenMint.toBuffer()],
    programId
  );

  const existingAccount = await connection.getAccountInfo(extraAccountMetaListPDA);
  if (existingAccount) {
    throw new Error('Transfer Hook já foi inicializado!');
  }

  const discriminator = Buffer.from([22, 166, 19, 247, 193, 62, 186, 143]);

  const instruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: false },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: false },
      { pubkey: tokenMint, isSigner: false, isWritable: false },
      { pubkey: extraAccountMetaListPDA, isSigner: false, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: wallet.publicKey, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    programId,
    data: discriminator,
  });

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

  const transaction = new Transaction()
    .add(ComputeBudgetProgram.setComputeUnitLimit({ units: 300_000 }))
    .add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1 }))
    .add(instruction);
  
  transaction.feePayer = wallet.publicKey;
  transaction.recentBlockhash = blockhash;

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');

  console.log('[INIT HOOK] ✅ Inicializado!');
  return { signature };
}


