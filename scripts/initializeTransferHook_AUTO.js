const { 
  Connection, 
  PublicKey, 
  Transaction,
  TransactionInstruction,
  Keypair,
  SystemProgram,
  sendAndConfirmTransaction
} = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

// ✅ CONFIGURAÇÃO
const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const TOKEN_MINT = new PublicKey('9qp9VGUuoJSiVR2ssDSkwUg3Xw4yw4n5tTZEyXC7vrdc'); // Token35
const TOKEN_2022_PROGRAM_ID = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

// Seeds possíveis para testar
const POSSIBLE_SEEDS = [
  'protocol10',
  'protocol_10',
  'protocolv10',
  'v10',
  'state',
  'protocol',
];

/**
 * Descobre automaticamente qual seed foi usada para o State PDA
 */
async function findStatePDA() {
  console.log('🔍 Procurando State PDA...\n');

  for (const seed of POSSIBLE_SEEDS) {
    const [statePDA] = PublicKey.findProgramAddressSync(
      [Buffer.from(seed)],
      PROGRAM_ID
    );

    try {
      const accountInfo = await connection.getAccountInfo(statePDA);

      if (accountInfo && accountInfo.owner.equals(PROGRAM_ID)) {
        console.log('✅ State PDA encontrado!');
        console.log(`   Seed: "${seed}"`);
        console.log(`   Endereço: ${statePDA.toBase58()}`);
        console.log('');
        return { seed, pda: statePDA };
      }
    } catch (error) {
      // Continua tentando
    }
  }

  // Se não encontrou, tenta o endereço esperado do contexto
  const EXPECTED_STATE = new PublicKey('Bg61FLadCnchTkdFetWkYEC7KewmTG9rW4cxcCfPQmAP');
  const accountInfo = await connection.getAccountInfo(EXPECTED_STATE);
  
  if (accountInfo && accountInfo.owner.equals(PROGRAM_ID)) {
    console.log('✅ State PDA encontrado (usando endereço do contexto)!');
    console.log(`   Endereço: ${EXPECTED_STATE.toBase58()}`);
    console.log('   ⚠️  Seed desconhecida (não está na lista de possíveis)');
    console.log('');
    return { seed: 'UNKNOWN', pda: EXPECTED_STATE };
  }

  throw new Error('❌ State PDA não encontrado! O protocolo pode não estar inicializado.');
}

