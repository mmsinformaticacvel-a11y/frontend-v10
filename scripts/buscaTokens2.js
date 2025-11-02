
const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

async function findTokenInfo() {
  console.log('🔍 Buscando informações dos tokens criados...\n');

  const accounts = await connection.getProgramAccounts(PROGRAM_ID);
  
  const targetMints = [
    'ChxV6aPKs4mZ38WBVEqMQkNuLwvVhVda25R9oxfAJ2Hq',
    'HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq'
  ];

  for (const mintStr of targetMints) {
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🔍 Procurando: ${mintStr}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    
    const mintPubkey = new PublicKey(mintStr);
    const mintBytes = mintPubkey.toBytes();
    
    for (const { pubkey, account } of accounts) {
      const data = account.data;
      
      // Procurar o mint nos dados
      for (let i = 0; i < data.length - 32; i++) {
        const slice = data.slice(i, i + 32);
        
        if (Buffer.compare(slice, mintBytes) === 0) {
          console.log(`✅ ENCONTRADO na conta: ${pubkey.toBase58()}`);
          console.log(`📍 Posição do mint: byte ${i}`);
          
          // ✅ O mint está no byte 9, então:
          // Byte 0-7: Discriminator
          // Byte 8: ??? (parece ser padding ou algo mais)
          // Byte 9-40: Mint (32 bytes)
          // Depois vem: token_id, name, symbol, uri, etc.
          
          let offset = i + 32; // Começar DEPOIS do mint
          
          console.log(`\n📝 Lendo dados DEPOIS do mint:`);
          
          try {
            // Token ID (u32) - 4 bytes
            const tokenId = data.readUInt32LE(offset);
            console.log(`  Token ID: ${tokenId}`);
            offset += 4;
            
            // Name (String)
            const nameLen = data.readUInt32LE(offset);
            offset += 4;
            if (nameLen < 1000) { // Validação
              const name = data.slice(offset, offset + nameLen).toString('utf8');
              console.log(`  Nome: "${name}"`);
              offset += nameLen;
              
              // Symbol (String)
              const symbolLen = data.readUInt32LE(offset);
              offset += 4;
              if (symbolLen < 1000) {
                const symbol = data.slice(offset, offset + symbolLen).toString('utf8');
                console.log(`  Símbolo: "${symbol}"`);
                offset += symbolLen;
                
                // URI (String)
                const uriLen = data.readUInt32LE(offset);
                offset += 4;
                if (uriLen < 2000) {
                  const uri = data.slice(offset, offset + uriLen).toString('utf8');
                  console.log(`  URI: "${uri}"`);
                }
              }
            }
          } catch (e) {
            console.log(`  ⚠️ Erro ao ler: ${e.message}`);
          }
          
          console.log('');
          break;
        }
      }
    }
  }
}

findTokenInfo();
