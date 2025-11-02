import { useState, useEffect, useCallback, useRef } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { TokenDisplay } from '../types/token';
import { fetchAllTokens, calculateTokenStats } from '../services/tokenService';
import { getConfig } from '../constants';

interface TokenCache {
  data: TokenDisplay[];
  timestamp: number;
}

const CACHE_KEY = 'tokens_list_cache';
const CACHE_DURATION = 60 * 1000; // 1 minuto

export function useTokensList() {
  const { connection } = useConnection();
  const [tokens, setTokens] = useState<TokenDisplay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const isMountedRef = useRef(true);
  const lastFetchRef = useRef<number>(0);

  // ✅ Carregar do cache
  const loadFromCache = useCallback((): TokenDisplay[] | null => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;

      const parsed: TokenCache = JSON.parse(cached);
      
      // Verificar se cache ainda é válido
      if (Date.now() - parsed.timestamp > CACHE_DURATION) {
        localStorage.removeItem(CACHE_KEY);
        return null;
      }

      console.log('💾 Carregando tokens do cache');
      return parsed.data;
    } catch (err) {
      console.warn('⚠️ Erro ao ler cache:', err);
      return null;
    }
  }, []);

  // ✅ Salvar no cache
  const saveToCache = useCallback((data: TokenDisplay[]) => {
    try {
      const cacheData: TokenCache = {
        data,
        timestamp: Date.now(),
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (err) {
      console.warn('⚠️ Erro ao salvar cache:', err);
    }
  }, []);

  // ✅ Buscar tokens
  const fetchTokens = useCallback(async (forceRefresh = false) => {
    if (loading) {
      console.log('⏳ Já está carregando...');
      return;
    }

    // Rate limiting: 10 segundos entre buscas
    const now = Date.now();
    if (!forceRefresh && now - lastFetchRef.current < 10000) {
      console.log('⏱️ Aguarde 10s entre buscas');
      return;
    }

    // Tentar cache primeiro
    if (!forceRefresh) {
      const cached = loadFromCache();
      if (cached) {
        setTokens(cached);
        return;
      }
    }

    setLoading(true);
    setError(null);
    lastFetchRef.current = now;

    try {
      const config = getConfig();
      const tokensList = await fetchAllTokens(connection, config.programId);
      
      if (isMountedRef.current) {
        setTokens(tokensList);
        saveToCache(tokensList);
      }

    } catch (err: any) {
      console.error('❌ Erro ao buscar tokens:', err);
      if (isMountedRef.current) {
        setError(err.message || 'Erro ao buscar tokens');
        
        // Tentar usar cache antigo em caso de erro
        const cached = loadFromCache();
        if (cached) {
          console.log('💾 Usando cache antigo devido a erro');
          setTokens(cached);
        }
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [connection, loading, loadFromCache, saveToCache]);

  // ✅ Calcular estatísticas
  const stats = calculateTokenStats(tokens);

  // ✅ Inicializar
  useEffect(() => {
    isMountedRef.current = true;

    // Tentar carregar do cache primeiro
    const cached = loadFromCache();
    if (cached) {
      setTokens(cached);
    } else {
      fetchTokens();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return {
    tokens,
    stats,
    loading,
    error,
    refetch: () => fetchTokens(true),
  };
}
