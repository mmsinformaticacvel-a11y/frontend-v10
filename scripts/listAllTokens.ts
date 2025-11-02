import { Connection, PublicKey } from '@solana/web3.js';
import * as borsh from 'borsh';

const PROGRAM_ID = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

// Estrutura da conta TokenInfo
class TokenInfo {
  tokenId: number = 0;
  name: string = '';
  symbol: string = '';
  uri: string = '';
  mint: Uint8Array = new Uint8Array(32);
  initialRatio: number = 0;
  lockDurationDays: number = 0;
  createdAt: bigint = BigInt(0);

  constructor(fields: any) {
    Object.assign(this, fields);
  }
}

const TokenInfoSchema = new Map([
  [TokenInfo, {
    kind: 'struct',
    fields: [
      ['tokenId', 'u32'],
      ['name', 'string'],
      ['symbol', 'string'],
      ['uri', 'string'],
      ['mint', [32]],
      ['initialRatio', 'u64'],
      ['lockDurationDays', 'u16'],
      ['createdAt', 'i64'],
    ],
  }],
]);

async function listAllTokens() {
  console.log('🔍 Buscando TODOS os tokens criados no protocolo...\n');

  try {
    // Buscar todas as contas do programa
    const accounts = await connection.getProgramAccounts(PROGRAM_ID);

    console.log(`📊 Total de contas encontradas: ${accounts.length}\n`);

    if (accounts.length === 0) {
      console.log('❌ Nenhuma conta encontrada!');
      return;
    }

    let tokenCount = 0;

    // Processar cada conta
    for (const { pubkey, account } of accounts) {
      try {
        // Pular os primeiros 8 bytes (discriminator do Anchor)
        const data = account.data.slice(8);
        
        // Tentar decodificar
        const tokenInfo = borsh.deserialize(TokenInfoSchema, TokenInfo, data);
        
        tokenCount++;
        
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`🪙 TOKEN #${tokenCount}`);
        console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        console.log(`📍 Token ID: ${tokenInfo.tokenId}`);
        console.log(`📝 Nome: ${tokenInfo.name}`);
        console.log(`🔤 Símbolo: ${tokenInfo.symbol}`);
        console.log(`🔗 Mint: ${new PublicKey(tokenInfo.mint).toBase58()}`);
        console.log(`🖼️  URI: ${tokenInfo.uri}`);
        console.log(`💰 Ratio Inicial: ${Number(tokenInfo.initialRatio) / 10000} USDC`);
        console.log(`🔒 Lock Duration: ${tokenInfo.lockDurationDays} dias`);
        console.log(`📅 Criado em: ${new Date(Number(tokenInfo.createdAt) * 1000).toLocaleString('pt-BR')}`);
        console.log(`📌 Conta PDA: ${pubkey.toBase58()}`);
        console.log('');
        
      } catch (error) {
        // Ignorar contas que não são TokenInfo
        continue;
      }
    }

    console.log(`\n✅ Total de ${tokenCount} tokens encontrados!`);

  } catch (error) {
    console.error('❌ Erro ao buscar tokens:', error);
  }
}

listAllTokens();