async function initializeTransferHook() {
  console.log('🚀 INICIALIZANDO TRANSFER HOOK (AUTO)\n');
  console.log('Token Mint:', TOKEN_MINT.toBase58());
  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('');

  // 1. Carregar keypair
  const keypairPath = path.join(process.env.HOME, '.config', 'solana', 'id.json');
  
  if (!fs.existsSync(keypairPath)) {
    console.error('❌ Keypair não encontrado em:', keypairPath);
    console.error('💡 Configure com: solana-keygen new');
    process.exit(1);
  }

  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  const payer = Keypair.fromSecretKey(new Uint8Array(keypairData));
  
  console.log('👤 Carteira:', payer.publicKey.toBase58());
  console.log('');

  // 2. ✅ Descobrir State PDA automaticamente
  let statePDA;
  try {
    const result = await findStatePDA();
    statePDA = result.pda;
  } catch (error) {
    console.error(error.message);
    console.error('');
    console.error('🔧 Soluções:');
    console.error('   1. Verifique se o protocolo foi inicializado');
    console.error('   2. Execute: anchor run initialize');
    console.error('   3. Verifique a network (devnet vs mainnet)');
    process.exit(1);
  }

  // 3. Verificar se a carteira é o protocol_admin
  try {
    const stateAccountInfo = await connection.getAccountInfo(statePDA);
    
    if (stateAccountInfo && stateAccountInfo.data.length >= 104) {
      // Ler protocol_admin do State (offset 72)
      const protocolAdmin = new PublicKey(stateAccountInfo.data.slice(72, 104));
      
      console.log('📌 Protocol Admin no State:', protocolAdmin.toBase58());
      console.log('');
      
      if (!protocolAdmin.equals(payer.publicKey)) {
        console.error('❌ ERRO: Você não é o protocol_admin!');
        console.error('');
        console.error('   Sua carteira:', payer.publicKey.toBase58());
        console.error('   Protocol Admin:', protocolAdmin.toBase58());
        console.error('');
        console.error('💡 Soluções:');
        console.error('   1. Use a carteira do protocol_admin via Phantom');
        console.error('   2. Ou atualize o protocol_admin com a função update_protocol_admin');
        console.error('');
        console.error('⚠️  Como esta função requer assinatura do protocol_admin,');
        console.error('    você precisa executá-la via frontend com Phantom conectada.');
        process.exit(1);
      }
      
      console.log('✅ Você é o protocol_admin!');
      console.log('');
    }
  } catch (error) {
    console.log('⚠️  Não foi possível verificar protocol_admin:', error.message);
    console.log('   Continuando mesmo assim...');
    console.log('');
  }

  // 4. Derivar outros PDAs
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), TOKEN_MINT.toBuffer()],
    PROGRAM_ID
  );

  const [extraAccountMetaListPDA] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('extra-account-metas'),
      TOKEN_MINT.toBuffer(),
    ],
    PROGRAM_ID
  );

  console.log('📌 PDAs:');
  console.log('  State:', statePDA.toBase58());
  console.log('  Token Info:', tokenInfoPDA.toBase58());
  console.log('  Extra Account Meta List:', extraAccountMetaListPDA.toBase58());
  console.log('');

  // 5. Verificar se já existe
  const existingAccount = await connection.getAccountInfo(extraAccountMetaListPDA);
  if (existingAccount) {
    console.log('⚠️  Transfer Hook JÁ foi inicializado!');
    console.log('   Tamanho da conta:', existingAccount.data.length, 'bytes');
    console.log('');
    console.log('💡 Se transfers ainda falham, o problema NÃO é o hook.');
    console.log('   Verifique:');
    console.log('   1. Lock duration (Token35 tem 0 dias)');
    console.log('   2. Bypass global (toggle_exempt_lock)');
    console.log('   3. Whitelist (add_exempt_transfer_account)');
    console.log('');
    console.log('✅ Teste um transfer com: node scripts/testTransfer.js');
    return;
  }

  // 6. Criar instrução initialize_transfer_hook
  // Discriminator: sha256("global:initialize_transfer_hook")[0..8]
  const discriminator = Buffer.from([22, 166, 19, 247, 193, 62, 186, 143]);

  const instruction = new TransactionInstruction({
    keys: [
      { pubkey: statePDA, isSigner: false, isWritable: false },
      { pubkey: tokenInfoPDA, isSigner: false, isWritable: false },
      { pubkey: TOKEN_MINT, isSigner: false, isWritable: false },
      { pubkey: extraAccountMetaListPDA, isSigner: false, isWritable: true },
      { pubkey: payer.publicKey, isSigner: true, isWritable: true }, // protocol_admin
      { pubkey: payer.publicKey, isSigner: true, isWritable: true }, // payer
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    programId: PROGRAM_ID,
    data: discriminator,
  });

  // 7. Criar e enviar transação
  const transaction = new Transaction().add(instruction);

  console.log('📤 Enviando transação...');
  console.log('');

  try {
    const signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [payer],
      {
        commitment: 'confirmed',
        skipPreflight: false,
      }
    );

    console.log('✅ TRANSFER HOOK INICIALIZADO COM SUCESSO!');
    console.log('');
    console.log('🔗 Signature:', signature);
    console.log('🌐 Explorer:', `https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    console.log('');
    console.log('✅ Agora você pode transferir tokens normalmente!');
    console.log('💡 Teste com: node scripts/testTransfer.js');
    console.log('');

  } catch (error) {
    console.error('❌ Erro ao inicializar Transfer Hook:');
    console.error('');
    
    if (error.logs) {
      console.error('📋 Logs da transação:');
      error.logs.forEach(log => console.error('  ', log));
      console.error('');
    }
    
    console.error('💥 Erro:', error.message);
    console.error('');
    
    // Parse erros comuns
    if (error.message.includes('ConstraintHasOne') || error.message.includes('0xbc4')) {
      console.error('💡 Você não é o protocol_admin!');
      console.error('   Esta função precisa ser executada pelo protocol_admin.');
      console.error('');
      console.error('🔧 Soluções:');
      console.error('   1. Use a carteira protocol_admin via Phantom');
      console.error('   2. Crie uma função no frontend para chamar initialize_transfer_hook');
      console.error('   3. Ou atualize o protocol_admin para sua carteira CLI');
    } else if (error.message.includes('already in use')) {
      console.error('💡 A conta já existe (hook já inicializado)');
    } else if (error.message.includes('insufficient funds')) {
      console.error('💡 Saldo insuficiente. Faça airdrop:');
      console.error('   solana airdrop 1', payer.publicKey.toBase58(), '--url devnet');
    } else if (error.message.includes('AccountNotInitialized')) {
      console.error('💡 Conta State não está inicializada!');
      console.error('   Execute: anchor run initialize');
    }
    
    process.exit(1);
  }
}

initializeTransferHook()
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
