import { Connection, PublicKey } from '@solana/web3.js';
import { TokenDisplay } from '../types/token';
import { fetchAllTokens } from './tokenService';
import { getConfig } from '../constants';

/**
 * Serviço centralizado para gerenciar Token IDs
 * Usado em: CREATE, MINT, BURN, WHITELIST, UPDATE RATIO, etc
 */

export interface TokenOption {
  id: number;
  name: string;
  symbol: string;
  label: string; // "ID #1 - 123131"
  mint: PublicKey;
  isAvailable: boolean;
}

/**
 * Busca todos os tokens criados e retorna lista com IDs
 * @param connection Conexão Solana
 * @returns Array de tokens com opções formatadas
 */
export async function getTokenOptions(connection: Connection): Promise<TokenOption[]> {
  try {
    const config = getConfig();
    const tokens = await fetchAllTokens(connection, config.programId);

    return tokens.map(token => ({
      id: token.tokenId,
      name: token.name,
      symbol: token.symbol,
      label: `ID #${token.tokenId} - ${token.name}`,
      mint: token.mint,
      isAvailable: true, // Todos os tokens já criados estão disponíveis
    }));
  } catch (error) {
    console.error('❌ Erro ao buscar opções de tokens:', error);
    return [];
  }
}

/**
 * Retorna próximo ID disponível para criar novo token
 * @param connection Conexão Solana
 * @returns Próximo ID a ser usado
 */
export async function getNextAvailableTokenId(connection: Connection): Promise<number> {
  try {
    const config = getConfig();
    const tokens = await fetchAllTokens(connection, config.programId);

    if (tokens.length === 0) return 1;

    const usedIds = tokens.map(t => t.tokenId);
    const maxId = Math.max(...usedIds);
    return maxId + 1;
  } catch (error) {
    console.error('❌ Erro ao calcular próximo ID:', error);
    return 1;
  }
}

/**
 * Filtra tokens por um ID específico (para operações MINT, BURN, etc)
 * @param connection Conexão Solana
 * @param tokenId ID do token
 * @returns Token com esse ID ou null
 */
export async function getTokenById(connection: Connection, tokenId: number): Promise<TokenOption | null> {
  try {
    const options = await getTokenOptions(connection);
    return options.find(t => t.id === tokenId) || null;
  } catch (error) {
    console.error('❌ Erro ao buscar token por ID:', error);
    return null;
  }
}

/**
 * Retorna todos os tokens de forma formatada para select
 * @param connection Conexão Solana
 * @returns Array pronto para usar em <select>
 */
export async function getFormattedTokenList(connection: Connection): Promise<TokenOption[]> {
  return getTokenOptions(connection);
}
