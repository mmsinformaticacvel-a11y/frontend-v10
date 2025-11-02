const { Connection, PublicKey } = require('@solana/web3.js');

async function checkMyToken() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  
  // O mint do seu token
  const myMint = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');
  
  console.log('🔍 Verificando SEU token específico\n');
  console.log('Mint:', myMint.toBase58());
  console.log('Program:', programId.toBase58());
  console.log('');

  // Derivar PDA
  const [tokenInfoPDA, bump] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), myMint.toBuffer()],
    programId
  );

  console.log('📍 Token Info PDA esperado:', tokenInfoPDA.toBase58());
  console.log('   Bump:', bump);
  console.log('');

  // Buscar conta
  const accountInfo = await connection.getAccountInfo(tokenInfoPDA);

  if (!accountInfo) {
    console.log('❌ CONTA NÃO EXISTE!\n');
    console.log('Possíveis motivos:');
    console.log('1. Token foi criado em outro programa');
    console.log('2. Token foi criado com seed diferente');
    console.log('3. Token não foi realmente criado');
    console.log('');
    console.log('Buscando TODAS as transações do mint...\n');
    
    // Buscar transações do mint
    const sigs = await connection.getSignaturesForAddress(myMint, { limit: 10 });
    console.log(`Encontradas ${sigs.length} transações do mint:`);
    sigs.forEach((sig, i) => {
      console.log(`${i + 1}. ${sig.signature} (${new Date(sig.blockTime * 1000).toLocaleString()})`);
    });
    
    return;
  }

  console.log('✅ CONTA EXISTE!\n');
  console.log('Owner:', accountInfo.owner.toBase58());
  console.log('Tamanho:', accountInfo.data.length, 'bytes');
  console.log('');

  if (accountInfo.owner.toBase58() !== programId.toBase58()) {
    console.log('⚠️  ATENÇÃO: Owner diferente do program esperado!');
    return;
  }

  // Mostrar primeiros 100 bytes
  console.log('📦 Primeiros 100 bytes (hex):\n');
  console.log(accountInfo.data.slice(0, 100).toString('hex'));
  console.log('');

  // Tentar parsear
  console.log('🔨 Tentando parsear...\n');
  
  const data = accountInfo.data;
  let offset = 8; // Discriminator
  
  const tokenId = data.readUInt32LE(offset);
  offset += 4;
  
  const mint = new PublicKey(data.slice(offset, offset + 32));
  offset += 32;
  
  console.log('Token ID:', tokenId);
  console.log('Mint:', mint.toBase58());
  console.log('Mint correto?', mint.equals(myMint) ? '✅' : '❌');
  console.log('');
  
  // Procurar string "123131" nos dados
  const search = '123131';
  const searchBuf = Buffer.from(search, 'utf8');
  
  for (let i = 0; i < data.length - searchBuf.length; i++) {
    if (data.slice(i, i + searchBuf.length).equals(searchBuf)) {
      console.log(`✅ String "${search}" encontrada no offset ${i}`);
      
      // Tentar ler length 4 bytes antes
      if (i >= 4) {
        const possibleLength = data.readUInt32LE(i - 4);
        console.log(`   4 bytes antes (possible length): ${possibleLength}`);
        if (possibleLength === 6) {
          console.log(`   ✅ Length = 6 (correto para "123131")`);
          console.log(`   📍 Name começa no offset ${i - 4}`);
        }
      }
    }
  }
}

checkMyToken().catch(console.error);
