const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

function readString(buffer, offset) {
  const length = buffer.readUInt32LE(offset);
  offset += 4;
  const str = buffer.slice(offset, offset + length).toString('utf8');
  return { value: str, newOffset: offset + length };
}

function parseTokenInfo(data) {
  try {
    let offset = 8; // Discriminator
    
    // ✅ IMPORTANTE: O mint está no byte 9, então o token_id deve estar logo depois do discriminator
    // Vamos tentar ler diferentes posições
    
    console.log(`Tentando diferentes offsets...`);
    
    // Tentar offset 8 (logo após discriminator)
    const tokenIdOption1 = data.readUInt32LE(8);
    console.log(`  Offset 8: ${tokenIdOption1}`);
    
    // Tentar offset 9 (1 byte deslocado)
    const tokenIdOption2 = data.readUInt32LE(9);
    console.log(`  Offset 9: ${tokenIdOption2}`);
    
    // O mint está no byte 9 + algum offset
    // Vamos buscar o mint diretamente
    for (let i = 8; i < 100; i++) {
      if (data.length >= i + 32) {
        const possibleMint = new PublicKey(data.slice(i, i + 32));
        const mintStr = possibleMint.toBase58();
        
        // Se parece com um pubkey válido
        if (mintStr.match(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)) {
          console.log(`  Mint encontrado no byte ${i}: ${mintStr}`);
          
          // Token ID deve estar alguns bytes antes do mint
          if (i >= 4) {
            const tokenIdBefore4 = data.readUInt32LE(i - 4);
            console.log(`    Token ID 4 bytes antes: ${tokenIdBefore4}`);
          }
          
          break;
        }
      }
    }
    
    return null;
  } catch (error) {
    return null;
  }
}

async function analyzeAccounts() {
  const accounts = await connection.getProgramAccounts(PROGRAM_ID);
  
  console.log('🔍 Analisando estrutura das contas TokenInfo:\n');
  
  for (let i = 0; i < Math.min(accounts.length, 2); i++) {
    const { pubkey, account } = accounts[i];
    
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`CONTA #${i + 1}: ${pubkey.toBase58()}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    
    parseTokenInfo(account.data);
    
    console.log('');
  }
}

analyzeAccounts();
