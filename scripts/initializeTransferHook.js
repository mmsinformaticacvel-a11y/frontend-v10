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

async function initializeTransferHook() {
  console.log('🚀 INICIALIZANDO TRANSFER HOOK\n');
  console.log('Token Mint:', TOKEN_MINT.toBase58());
  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('');

  // 1. Carregar keypair do protocol admin
  const keypairPath = path.join(process.env.HOME, '.config', 'solana', 'id.json');
  
  if (!fs.existsSync(keypairPath)) {
    console.error('❌ Keypair não encontrado em:', keypairPath);
    console.error('💡 Configure com: solana-keygen new');
    process.exit(1);
  }

  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  const payer = Keypair.fromSecretKey(new Uint8Array(keypairData));
  
  console.log('👤 Protocol Admin:', payer.publicKey.toBase58());
  console.log('');

  // 2. Derivar PDAs
  const [statePDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('protocol10')],
    PROGRAM_ID
  );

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

  // 3. Verificar se já existe
  const existingAccount = await connection.getAccountInfo(extraAccountMetaListPDA);
  if (existingAccount) {
    console.log('⚠️  Transfer Hook JÁ foi inicializado!');
    console.log('   Tamanho da conta:', existingAccount.data.length, 'bytes');
    console.log('');
    console.log('💡 Se transfers ainda falham, o problema NÃO é o hook.');
    console.log('   Verifique:');
    console.log('   1. Lock duration');
    console.log('   2. Bypass global');
    console.log('   3. Whitelist');
    return;
  }

  // 4. Criar instrução initialize_transfer_hook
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

  // 5. Criar e enviar transação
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
    console.log('🔍 Signature:', signature);
    console.log('🌐 Explorer:', `https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    console.log('');
    console.log('💡 Agora você pode transferir tokens normalmente!');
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
    if (error.message.includes('ConstraintHasOne')) {
      console.error('💡 Você não é o protocol_admin!');
    } else if (error.message.includes('already in use')) {
      console.error('💡 A conta já existe (hook já inicializado)');
    } else if (error.message.includes('insufficient funds')) {
      console.error('💡 Saldo insuficiente. Faça airdrop:');
      console.error('   solana airdrop 1', payer.publicKey.toBase58(), '--url devnet');
    }
    
    process.exit(1);
  }
}

initializeTransferHook()
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });

