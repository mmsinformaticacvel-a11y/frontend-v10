import { ParsedTransaction } from '../hooks/useTransactionHistory';

interface CacheData {
  data: ParsedTransaction[];
  timestamp: number;
}

const CACHE_KEY = 'transaction_history_cache';

export class TransactionCache {
  set(data: ParsedTransaction[]): void {
    const cacheData: CacheData = {
      data,
      timestamp: Date.now(),
    };
    
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (err) {
      console.warn('⚠️ Erro ao salvar cache:', err);
    }
  }

  get(): CacheData | null {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;

      const parsed: CacheData = JSON.parse(cached);
      
      // Cache válido por 5 minutos
      if (Date.now() - parsed.timestamp > 5 * 60 * 1000) {
        this.clear();
        return null;
      }

      return parsed;
    } catch (err) {
      console.warn('⚠️ Erro ao ler cache:', err);
      this.clear();
      return null;
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (err) {
      console.warn('⚠️ Erro ao limpar cache:', err);
    }
  }
}
