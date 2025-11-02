const { Connection, PublicKey } = require('@solana/web3.js');

async function testParse() {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const pda = new PublicKey('91EY3H7KCRLRuNnmEDxCQDNtGR4JB4ZsjCGsaXXkWJA4');

  const accountInfo = await connection.getAccountInfo(pda);
  const data = accountInfo.data;

  let offset = 8; // Discriminator
  offset += 4; // Token ID
  
  const mint = new PublicKey(data.slice(offset, offset + 32));
  offset += 32;
  
  // ✅ TESTAR COM E SEM PADDING
  console.log('SEM padding (+0):');
  let test1 = data.readUInt32LE(offset);
  console.log(`  Length: ${test1}`);
  
  console.log('\nCOM padding (+1):');
  let test2 = data.readUInt32LE(offset + 1);
  console.log(`  Length: ${test2}`);
  
  if (test2 === 6) {
    console.log('\n✅ PADDING DE 1 BYTE CONFIRMADO!');
    const name = data.slice(offset + 1 + 4, offset + 1 + 4 + 6).toString('utf8');
    console.log(`  Name: "${name}"`);
  }
}

testParse().catch(console.error);
