const { Connection, PublicKey } = require('@solana/web3.js');

// ✅ CONFIGURAÇÃO
const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const TOKEN_MINT = new PublicKey('9qp9VGUuoJSiVR2ssDSkwUg3Xw4yw4n5tTZEyXC7vrdc'); // Token35
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

async function checkTransferHook() {
  console.log('🔍 VERIFICANDO TRANSFER HOOK\n');
  console.log('Token Mint:', TOKEN_MINT.toBase58());
  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('');

  // 1. Derivar Extra Account Meta List PDA
  const [extraAccountMetaListPDA] = PublicKey.findProgramAddressSync(
    [
      Buffer.from('extra-account-metas'),
      TOKEN_MINT.toBuffer(),
    ],
    PROGRAM_ID
  );

  console.log('📌 Extra Account Meta List PDA:', extraAccountMetaListPDA.toBase58());
  console.log('');

  // 2. Verificar se a conta existe
  try {
    const accountInfo = await connection.getAccountInfo(extraAccountMetaListPDA);

    if (!accountInfo) {
      console.log('❌ TRANSFER HOOK NÃO INICIALIZADO!');
      console.log('');
      console.log('📋 Isso significa:');
      console.log('  - A conta Extra Account Meta List não existe');
      console.log('  - Transfers vão FALHAR');
      console.log('  - Você precisa chamar initialize_transfer_hook');
      console.log('');
      console.log('🔧 Solução:');
      console.log('  - Execute o script: node scripts/initializeTransferHook.js');
      console.log('');
      return false;
    }

    console.log('✅ TRANSFER HOOK INICIALIZADO!');
    console.log('');
    console.log('📊 Informações da conta:');
    console.log('  - Tamanho:', accountInfo.data.length, 'bytes');
    console.log('  - Owner:', accountInfo.owner.toBase58());
    console.log('  - Lamports:', accountInfo.lamports);
    console.log('');

    // 3. Tentar parsear os dados (básico)
    const data = accountInfo.data;
    
    if (data.length > 8) {
      // Verificar discriminator (primeiros 8 bytes)
      const discriminator = data.slice(0, 8).toString('hex');
      console.log('📝 Discriminator:', discriminator);
      
      // Tentar ler número de contas extras (offset 8, u32)
      if (data.length >= 12) {
        const numAccounts = data.readUInt32LE(8);
        console.log('📊 Número de contas extras:', numAccounts);
      }
    }

    console.log('');
    console.log('✅ Transfer Hook está OK!');
    console.log('💡 Se transfers ainda falham, pode ser:');
    console.log('   1. Lock ainda ativo');
    console.log('   2. Bypass global desativado');
    console.log('   3. Conta não está na whitelist');
    console.log('');

    return true;

  } catch (error) {
    console.error('❌ Erro ao verificar:', error.message);
    return false;
  }
}

checkTransferHook()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
