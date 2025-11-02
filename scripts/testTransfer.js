const { 
  Connection, 
  PublicKey, 
  Transaction,
  Keypair,
  SystemProgram,
  sendAndConfirmTransaction
} = require('@solana/web3.js');
const {
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
} = require('@solana/spl-token');
const fs = require('fs');
const path = require('path');

// ✅ CONFIGURAÇÃO
const TOKEN_MINT = new PublicKey('9qp9VGUuoJSiVR2ssDSkwUg3Xw4yw4n5tTZEyXC7vrdc'); // Token35
const DESTINATION = new PublicKey('GzTrxGzuLKNviFWBRpx5ynPhEPU4vRZmLhuzJ2W5h3yw'); // Carteira de teste
const AMOUNT = 1_000_000; // 1 token (com 6 decimals)

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

async function testTransfer() {
  console.log('🔄 TESTANDO TRANSFER\n');
  console.log('Token Mint:', TOKEN_MINT.toBase58());
  console.log('Destino:', DESTINATION.toBase58());
  console.log('Quantidade:', AMOUNT / 1_000_000, 'tokens');
  console.log('');

  // 1. Carregar keypair (source)
  const keypairPath = path.join(process.env.HOME, '.config', 'solana', 'id.json');
  
  if (!fs.existsSync(keypairPath)) {
    console.error('❌ Keypair não encontrado em:', keypairPath);
    process.exit(1);
  }

  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  const payer = Keypair.fromSecretKey(new Uint8Array(keypairData));
  
  console.log('👤 Source (você):', payer.publicKey.toBase58());
  console.log('');

  // 2. Derivar ATAs
  const sourceATA = getAssociatedTokenAddressSync(
    TOKEN_MINT,
    payer.publicKey,
    false,
    TOKEN_2022_PROGRAM_ID
  );

  const destinationATA = getAssociatedTokenAddressSync(
    TOKEN_MINT,
    DESTINATION,
    false,
    TOKEN_2022_PROGRAM_ID
  );

  console.log('📌 ATAs:');
  console.log('  Source ATA:', sourceATA.toBase58());
  console.log('  Destination ATA:', destinationATA.toBase58());
  console.log('');

  // 3. Verificar saldo source
  try {
    const sourceBalance = await connection.getTokenAccountBalance(sourceATA);
    console.log('💰 Saldo atual:', sourceBalance.value.uiAmount, 'tokens');
    console.log('');

    if (sourceBalance.value.uiAmount === 0 || sourceBalance.value.uiAmount < AMOUNT / 1_000_000) {
      console.error('❌ Saldo insuficiente para transfer!');
      console.error('💡 Faça mint primeiro para sua carteira');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Erro ao verificar saldo:', error.message);
    console.error('💡 Sua ATA pode não existir. Faça mint primeiro.');
    process.exit(1);
  }

  // 4. Verificar se destination ATA existe
  const destinationAccountInfo = await connection.getAccountInfo(destinationATA);
  const needsDestinationATA = !destinationAccountInfo;

  if (needsDestinationATA) {
    console.log('⚠️  Destination ATA não existe. Será criada na transação.');
    console.log('');
  }

  // 5. Criar transação
  const transaction = new Transaction();

  // 5.1. Criar destination ATA se necessário
  if (needsDestinationATA) {
    const createATAIx = createAssociatedTokenAccountIdempotentInstruction(
      payer.publicKey,  // payer
      destinationATA,   // ata
      DESTINATION,      // owner
      TOKEN_MINT,       // mint
      TOKEN_2022_PROGRAM_ID
    );
    transaction.add(createATAIx);
    console.log('➕ Instrução: Criar Destination ATA');
  }

  // 5.2. Transfer
  const transferIx = createTransferCheckedInstruction(
    sourceATA,           // source
    TOKEN_MINT,          // mint
    destinationATA,      // destination
    payer.publicKey,     // owner
    AMOUNT,              // amount
    6,                   // decimals
    [],                  // multiSigners
    TOKEN_2022_PROGRAM_ID
  );
  transaction.add(transferIx);
  console.log('🔄 Instrução: Transfer');
  console.log('');

  // 6. Enviar transação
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

    console.log('✅ TRANSFER REALIZADO COM SUCESSO!');
    console.log('');
    console.log('🔍 Signature:', signature);
    console.log('🌐 Explorer:', `https://explorer.solana.com/tx/${signature}?cluster=devnet`);
    console.log('');

    // Verificar novo saldo
    const newSourceBalance = await connection.getTokenAccountBalance(sourceATA);
    const newDestBalance = await connection.getTokenAccountBalance(destinationATA);

    console.log('💰 Novos saldos:');
    console.log('  Source:', newSourceBalance.value.uiAmount, 'tokens');
    console.log('  Destination:', newDestBalance.value.uiAmount, 'tokens');
    console.log('');

  } catch (error) {
    console.error('❌ TRANSFER FALHOU!');
    console.error('');
    
    if (error.logs) {
      console.error('📋 Logs da transação:');
      error.logs.forEach(log => console.error('  ', log));
      console.error('');
    }
    
    console.error('💥 Erro:', error.message);
    console.error('');
    
    // Parse erros comuns
    if (error.message.includes('TokensLocked')) {
      console.error('💡 Tokens ainda estão bloqueados (lock ativo)!');
      console.error('   Possíveis soluções:');
      console.error('   1. Aguardar término do lock');
      console.error('   2. Ativar bypass global (toggle_exempt_lock)');
      console.error('   3. Adicionar conta à whitelist (add_exempt_transfer_account)');
    } else if (error.message.includes('transfer hook')) {
      console.error('💡 Erro no Transfer Hook!');
      console.error('   Execute: node scripts/checkTransferHook.js');
    } else if (error.message.includes('insufficient funds')) {
      console.error('💡 Saldo insuficiente de SOL para pagar fees');
      console.error('   Faça airdrop: solana airdrop 1 --url devnet');
    } else if (error.message.includes('custom program error: 0x1')) {
      console.error('💡 Erro genérico do programa');
      console.error('   Verifique os logs acima para detalhes');
    }
    
    process.exit(1);
  }
}

testTransfer()
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
