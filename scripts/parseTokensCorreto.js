const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

function readString(buffer, offset) {
  const length = buffer.readUInt32LE(offset);
  offset += 4;
  const str = buffer.slice(offset, offset + length).toString('utf8');
  return { value: str, newOffset: offset + length };
}

async function parseTokens() {
  console.log('🔍 PARSEANDO TOKENS CORRETAMENTE\n');
  
  const accounts = await conn.getProgramAccounts(PROGRAM_ID);
  console.log(`📊 Total de contas: ${accounts.length}\n`);
  
  const tokens = [];
  
  for (const { pubkey, account } of accounts) {
    try {
      const data = account.data;
      
      // ✅ LAYOUT DO RUST:
      // 8 bytes = discriminator
      // 1 byte = token_id
      // 32 bytes = mint (Pubkey)
      // 4 bytes = name length
      // N bytes = name
      // etc
      
      let offset = 0;
      
      // Discriminator (8 bytes)
      const discriminator = data.slice(0, 8).toString('hex');
      offset += 8;
      
      // Token ID (1 byte)
      const tokenId = data.readUInt8(offset);
      offset += 1;
      
      // Mint (32 bytes)
      const mint = new PublicKey(data.slice(offset, offset + 32));
      offset += 32;
      
      // Name (String)
      const name = readString(data, offset);
      offset = name.newOffset;
      
      // Symbol (String)
      const symbol = readString(data, offset);
      offset = symbol.newOffset;
      
      // URI (String)
      const uri = readString(data, offset);
      offset = uri.newOffset;
      
      tokens.push({
        tokenId,
        name: name.value,
        symbol: symbol.value,
        uri: uri.value,
        mint: mint.toBase58(),
        pda: pubkey.toBase58(),
        dataSize: data.length,
      });
    } catch (e) {
      // Ignorar contas que não conseguimos parsear
    }
  }
  
  // Ordenar por Token ID
  tokens.sort((a, b) => a.tokenId - b.tokenId);
  
  console.log('✅ TOKENS ENCONTRADOS:\n');
  
  for (const token of tokens) {
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🪙 Token ID: ${token.tokenId}`);
    console.log(`📝 Nome: "${token.name}"`);
    console.log(`🔤 Símbolo: "${token.symbol}"`);
    console.log(`🔗 Mint: ${token.mint}`);
    console.log(`🖼️  URI: ${token.uri}`);
    console.log(`📌 PDA: ${token.pda}`);
    console.log('');
  }
  
  console.log(`\n📊 RESUMO: ${tokens.length} tokens encontrados`);
  console.log(`IDs: [${tokens.map(t => t.tokenId).join(', ')}]`);
}

parseTokens().catch(console.error);
