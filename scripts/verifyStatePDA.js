const { Connection, PublicKey } = require('@solana/web3.js');

// ✅ CONFIGURAÇÃO
const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

// Seeds comuns para testar
const POSSIBLE_SEEDS = [
  'protocol10',
  'protocol_10',
  'protocolv10',
  'v10',
  'state',
  'protocol',
];

async function verifyStatePDA() {
  console.log('🔍 VERIFICANDO STATE PDA\n');
  console.log('Program ID:', PROGRAM_ID.toBase58());
  console.log('');

  console.log('📋 Testando seeds possíveis:\n');

  for (const seed of POSSIBLE_SEEDS) {
    const [statePDA, bump] = PublicKey.findProgramAddressSync(
      [Buffer.from(seed)],
      PROGRAM_ID
    );

    console.log(`🔑 Seed: "${seed}"`);
    console.log(`   PDA: ${statePDA.toBase58()}`);
    console.log(`   Bump: ${bump}`);

    try {
      const accountInfo = await connection.getAccountInfo(statePDA);

      if (accountInfo) {
        console.log('   ✅ CONTA EXISTE!');
        console.log(`   📊 Tamanho: ${accountInfo.data.length} bytes`);
        console.log(`   💰 Lamports: ${accountInfo.lamports}`);
        console.log(`   👤 Owner: ${accountInfo.owner.toBase58()}`);
        
        // Tentar ler os dados básicos
        if (accountInfo.data.length >= 32 * 6) {
          const deployOwner = new PublicKey(accountInfo.data.slice(8, 40));
          const treasuryOwner = new PublicKey(accountInfo.data.slice(40, 72));
          const protocolAdmin = new PublicKey(accountInfo.data.slice(72, 104));
          const emergencyAdmin = new PublicKey(accountInfo.data.slice(104, 136));
          
          console.log('');
          console.log('   📌 Dados da conta State:');
          console.log('      Deploy Owner:', deployOwner.toBase58());
          console.log('      Treasury Owner:', treasuryOwner.toBase58());
          console.log('      Protocol Admin:', protocolAdmin.toBase58());
          console.log('      Emergency Admin:', emergencyAdmin.toBase58());
        }
        
        console.log('');
        console.log('   ✅ USE ESTA SEED NO SCRIPT!');
        console.log('');
        return { seed, pda: statePDA, bump };
      } else {
        console.log('   ❌ Conta não existe');
      }
    } catch (error) {
      console.log('   ❌ Erro ao verificar:', error.message);
    }
    
    console.log('');
  }

  console.log('❌ Nenhuma seed válida encontrada!');
  console.log('');
  console.log('💡 Possíveis causas:');
  console.log('   1. Protocolo não foi inicializado');
  console.log('   2. Seed personalizada diferente das testadas');
  console.log('   3. Network incorreta (devnet vs mainnet)');
  console.log('');
  console.log('🔧 Soluções:');
  console.log('   1. Verifique qual seed foi usada ao inicializar o protocolo');
  console.log('   2. Execute: anchor run initialize (se necessário)');
  console.log('   3. Verifique o arquivo lib/constants.ts no frontend');
  
  return null;
}

// Também verificar o PDA esperado do contexto
async function checkExpectedPDA() {
  const EXPECTED_STATE = new PublicKey('Bg61FLadCnchTkdFetWkYEC7KewmTG9rW4cxcCfPQmAP');
  
  console.log('');
  console.log('🎯 Verificando PDA esperado (do contexto):\n');
  console.log('   Endereço:', EXPECTED_STATE.toBase58());
  
  try {
    const accountInfo = await connection.getAccountInfo(EXPECTED_STATE);
    
    if (accountInfo) {
      console.log('   ✅ CONTA EXISTE!');
      console.log(`   📊 Tamanho: ${accountInfo.data.length} bytes`);
      console.log(`   👤 Owner: ${accountInfo.owner.toBase58()}`);
      
      // Verificar se o owner é o program correto
      if (accountInfo.owner.equals(PROGRAM_ID)) {
        console.log('   ✅ Owner correto (é o program)');
      } else {
        console.log('   ⚠️  Owner DIFERENTE do program!');
      }
      
      console.log('');
      console.log('   💡 Esta conta existe, mas você precisa descobrir qual seed foi usada.');
      console.log('      Verifique o código de inicialização do protocolo.');
    } else {
      console.log('   ❌ Conta NÃO existe!');
      console.log('');
      console.log('   💡 O protocolo pode não ter sido inicializado ainda.');
    }
  } catch (error) {
    console.log('   ❌ Erro:', error.message);
  }
}

verifyStatePDA()
  .then(result => checkExpectedPDA())
  .then(() => process.exit(0))
  .catch(error => {
    console.error('💥 Erro fatal:', error);
    process.exit(1);
  });
