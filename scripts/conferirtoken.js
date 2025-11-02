const { Connection, PublicKey } = require('@solana/web3.js');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

async function validate() {
  const mint = new PublicKey('254y5g6WY7X12uE5j6cyBN9L6jgad51dzJ8FEXtcjMAd');
  
  console.log('🔍 VALIDANDO TOKEN 20...\n');
  
  try {
    // 1. Verificar se o mint existe
    const mintInfo = await conn.getParsedAccountInfo(mint);
    console.log('✅ Mint encontrado na blockchain');
    console.log('📊 Lamports:', mintInfo.value.lamports);
    console.log('👤 Owner:', mintInfo.value.owner.toBase58());
    
    // 2. Buscar nos PDAs do programa
    const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
    const accounts = await conn.getProgramAccounts(PROGRAM_ID);
    
    let found = false;
    for (const { pubkey, account } of accounts) {
      const data = account.data;
      const mintBytes = mint.toBytes();
      
      // Procurar mint nos dados
      for (let i = 0; i < data.length - 32; i++) {
        if (Buffer.compare(data.slice(i, i + 32), mintBytes) === 0) {
          console.log('\n✅ TOKEN ENCONTRADO NO PROGRAMA!');
          console.log('📌 Conta PDA:', pubkey.toBase58());
          console.log('📏 Tamanho da conta:', account.data.length, 'bytes');
          found = true;
          break;
        }
      }
      if (found) break;
    }
    
    if (!found) {
      console.log('\n❌ Token NÃO foi salvo no programa!');
    }
    
  } catch (e) {
    console.error('❌ Erro:', e.message);
  }
}

validate();
