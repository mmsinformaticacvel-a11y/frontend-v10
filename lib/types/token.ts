import { PublicKey } from '@solana/web3.js';
import { TokenInfo } from './protocol';

export interface TokenDisplay extends TokenInfo {
  // Campos adicionais para display
  explorerUrl: string;
  ageInDays: number;
  isLocked: boolean;
}

export interface TokenFilters {
  search: string;
  locked: 'ALL' | 'LOCKED' | 'UNLOCKED';
  sortBy: 'NEWEST' | 'OLDEST' | 'NAME' | 'SUPPLY';
}

export interface TokenStats {
  total: number;
  locked: number;
  unlocked: number;
  totalSupply: bigint;
  averageCollateralRatio: number;
}
