const { Connection, PublicKey } = require('@solana/web3.js');

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const conn = new Connection('https://api.devnet.solana.com', 'confirmed');

function readString(buffer, offset) {
  const length = buffer.readUInt32LE(offset);
  offset += 4;
  const str = buffer.slice(offset, offset + length).toString('utf8');
  return { value: str, newOffset: offset + length };
}

async function parseAllAccounts() {
  console.log('🔍 PARSEANDO TODAS AS CONTAS DO PROGRAMA\n');
  
  const accounts = await conn.getProgramAccounts(PROGRAM_ID);
  console.log(`📊 Total de contas: ${accounts.length}\n`);
  
  const tokens = [];
  let stateAccount = null;
  const otherAccounts = [];
  
  for (const { pubkey, account } of accounts) {
    try {
      const data = account.data;
      
      // Tentar parsear como TokenInfo
      if (data.length >= 100) {
        let offset = 0;
        
        // Discriminator (8 bytes)
        const discriminator = data.slice(0, 8).toString('hex');
        offset += 8;
        
        // Token ID (1 byte)
        const tokenId = data.readUInt8(offset);
        offset += 1;
        
        // Se tokenId parece válido (1-255), tentar parsear como token
        if (tokenId >= 1 && tokenId <= 255) {
          try {
            // Mint (32 bytes)
            const mint = new PublicKey(data.slice(offset, offset + 32));
            offset += 32;
            
            // Name (String)
            const name = readString(data, offset);
            offset = name.newOffset;
            
            // Symbol (String)
            const symbol = readString(data, offset);
            offset = symbol.newOffset;
            
            // URI (String)
            const uri = readString(data, offset);
            offset = uri.newOffset;
            
            // Decimals (1 byte)
            const decimals = data.readUInt8(offset);
            offset += 1;
            
            // Supply (u64 - 8 bytes)
            const supply = Number(data.readBigUInt64LE(offset));
            offset += 8;
            
            // Launch Timestamp (i64 - 8 bytes)
            const launchTimestamp = Number(data.readBigInt64LE(offset));
            offset += 8;
            
            // Collateral Ratio (u32 - 4 bytes)
            const collateralRatio = data.readUInt32LE(offset);
            offset += 4;
            
            // Lock Duration Seconds (u64 - 8 bytes)
            const lockDurationSeconds = Number(data.readBigUInt64LE(offset));
            offset += 8;
            
            // ✅ NOVO: Verificar se Transfer Hook foi inicializado
            const [extraAccountMetaListPDA] = PublicKey.findProgramAddressSync(
              [Buffer.from('extra-account-metas'), mint.toBuffer()],
              PROGRAM_ID
            );
            
            const hookAccount = await conn.getAccountInfo(extraAccountMetaListPDA);
            const transferHookInitialized = hookAccount !== null;
            
            tokens.push({
              tokenId,
              name: name.value,
              symbol: symbol.value,
              uri: uri.value,
              mint: mint.toBase58(),
              pda: pubkey.toBase58(),
              decimals,
              supply,
              launchTimestamp: new Date(launchTimestamp * 1000),
              collateralRatio,
              lockDurationSeconds,
              lockDurationDays: Math.floor(lockDurationSeconds / (24 * 3600)),
              transferHookInitialized, // ✅ NOVO
              transferHookPDA: extraAccountMetaListPDA.toBase58(), // ✅ NOVO
            });
            
            continue;
          } catch (e) {
            // Não é um token válido
          }
        }
      }
      
      // Tentar identificar como State
      // State tem 6 Pubkeys no início (depois do discriminator)
      if (data.length >= 200 && data.length < 300) {
        try {
          let offset = 8; // Pular discriminator
          
          const deployOwner = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          const treasuryOwner = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          const protocolAdmin = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          const emergencyAdmin = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          const usdcMint = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          const lastroVault = new PublicKey(data.slice(offset, offset + 32));
          offset += 32;
          
          const paused = data.readUInt8(offset) === 1;
          offset += 1;
          const isExemptFromLock = data.readUInt8(offset) === 1;
          offset += 1;
          const bump = data.readUInt8(offset);
          offset += 1;
          
          // Tentar ler seed (String)
          const seedLength = data.readUInt32LE(offset);
          offset += 4;
          const seed = data.slice(offset, offset + seedLength).toString('utf8');
          
          stateAccount = {
            pubkey: pubkey.toBase58(),
            deployOwner: deployOwner.toBase58(),
            treasuryOwner: treasuryOwner.toBase58(),
            protocolAdmin: protocolAdmin.toBase58(),
            emergencyAdmin: emergencyAdmin.toBase58(),
            usdcMint: usdcMint.toBase58(),
            lastroVault: lastroVault.toBase58(),
            paused,
            isExemptFromLock,
            bump,
            seed,
          };
          
          continue;
        } catch (e) {
          // Não é State
        }
      }
      
      // Conta não identificada
      otherAccounts.push({
        pubkey: pubkey.toBase58(),
        size: data.length,
        discriminator: data.slice(0, 8).toString('hex'),
      });
      
    } catch (e) {
      // Ignorar contas problemáticas
    }
  }
  
  // ============================================
  // MOSTRAR STATE
  // ============================================
  if (stateAccount) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🏛️  CONTA STATE ENCONTRADA');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📌 PDA: ${stateAccount.pubkey}`);
    console.log(`🔑 Seed: "${stateAccount.seed}"`);
    console.log(`🔢 Bump: ${stateAccount.bump}`);
    console.log(`\n👥 CARTEIRAS:`);
    console.log(`   Deploy Owner: ${stateAccount.deployOwner}`);
    console.log(`   Treasury Owner: ${stateAccount.treasuryOwner}`);
    console.log(`   Protocol Admin: ${stateAccount.protocolAdmin}`);
    console.log(`   Emergency Admin: ${stateAccount.emergencyAdmin}`);
    console.log(`\n💰 CONFIGURAÇÕES:`);
    console.log(`   USDC Mint: ${stateAccount.usdcMint}`);
    console.log(`   Lastro Vault: ${stateAccount.lastroVault}`);
    console.log(`   Pausado: ${stateAccount.paused ? '🔴 SIM' : '🟢 NÃO'}`);
    console.log(`   Bypass Lock Global: ${stateAccount.isExemptFromLock ? '✅ ATIVO' : '❌ INATIVO'}`);
    console.log('\n');
  } else {
    console.log('⚠️  CONTA STATE NÃO ENCONTRADA!\n');
    console.log('💡 O protocolo pode não ter sido inicializado ainda.\n');
  }
  
  // ============================================
  // MOSTRAR TOKENS
  // ============================================
  tokens.sort((a, b) => a.tokenId - b.tokenId);
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`🪙 TOKENS ENCONTRADOS (${tokens.length})`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  for (const token of tokens) {
    const humanSupply = token.supply / 1_000_000;
    const hookStatus = token.transferHookInitialized ? '✅ INICIALIZADO' : '❌ NÃO INICIALIZADO';
    
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🪙 Token ID: ${token.tokenId}`);
    console.log(`📝 Nome: "${token.name}" | Símbolo: "${token.symbol}"`);
    console.log(`🪙 Mint: ${token.mint}`);
    console.log(`📊 Decimals: ${token.decimals} | Supply: ${humanSupply.toLocaleString('pt-BR')} tokens`);
    console.log(`💰 Collateral Ratio: ${token.collateralRatio / 10000} USDC`);
    console.log(`🔒 Lock Duration: ${token.lockDurationDays} dias`);
    console.log(`📅 Launch: ${token.launchTimestamp.toLocaleString('pt-BR')}`);
    console.log(`🔗 Transfer Hook: ${hookStatus}`);
    console.log(`📌 TokenInfo PDA: ${token.pda}`);
    console.log('');
  }
  
  // ============================================
  // RESUMO
  // ============================================
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 RESUMO');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Tokens: ${tokens.length}`);
  console.log(`${stateAccount ? '✅' : '❌'} State: ${stateAccount ? 'Encontrado' : 'Não encontrado'}`);
  console.log(`📋 Contas não identificadas: ${otherAccounts.length}`);
  
  if (stateAccount) {
    console.log(`\n🔑 Seed do State: "${stateAccount.seed}"`);
  }
  
  const tokensWithoutHook = tokens.filter(t => !t.transferHookInitialized);
  if (tokensWithoutHook.length > 0) {
    console.log(`\n⚠️  ${tokensWithoutHook.length} token(s) SEM Transfer Hook:`);
    tokensWithoutHook.forEach(t => {
      console.log(`   - Token ID ${t.tokenId} (${t.symbol})`);
    });
    console.log('\n💡 Execute initialize_transfer_hook para cada token acima!');
  } else {
    console.log('\n✅ Todos os tokens têm Transfer Hook inicializado!');
  }
  
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

parseAllAccounts().catch(console.error);
