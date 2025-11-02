const { Connection, PublicKey } = require('@solana/web3.js');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

async function getTokenId() {
  const mint = new PublicKey('254y5g6WY7X12uE5j6cyBN9L6jgad51dzJ8FEXtcjMAd');
  const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
  
  const accounts = await conn.getProgramAccounts(PROGRAM_ID);
  const mintBytes = mint.toBytes();
  
  for (const { pubkey, account } of accounts) {
    for (let i = 0; i < account.data.length - 32; i++) {
      if (Buffer.compare(account.data.slice(i, i + 32), mintBytes) === 0) {
        // Token ID está 4 bytes DEPOIS do mint (u32)
        const tokenId = account.data.readUInt8(i + 32);
        console.log('🪙 Token ID encontrado:', tokenId);
        return;
      }
    }
  }
  console.log('Token não encontrado');
}

getTokenId();
