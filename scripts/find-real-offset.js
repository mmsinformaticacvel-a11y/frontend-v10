const { Connection, PublicKey } = require('@solana/web3.js');

async function findRealOffset() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const myMint = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');
  
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), myMint.toBuffer()],
    programId
  );

  const accountInfo = await connection.getAccountInfo(tokenInfoPDA);
  const data = accountInfo.data;
  const myMintBytes = myMint.toBuffer();

  console.log('🔍 Procurando Mint correto nos dados\n');
  console.log('Mint buscado:', myMint.toBase58());
  console.log('Bytes procurados:', myMintBytes.toString('hex'));
  console.log('');

  // Procurar Mint nos dados
  let foundAt = -1;
  for (let i = 0; i <= data.length - 32; i++) {
    if (data.slice(i, i + 32).equals(myMintBytes)) {
      console.log(`✅ Mint ENCONTRADO no offset ${i}`);
      foundAt = i;
    }
  }

  if (foundAt === -1) {
    console.log('❌ Mint NÃO foi encontrado nos dados!\n');
    console.log('Primeiros 200 bytes (hex):');
    console.log(data.slice(0, 200).toString('hex'));
    console.log('\nNome que você salvou: 123131');
    
    // Procurar "123131" e calcular offsets a partir daí
    const search = Buffer.from('123131', 'utf8');
    let searchFoundAt = -1;
    for (let i = 0; i <= data.length - search.length; i++) {
      if (data.slice(i, i + search.length).equals(search)) {
        searchFoundAt = i;
        console.log(`\n✅ String "123131" encontrada no offset ${i}`);
        
        // Name length deve estar 4 bytes antes
        const nameLength = data.readUInt32LE(i - 4);
        console.log(`   Name Length (4 bytes antes): ${nameLength}`);
        
        // Symbol deve estar logo depois
        const symbolOffset = i + 6; // 6 = tamanho de "123131"
        const symbolLength = data.readUInt32LE(symbolOffset);
        const symbol = data.slice(symbolOffset + 4, symbolOffset + 4 + symbolLength).toString('utf8');
        console.log(`   Symbol: "${symbol}" (length: ${symbolLength})`);
        
        // URI offset
        const uriOffset = symbolOffset + 4 + symbolLength;
        const uriLength = data.readUInt32LE(uriOffset);
        const uri = data.slice(uriOffset + 4, uriOffset + 4 + uriLength).toString('utf8');
        console.log(`   URI: "${uri}" (length: ${uriLength})`);
      }
    }
    
    return;
  }

  console.log('\n🔨 Analisando estrutura a partir do Mint encontrado:\n');
  
  // Voltar e verificar Token ID
  if (foundAt >= 4) {
    const possibleTokenId = data.readUInt32LE(foundAt - 4);
    console.log(`Token ID (4 bytes antes do Mint, offset ${foundAt - 4}): ${possibleTokenId}`);
  }
  
  // Verificar o que vem depois do Mint
  const afterMint = foundAt + 32;
  const possibleNameLength = data.readUInt32LE(afterMint);
  console.log(`Possível Name Length (logo depois do Mint, offset ${afterMint}): ${possibleNameLength}`);
  
  if (possibleNameLength > 0 && possibleNameLength < 100) {
    const name = data.slice(afterMint + 4, afterMint + 4 + possibleNameLength).toString('utf8');
    console.log(`   ✅ Name: "${name}"`);
  }
}

findRealOffset().catch(console.error);

