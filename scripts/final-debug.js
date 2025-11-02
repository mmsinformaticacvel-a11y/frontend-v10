const { Connection, PublicKey } = require('@solana/web3.js');

async function finalDebug() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const knownMint = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');

  console.log('🔍 DEBUG FINAL\n');

  // 1. Buscar contas com dataSize = 649
  const accounts = await connection.getProgramAccounts(programId, {
    commitment: 'confirmed',
    filters: [{ dataSize: 649 }]
  });

  console.log(`✅ ${accounts.length} contas com 649 bytes\n`);

  // 2. Derivar PDA do token conhecido
  const [expectedPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), knownMint.toBuffer()],
    programId
  );
  console.log(`📍 PDA esperado do token: ${expectedPDA.toBase58()}\n`);

  // 3. Verificar se o PDA está nas contas
  const foundPDA = accounts.find(acc => acc.pubkey.equals(expectedPDA));
  
  if (!foundPDA) {
    console.log('❌ PDA do token conhecido NÃO está nas contas com 649 bytes!');
    console.log('Buscando diretamente...\n');
    
    const direct = await connection.getAccountInfo(expectedPDA);
    if (direct) {
      console.log(`✅ Conta existe! Tamanho: ${direct.data.length} bytes`);
      console.log(`⚠️  Problema: Filtro dataSize=${649} não encontrou conta com ${direct.data.length} bytes\n`);
    } else {
      console.log('❌ Conta não existe na blockchain!\n');
    }
  } else {
    console.log('✅ PDA encontrado nas contas!\n');
  }

  // 4. Tentar parsear TODAS as 5 contas
  console.log('🔨 Tentando parsear cada conta:\n');
  
  for (let i = 0; i < accounts.length; i++) {
    const acc = accounts[i];
    const data = acc.account.data;
    
    console.log(`\n📦 Conta ${i + 1}/${accounts.length}: ${acc.pubkey.toBase58()}`);
    console.log(`   Tamanho: ${data.length} bytes`);
    
    // Tentar parsear
    try {
      // Offsets conhecidos
      const tokenId = data.readUInt32LE(8);
      const mint = new PublicKey(data.slice(12, 44));
      
      // Name no offset 45
      const nameLength = data.readUInt32LE(45);
      
      console.log(`   Token ID: ${tokenId}`);
      console.log(`   Mint: ${mint.toBase58()}`);
      console.log(`   Name Length: ${nameLength}`);
      
      if (nameLength > 0 && nameLength < 100) {
        const name = data.slice(49, 49 + nameLength).toString('utf8');
        const symbolLength = data.readUInt32LE(49 + nameLength);
        const symbol = data.slice(49 + nameLength + 4, 49 + nameLength + 4 + symbolLength).toString('utf8');
        
        console.log(`   ✅ Name: "${name}"`);
        console.log(`   ✅ Symbol: "${symbol}"`);
        
        // Verificar se é o token conhecido
        if (mint.equals(knownMint)) {
          console.log(`   🎯 ESTE É O TOKEN QUE PROCURAMOS!`);
        }
      } else {
        console.log(`   ❌ Name length inválido: ${nameLength}`);
      }
      
    } catch (err) {
      console.log(`   ❌ Erro: ${err.message}`);
    }
  }

  console.log('\n\n✅ Debug concluído');
}

finalDebug().catch(console.error);
