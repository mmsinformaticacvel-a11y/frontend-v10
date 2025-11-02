import { Connection, PublicKey } from '@solana/web3.js';
import { TokenInfo as TokenInfoType } from '../types/protocol';
import { TokenDisplay } from '../types/token';
import { getConfig } from '../constants';

export async function fetchAllTokens(
  connection: Connection,
  programId: PublicKey
): Promise<TokenDisplay[]> {
  try {
    console.log('🔍 Buscando tokens do programa:', programId.toBase58());

    const accounts = await connection.getProgramAccounts(programId, {
      commitment: 'confirmed',
      filters: [{ dataSize: 649 }]
    });

    console.log(`✅ Encontradas ${accounts.length} contas TokenInfo`);

    const tokens: TokenDisplay[] = [];

    for (const account of accounts) {
      try {
        const tokenInfo = parseTokenInfoManual(account.account.data);
        if (tokenInfo) {
          const display = enrichTokenInfo(tokenInfo, account.pubkey);
          tokens.push(display);
          console.log(`✅ Token: ${tokenInfo.name} (${tokenInfo.symbol})`);
        }
      } catch (err) {
        console.warn('⚠️ Erro ao parsear:', err);
      }
    }

    tokens.sort((a, b) => Number(b.launchTimestamp - a.launchTimestamp));
    console.log(`✅ ${tokens.length} tokens parseados`);
    return tokens;

  } catch (error) {
    console.error('❌ Erro:', error);
    throw error;
  }
}

function parseTokenInfoManual(data: Buffer): TokenInfoType | null {
  try {
    let offset = 0;

    // Anchor Discriminator (8 bytes)
    offset += 8;

    // token_id: u8 (1 byte)
    const tokenId = data.readUInt8(offset);
    offset += 1;

    // mint: Pubkey (32 bytes)
    const mint = new PublicKey(data.slice(offset, offset + 32));
    offset += 32;

    // name: String (4 bytes length + data)
    const nameLength = data.readUInt32LE(offset);
    offset += 4;
    
    if (nameLength > 32 || nameLength === 0 || offset + nameLength > data.length) {
      return null;
    }
    
    const name = data.slice(offset, offset + nameLength).toString('utf8');
    offset += nameLength;

    // symbol: String (4 bytes length + data)
    const symbolLength = data.readUInt32LE(offset);
    offset += 4;
    
    if (symbolLength > 10 || symbolLength === 0 || offset + symbolLength > data.length) {
      return null;
    }
    
    const symbol = data.slice(offset, offset + symbolLength).toString('utf8');
    offset += symbolLength;

    // uri: String (4 bytes length + data)
    const uriLength = data.readUInt32LE(offset);
    offset += 4;
    
    if (uriLength > 200 || offset + uriLength > data.length) {
      return null;
    }
    
    const uri = data.slice(offset, offset + uriLength).toString('utf8');
    offset += uriLength;

    // decimals: u8 (1 byte)
    if (offset + 1 > data.length) return null;
    const decimals = data.readUInt8(offset);
    offset += 1;

    if (decimals > 18) return null;

    // supply: u64 (8 bytes)
    if (offset + 8 > data.length) return null;
    const supply = data.readBigUInt64LE(offset);
    offset += 8;

    // launch_timestamp: u64 (8 bytes)
    if (offset + 8 > data.length) return null;
    const launchTimestamp = data.readBigInt64LE(offset);
    offset += 8;

    // collateral_ratio: u32 (4 bytes)
    if (offset + 4 > data.length) return null;
    const collateralRatio = data.readUInt32LE(offset);
    offset += 4;

    // lock_duration_seconds: u64 (8 bytes)
    if (offset + 8 > data.length) return null;
    const lockDurationSeconds = data.readBigUInt64LE(offset);
    offset += 8;

    // exempt_transfer_accounts: Vec<Pubkey> (4 bytes count + 32 * count)
    if (offset + 4 > data.length) return null;
    const exemptAccountsCount = data.readUInt32LE(offset);
    offset += 4;
    
    if (exemptAccountsCount > 10) return null;
    
    const exemptTransferAccounts: PublicKey[] = [];
    for (let i = 0; i < exemptAccountsCount; i++) {
      if (offset + 32 > data.length) break;
      exemptTransferAccounts.push(new PublicKey(data.slice(offset, offset + 32)));
      offset += 32;
    }

    // bump: u8 (1 byte)
    if (offset >= data.length) return null;
    const bump = data.readUInt8(offset);

    // Validar strings ASCII
    if (!/^[\x20-\x7E]+$/.test(name) || !/^[\x20-\x7E]+$/.test(symbol)) {
      return null;
    }

    return {
      tokenId,
      mint,
      name,
      symbol,
      uri,
      decimals,
      supply,
      launchTimestamp,
      collateral_ratio: collateralRatio,
      lockDurationSeconds,
      exempt_transfer_accounts: exemptTransferAccounts,
      bump,
    };

  } catch (err) {
    return null;
  }
}

function enrichTokenInfo(tokenInfo: TokenInfoType, address: PublicKey): TokenDisplay {
  const config = getConfig();
  const network = config.network;

  const now = Date.now() / 1000;
  const launchTime = Number(tokenInfo.launchTimestamp);
  const ageInSeconds = now - launchTime;
  const ageInDays = Math.floor(ageInSeconds / (24 * 60 * 60));

  const lockDurationSeconds = Number(tokenInfo.lockDurationSeconds);
  const isLocked = lockDurationSeconds > 0 && ageInSeconds < lockDurationSeconds;

  const cluster = network === 'devnet' ? '?cluster=devnet' : '';
  const explorerUrl = `https://explorer.solana.com/address/${tokenInfo.mint.toBase58()}${cluster}`;

  return {
    ...tokenInfo,
    explorerUrl,
    ageInDays,
    isLocked,
  };
}

export function calculateTokenStats(tokens: TokenDisplay[]): {
  total: number;
  locked: number;
  unlocked: number;
  totalSupply: bigint;
  averageCollateralRatio: number;
} {
  const locked = tokens.filter(t => t.isLocked).length;
  const unlocked = tokens.length - locked;
  const totalSupply = tokens.reduce((sum, t) => sum + t.supply, BigInt(0));
  const averageCollateralRatio = tokens.length > 0
    ? tokens.reduce((sum, t) => sum + t.collateral_ratio, 0) / tokens.length
    : 0;

  return {
    total: tokens.length,
    locked,
    unlocked,
    totalSupply,
    averageCollateralRatio,
  };
}
