const { Connection, PublicKey } = require('@solana/web3.js');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

async function checkTokens() {
  const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  
  console.log('🔍 VERIFICANDO TOKENS 30 E 31...\n');
  
  const accounts = await conn.getProgramAccounts(PROGRAM_ID);
  console.log('📊 Total de contas no programa:', accounts.length);
  
  let found30 = false;
  let found31 = false;
  
  for (const { pubkey, account } of accounts) {
    const data = account.data;
    
    // Procurar Token ID 30 (lido no offset 41 após o discriminator e mint)
    if (data.length > 41) {
      const possibleId = data.readUInt8(41);
      if (possibleId === 30) {
        console.log('\\n✅ TOKEN ID 30 ENCONTRADO!');
        console.log('📌 Conta:', pubkey.toBase58());
        found30 = true;
      }
      if (possibleId === 31) {
        console.log('\\n✅ TOKEN ID 31 ENCONTRADO!');
        console.log('📌 Conta:', pubkey.toBase58());
        found31 = true;
      }
    }
  }
  
  if (!found30) console.log('\\n❌ Token ID 30 não encontrado');
  if (!found31) console.log('\\n❌ Token ID 31 não encontrado');
  
  console.log('\\n📋 Listando TODOS os tokens encontrados:');
  for (const { account } of accounts) {
    if (account.data.length > 41) {
      const tokenId = account.readUInt8(41);
      console.log('Token ID:', tokenId);
    }
  }
}

checkTokens();

