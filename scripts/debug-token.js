const { Connection, PublicKey } = require('@solana/web3.js');

async function debugToken() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const mintAddress = new PublicKey('HUgf4FQo6gXjbofZLFp4KSXsiQqeW1CQEe7kaatNbrFq');

  console.log('🔍 Buscando TokenInfo PDA...\n');

  // Derivar TokenInfo PDA
  const [tokenInfoPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('token_info'), mintAddress.toBuffer()],
    programId
  );

  console.log('📍 TokenInfo PDA:', tokenInfoPDA.toBase58());

  // Buscar dados da conta
  const accountInfo = await connection.getAccountInfo(tokenInfoPDA);

  if (!accountInfo) {
    console.log('❌ Conta TokenInfo não encontrada!\n');
    
    // Tentar buscar todas as contas do programa
    console.log('🔍 Buscando todas as contas do programa...\n');
    const accounts = await connection.getProgramAccounts(programId);
    console.log(`✅ Encontradas ${accounts.length} contas:\n`);
    
    accounts.forEach((acc, i) => {
      console.log(`Conta ${i + 1}:`);
      console.log(`  Endereço: ${acc.pubkey.toBase58()}`);
      console.log(`  Tamanho: ${acc.account.data.length} bytes`);
      console.log(`  Owner: ${acc.account.owner.toBase58()}`);
      console.log(`  Primeiros 50 bytes (hex): ${acc.account.data.slice(0, 50).toString('hex')}`);
      console.log('');
    });
    
    return;
  }

  console.log('✅ Conta encontrada!');
  console.log('📊 Tamanho dos dados:', accountInfo.data.length, 'bytes');
  console.log('👤 Owner:', accountInfo.owner.toBase58());
  console.log('\n📦 Dados da conta (primeiros 200 bytes em hex):');
  console.log(accountInfo.data.slice(0, 200).toString('hex'));
  
  console.log('\n📦 Dados completos em base64:');
  console.log(accountInfo.data.toString('base64'));

  // Tentar parsear manualmente
  console.log('\n🔨 Tentando parsear...\n');
  
  try {
    let offset = 0;
    const data = accountInfo.data;

    // Token ID
    const tokenId = data.readUInt32LE(offset);
    console.log('Token ID:', tokenId);
    offset += 4;

    // Mint (32 bytes)
    const mint = new PublicKey(data.slice(offset, offset + 32));
    console.log('Mint:', mint.toBase58());
    offset += 32;

    // Name length
    const nameLength = data.readUInt32LE(offset);
    console.log('Name Length:', nameLength);
    offset += 4;

    // Name
    const name = data.slice(offset, offset + nameLength).toString('utf8');
    console.log('Name:', name);
    offset += nameLength;

    // Symbol length
    const symbolLength = data.readUInt32LE(offset);
    console.log('Symbol Length:', symbolLength);
    offset += 4;

    // Symbol
    const symbol = data.slice(offset, offset + symbolLength).toString('utf8');
    console.log('Symbol:', symbol);
    offset += symbolLength;

    console.log('\n✅ Parsing bem-sucedido!');

  } catch (err) {
    console.error('❌ Erro no parsing:', err.message);
  }
}

debugToken().catch(console.error);
	
