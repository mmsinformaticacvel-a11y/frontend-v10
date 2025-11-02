const { Connection, PublicKey } = require('@solana/web3.js');

async function debugToken3() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const mintAddress = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');

  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintAddress.toBuffer()],
    programId
  );

  console.log('🔍 Analisando conta TokenInfo em detalhe\n');
  console.log('PDA:', tokenInfoPDA.toBase58());

  const accountInfo = await connection.getAccountInfo(tokenInfoPDA);
  if (!accountInfo) {
    console.log('❌ Conta não encontrada');
    return;
  }

  const data = accountInfo.data;
  console.log('Tamanho:', data.length, 'bytes\n');

  // Mostrar primeiros 100 bytes em formato detalhado
  console.log('📊 Primeiros 100 bytes (offset | hex | decimal | ascii):\n');
  
  for (let i = 0; i < Math.min(100, data.length); i++) {
    const hex = data[i].toString(16).padStart(2, '0');
    const dec = data[i].toString().padStart(3, ' ');
    const ascii = (data[i] >= 32 && data[i] <= 126) ? String.fromCharCode(data[i]) : '.';
    
    if (i % 16 === 0) {
      process.stdout.write(`\n${i.toString().padStart(3, ' ')}: `);
    }
    process.stdout.write(`${hex} `);
    
    if (i % 16 === 15) {
      process.stdout.write('| ');
      for (let j = i - 15; j <= i; j++) {
        const c = (data[j] >= 32 && data[j] <= 126) ? String.fromCharCode(data[j]) : '.';
        process.stdout.write(c);
      }
    }
  }

  console.log('\n\n📍 Tentando diferentes offsets para encontrar as strings:\n');

  // Procurar padrão "123131" nos dados
  const searchString = '123131';
  const searchBuffer = Buffer.from(searchString, 'utf8');
  
  for (let i = 0; i < data.length - searchBuffer.length; i++) {
    if (data.slice(i, i + searchBuffer.length).equals(searchBuffer)) {
      console.log(`✅ String "${searchString}" encontrada no offset ${i}`);
      console.log(`   Contexto (10 bytes antes):`);
      console.log(`   ${data.slice(Math.max(0, i - 10), i).toString('hex')}`);
      console.log(`   Contexto (10 bytes depois):`);
      console.log(`   ${data.slice(i + searchBuffer.length, i + searchBuffer.length + 10).toString('hex')}`);
    }
  }
}

debugToken3().catch(console.error);
