const { Connection, PublicKey } = require('@solana/web3.js');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

async function checkSignatures() {
  const sig1 = 'mPDxYYhALNssdi9JLoeit4Frqi8odFoHJgEzDdR2XLbFubgRdtVWvw2k9jY2ZVekDqnWGyXpXapnJudGk8CmrqL';
  const sig2 = '2ntwbWJkrtsp1ucpW57T6RUigYnEJWkKcaHts9c58pvvhdzxyAGbw5SyBzoHYrjrchbV5L3TqntLZYoEUj39tqVr';
  
  console.log('🔍 VERIFICANDO ASSINATURAS...\n');
  
  // Sig 1
  console.log('📋 Assinatura 1:');
  const status1 = await conn.getSignatureStatus(sig1);
  console.log('Status:', status1?.value?.confirmationStatus);
  if (status1?.value?.err) {
    console.log('❌ ERRO NA TRANSAÇÃO:', status1.value.err);
  } else {
    console.log('✅ Transação OK');
  }
  
  // Sig 2
  console.log('\n📋 Assinatura 2:');
  const status2 = await conn.getSignatureStatus(sig2);
  console.log('Status:', status2?.value?.confirmationStatus);
  if (status2?.value?.err) {
    console.log('❌ ERRO NA TRANSAÇÃO:', status2.value.err);
  } else {
    console.log('✅ Transação OK');
  }
  
  console.log('\n🔎 Listando TODOS os tokens no programa:');
  const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  const accounts = await conn.getProgramAccounts(PROGRAM_ID);
  
  const tokenIds = [];
  for (const { account } of accounts) {
    if (account.data.length > 40) {
      const tokenId = account.data.readUInt8(40);
      tokenIds.push(tokenId);
    }
  }
  
  tokenIds.sort((a,b) => a - b);
  console.log('Token IDs encontrados:', tokenIds);
}

checkSignatures();

