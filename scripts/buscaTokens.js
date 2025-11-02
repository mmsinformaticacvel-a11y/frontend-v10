const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

const TARGET_MINTS = [
  'ChxV6aPKs4mZ38WBVEqMQkNuLwvVhVda25R9oxfAJ2Hq',
  'HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq'
];

async function findTokens() {
  console.log('🔍 Buscando os tokens ID 14 e 15...\n');

  const accounts = await connection.getProgramAccounts(PROGRAM_ID);

  for (const { pubkey, account } of accounts) {
    const data = account.data;
    
    // Procurar o mint (32 bytes) nos dados
    for (let i = 0; i < data.length - 32; i++) {
      const possibleMint = new PublicKey(data.slice(i, i + 32));
      const mintStr = possibleMint.toBase58();
      
      if (TARGET_MINTS.includes(mintStr)) {
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`✅ ENCONTRADO!`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`🔗 Mint: ${mintStr}`);
        console.log(`📌 PDA: ${pubkey.toBase58()}`);
        console.log(`📍 Posição do mint nos dados: byte ${i}`);
        
        // Tentar ler token_id antes do mint (4 bytes)
        if (i >= 4) {
          const tokenId = data.readUInt32LE(i - 4);
          console.log(`🆔 Possível Token ID (4 bytes antes): ${tokenId}`);
        }
        
        console.log('');
        break;
      }
    }
  }
}

findTokens();
