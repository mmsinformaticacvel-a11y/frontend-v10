const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

async function listAllTokens() {
  console.log('🔍 Buscando TODOS os tokens criados no protocolo...\n');

  try {
    const accounts = await connection.getProgramAccounts(PROGRAM_ID);

    console.log(`📊 Total de contas encontradas: ${accounts.length}\n`);

    if (accounts.length === 0) {
      console.log('❌ Nenhuma conta encontrada!');
      return;
    }

    for (let i = 0; i < accounts.length; i++) {
      const { pubkey, account } = accounts[i];
      
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📦 CONTA #${i + 1}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📌 Endereço: ${pubkey.toBase58()}`);
      console.log(`📏 Tamanho: ${account.data.length} bytes`);
      console.log(`💰 Lamports: ${account.lamports}`);
      console.log(`👤 Owner: ${account.owner.toBase58()}`);
      
      // Mostrar os primeiros 100 bytes em hex
      console.log(`📄 Primeiros 100 bytes (hex):`);
      console.log(account.data.slice(0, 100).toString('hex'));
      
      // Tentar ler o discriminator (primeiros 8 bytes)
      const discriminator = account.data.slice(0, 8).toString('hex');
      console.log(`🔑 Discriminator: ${discriminator}`);
      
      // Tentar ler token_id (após discriminator)
      if (account.data.length >= 12) {
        try {
          const tokenId = account.data.readUInt32LE(8);
          console.log(`🆔 Possível Token ID: ${tokenId}`);
        } catch (e) {
          console.log(`⚠️  Não conseguiu ler Token ID`);
        }
      }
      
      console.log('');
    }

  } catch (error) {
    console.error('❌ Erro ao buscar tokens:', error);
  }
}

listAllTokens();
