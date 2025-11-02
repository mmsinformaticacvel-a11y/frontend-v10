const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

function readString(buffer, offset) {
  const length = buffer.readUInt32LE(offset);
  offset += 4;
  const str = buffer.slice(offset, offset + length).toString('utf8');
  return { value: str, newOffset: offset + length };
}

function parseTokenInfo(data, accountAddress) {
  try {
    // Discriminator (8 bytes)
    const discriminator = data.slice(0, 8).toString('hex');
    
    // Se não for TokenInfo, retorna null
    if (discriminator !== '6da2347d4da625ca') {
      return null;
    }
    
    // Byte 8: ??? (padding/enum)
    let offset = 9; // Pular para o mint
    
    // Mint (32 bytes)
    const mint = new PublicKey(data.slice(offset, offset + 32));
    offset += 32;
    
    // Token ID (u32 - 4 bytes)
    const tokenId = data.readUInt32LE(offset);
    offset += 4;
    
    // Name (String)
    const name = readString(data, offset);
    offset = name.newOffset;
    
    // Symbol (String)
    const symbol = readString(data, offset);
    offset = symbol.newOffset;
    
    // URI (String)
    const uri = readString(data, offset);
    offset = uri.newOffset;
    
    // Initial Ratio (u64 - 8 bytes)
    const initialRatio = Number(data.readBigUInt64LE(offset));
    offset += 8;
    
    // Lock Duration (u16 - 2 bytes)
    const lockDurationDays = data.readUInt16LE(offset);
    offset += 2;
    
    // Created At (i64 - 8 bytes)
    const createdAt = Number(data.readBigInt64LE(offset));
    
    return {
      accountAddress,
      tokenId,
      name: name.value,
      symbol: symbol.value,
      uri: uri.value,
      mint: mint.toBase58(),
      initialRatio: initialRatio / 10000,
      lockDurationDays,
      createdAt: new Date(createdAt * 1000),
      isValid: name.value.length > 0 && symbol.value.length > 0 && uri.value.length > 0
    };
  } catch (error) {
    console.log(`⚠️ Erro ao parsear: ${error.message}`);
    return null;
  }
}

async function listAllTokensComplete() {
  console.log('🔍 ANÁLISE COMPLETA DE TODOS OS TOKENS\n');
  console.log('═══════════════════════════════════════════════════════════════\n');

  try {
    const accounts = await connection.getProgramAccounts(PROGRAM_ID);
    
    const tokens = [];
    
    for (const { pubkey, account } of accounts) {
      const tokenInfo = parseTokenInfo(account.data, pubkey.toBase58());
      
      if (tokenInfo) {
        tokens.push(tokenInfo);
      }
    }
    
    // Ordenar por Token ID
    tokens.sort((a, b) => a.tokenId - b.tokenId);
    
    console.log(`📊 Total de tokens encontrados: ${tokens.length}\n`);
    
    for (const token of tokens) {
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`🪙 TOKEN ID: ${token.tokenId}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`✅ Status: ${token.isValid ? '🟢 VÁLIDO' : '🔴 INVÁLIDO/CORROMPIDO'}`);
      console.log(`📝 Nome: "${token.name}"`);
      console.log(`🔤 Símbolo: "${token.symbol}"`);
      console.log(`🔗 Mint: ${token.mint}`);
      console.log(`🖼️  URI: ${token.uri}`);
      console.log(`💰 Initial Ratio: ${token.initialRatio} USDC`);
      console.log(`🔒 Lock Duration: ${token.lockDurationDays} dias`);
      console.log(`📅 Criado em: ${token.createdAt.toLocaleString('pt-BR')}`);
      console.log(`📌 Conta PDA: ${token.accountAddress}`);
      console.log('');
    }
    
    // Resumo
    const validTokens = tokens.filter(t => t.isValid);
    const invalidTokens = tokens.filter(t => !t.isValid);
    
    console.log(`═══════════════════════════════════════════════════════════════`);
    console.log(`📊 RESUMO:`);
    console.log(`   🟢 Tokens válidos: ${validTokens.length}`);
    console.log(`   🔴 Tokens inválidos: ${invalidTokens.length}`);
    console.log(`═══════════════════════════════════════════════════════════════`);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

listAllTokensComplete();
