import { useState, useEffect } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { 
  getTokenOptions, 
  getNextAvailableTokenId,
  getTokenById,
  TokenOption 
} from '../services/tokenIdService';

/**
 * Hook para gerenciar IDs de tokens em qualquer página
 * Uso: const { tokens, nextId, loading, error } = useAvailableTokenIds();
 */
export function useAvailableTokenIds() {
  const { connection } = useConnection();
  const [tokens, setTokens] = useState<TokenOption[]>([]);
  const [nextId, setNextId] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTokenIds = async () => {
      setLoading(true);
      try {
        const options = await getTokenOptions(connection);
        const next = await getNextAvailableTokenId(connection);
        
        setTokens(options);
        setNextId(next);
        setError(null);
      } catch (err: any) {
        console.error('❌ Erro ao carregar IDs:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadTokenIds();
  }, [connection]);

  return {
    tokens,           // Array de TokenOption pronto para select
    nextId,           // Próximo ID disponível
    loading,
    error,
  };
}

/**
 * Hook alternativo para operações específicas de um token
 * Uso: const { token, loading } = useTokenById(tokenId);
 */
export function useTokenById(tokenId: number | null) {
  const { connection } = useConnection();
  const [token, setToken] = useState<TokenOption | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tokenId) {
      setToken(null);
      return;
    }

    const load = async () => {
      setLoading(true);
      const result = await getTokenById(connection, tokenId);
      setToken(result);
      setLoading(false);
    };

    load();
  }, [connection, tokenId]);

  return { token, loading };
}
