const { Connection, PublicKey } = require('@solana/web3.js');

async function debugTokenV2() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const mintAddress = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');

  console.log('🔍 DEBUG COMPLETO\n');

  // 1. Buscar todas as contas do programa
  console.log('1️⃣ Buscando todas as contas do programa...');
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: 'confirmed',
  });
  
  console.log(`✅ Encontradas ${accounts.length} contas\n`);

  // 2. Analisar cada conta
  for (let i = 0; i < accounts.length; i++) {
    const acc = accounts[i];
    console.log(`\n📦 Conta ${i + 1}/${accounts.length}:`);
    console.log(`   Endereço: ${acc.pubkey.toBase58()}`);
    console.log(`   Tamanho: ${acc.account.data.length} bytes`);
    
    // Tentar identificar tipo de conta
    if (acc.account.data.length < 200) {
      console.log(`   Tipo: ❌ Muito pequena para ser TokenInfo (< 200 bytes)`);
      continue;
    }

    // Tentar parsear como TokenInfo
    try {
      let offset = 8; // Pular discriminator

      const tokenId = acc.account.data.readUInt32LE(offset);
      offset += 4;

      const mint = new PublicKey(acc.account.data.slice(offset, offset + 32));
      offset += 32;

      const nameLength = acc.account.data.readUInt32LE(offset);
      offset += 4;

      if (nameLength > 100 || nameLength === 0) {
        console.log(`   Tipo: ❌ Não é TokenInfo (nameLength inválido: ${nameLength})`);
        continue;
      }

      const name = acc.account.data.slice(offset, offset + nameLength).toString('utf8');
      offset += nameLength;

      const symbolLength = acc.account.data.readUInt32LE(offset);
      offset += 4;

      const symbol = acc.account.data.slice(offset, offset + symbolLength).toString('utf8');

      console.log(`   Tipo: ✅ TokenInfo!`);
      console.log(`   Token ID: ${tokenId}`);
      console.log(`   Mint: ${mint.toBase58()}`);
      console.log(`   Name: "${name}"`);
      console.log(`   Symbol: "${symbol}"`);

      // Verificar se é ASCII válido
      const isValidAscii = /^[\x20-\x7E]+$/.test(name) && /^[\x20-\x7E]+$/.test(symbol);
      console.log(`   ASCII válido: ${isValidAscii ? '✅' : '❌'}`);

    } catch (err) {
      console.log(`   Tipo: ❌ Erro ao parsear: ${err.message}`);
    }
  }

  // 3. Derivar TokenInfo PDA do token conhecido
  console.log('\n\n3️⃣ Verificando PDA do token conhecido:');
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintAddress.toBuffer()],
    programId
  );
  console.log(`   PDA esperado: ${tokenInfoPDA.toBase58()}`);
  
  const foundAccount = accounts.find(acc => acc.pubkey.equals(tokenInfoPDA));
  if (foundAccount) {
    console.log(`   ✅ PDA encontrado nas contas!`);
  } else {
    console.log(`   ❌ PDA NÃO foi encontrado nas contas!`);
    console.log(`   Buscando diretamente...`);
    
    const directAccount = await connection.getAccountInfo(tokenInfoPDA);
    if (directAccount) {
      console.log(`   ✅ PDA existe na blockchain (tamanho: ${directAccount.data.length} bytes)`);
    } else {
      console.log(`   ❌ PDA não existe na blockchain!`);
    }
  }

  console.log('\n\n✅ Debug concluído!');
}

debugTokenV2().catch(console.error);
