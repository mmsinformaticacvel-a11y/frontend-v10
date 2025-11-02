import { useState, useEffect, useRef, useCallback } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { PublicKey, ParsedTransactionWithMeta, ConfirmedSignatureInfo } from '@solana/web3.js';
import { getConfig } from '../constants';
import { TransactionCache } from '../services/transactionCache';

export interface ParsedTransaction {
  signature: string;
  timestamp: number;
  type: 'DEPOSIT' | 'WITHDRAW' | 'TOKEN_CREATED' | 'UNKNOWN';
  amount: number;
  signer: string;
  success: boolean;
  error?: string;
}

// ✅ Cache global para evitar refetching
const cache = new TransactionCache();

export function useTransactionHistory() {
  const { connection } = useConnection();
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const isMountedRef = useRef(true);
  const lastFetchRef = useRef<number>(0);

  // ✅ Função com rate limiting
  const fetchTransactions = useCallback(async (limit: number = 30, forceRefresh = false) => {
    // Evitar múltiplas chamadas simultâneas
    if (loading) {
      console.log('⏳ Já está carregando, ignorando...');
      return;
    }

    // Rate limiting: mínimo 5 segundos entre chamadas
    const now = Date.now();
    if (!forceRefresh && now - lastFetchRef.current < 5000) {
      console.log('⏱️ Rate limit: aguarde 5 segundos entre buscas');
      return;
    }

    // Verificar cache primeiro (válido por 30 segundos)
    const cached = cache.get();
    if (!forceRefresh && cached && now - cached.timestamp < 30000) {
      console.log('💾 Usando cache (', Math.floor((now - cached.timestamp) / 1000), 's atrás)');
      setTransactions(cached.data);
      return;
    }

    setLoading(true);
    setError(null);
    lastFetchRef.current = now;

    try {
      const config = getConfig();
      const programPubkey = new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC');
      
      console.log(`📜 Buscando transações (limit: ${limit})...`);
      
      // ✅ Buscar assinaturas (chamadas leves)
      const [vaultSigs, programSigs] = await Promise.all([
        connection.getSignaturesForAddress(config.lastroVault, { limit: Math.floor(limit / 2) })
          .catch(err => {
            console.warn('⚠️ Erro ao buscar vault:', err.message);
            return [];
          }),
        connection.getSignaturesForAddress(programPubkey, { limit: Math.floor(limit / 2) })
          .catch(err => {
            console.warn('⚠️ Erro ao buscar program:', err.message);
            return [];
          })
      ]);

      // Combinar e remover duplicatas
      const allSigs = [...vaultSigs, ...programSigs];
      const uniqueSigs = Array.from(new Map(allSigs.map(s => [s.signature, s])).values())
        .slice(0, limit); // Limitar total

      console.log(`✅ ${uniqueSigs.length} assinaturas únicas encontradas`);

      if (uniqueSigs.length === 0) {
        setTransactions([]);
        cache.set([]);
        return;
      }

      // ✅ Processar em batches maiores com delay maior
      const parsed: ParsedTransaction[] = [];
      const BATCH_SIZE = 3; // Reduzido para evitar 429
      const DELAY_MS = 500; // Aumentado para 500ms entre batches
      
      for (let i = 0; i < uniqueSigs.length; i += BATCH_SIZE) {
        if (!isMountedRef.current) break;

        const batch = uniqueSigs.slice(i, i + BATCH_SIZE);
        console.log(`🔄 Processando batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(uniqueSigs.length / BATCH_SIZE)}`);
        
        try {
          const txDetails = await Promise.all(
            batch.map(sig => 
              connection.getParsedTransaction(sig.signature, {
                maxSupportedTransactionVersion: 0,
                commitment: 'confirmed'
              }).catch(err => {
                console.warn(`⚠️ Erro em tx ${sig.signature.slice(0, 8)}:`, err.message);
                return null;
              })
            )
          );

          for (let j = 0; j < batch.length; j++) {
            const sig = batch[j];
            const tx = txDetails[j];

            if (!tx) continue;

            const parsedTx = parseTransaction(sig, tx, config);
            if (parsedTx) {
              parsed.push(parsedTx);
            }
          }

          // Delay entre batches (exceto no último)
          if (i + BATCH_SIZE < uniqueSigs.length) {
            await new Promise(resolve => setTimeout(resolve, DELAY_MS));
          }

        } catch (batchErr: any) {
          console.error('❌ Erro no batch:', batchErr.message);
          
          // Se for 429, parar e usar o que já temos
          if (batchErr.message?.includes('429') || batchErr.message?.includes('Too many')) {
            console.warn('⚠️ Rate limit atingido, parando busca');
            break;
          }
        }
      }

      // Ordenar por timestamp
      parsed.sort((a, b) => b.timestamp - a.timestamp);
      
      console.log(`✅ ${parsed.length} transações parseadas com sucesso`);
      
      if (isMountedRef.current) {
        setTransactions(parsed);
        cache.set(parsed);
      }

    } catch (err: any) {
      console.error('❌ Erro geral:', err);
      
      if (isMountedRef.current) {
        // Se for erro 429, tentar usar cache antigo
        if (err.message?.includes('429') || err.message?.includes('Too many')) {
          setError('⚠️ Muitas requisições. Tente novamente em alguns segundos.');
          const oldCache = cache.get();
          if (oldCache) {
            console.log('💾 Usando cache antigo devido a rate limit');
            setTransactions(oldCache.data);
          }
        } else {
          setError(err.message || 'Erro ao buscar transações');
        }
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [connection, loading]);

  const parseTransaction = (
    sig: ConfirmedSignatureInfo,
    tx: ParsedTransactionWithMeta,
    config: any
  ): ParsedTransaction | null => {
    try {
      const success = !tx.meta?.err;
      const signer = tx.transaction.message.accountKeys[0]?.pubkey.toBase58() || 'Unknown';
      const logs = tx.meta?.logMessages || [];
      
      let type: 'DEPOSIT' | 'WITHDRAW' | 'TOKEN_CREATED' | 'UNKNOWN' = 'UNKNOWN';
      let amount = 0;

      // Identificar tipo pelos logs
      for (const log of logs) {
        if (log.includes('deposit_collateral') || log.includes('DepositCollateral')) {
          type = 'DEPOSIT';
        }
        if (log.includes('withdraw') || log.includes('Withdraw')) {
          type = 'WITHDRAW';
        }
        if (log.includes('TokenCreated') || log.includes('create_token') || log.includes('Metadados criados')) {
          type = 'TOKEN_CREATED';
        }
      }

      // Calcular valor para DEPOSIT/WITHDRAW
      if (type === 'DEPOSIT' || type === 'WITHDRAW') {
        const preBalances = tx.meta?.preTokenBalances || [];
        const postBalances = tx.meta?.postTokenBalances || [];

        for (let i = 0; i < preBalances.length; i++) {
          const pre = preBalances[i];
          const post = postBalances[i];

          if (pre && post && pre.mint === config.usdcMint.toBase58()) {
            const preAmount = parseFloat(pre.uiTokenAmount.uiAmountString || '0');
            const postAmount = parseFloat(post.uiTokenAmount.uiAmountString || '0');
            amount = Math.abs(postAmount - preAmount);
            break;
          }
        }
      }

      return {
        signature: sig.signature,
        timestamp: sig.blockTime || 0,
        type,
        amount,
        signer,
        success,
        error: tx.meta?.err ? JSON.stringify(tx.meta.err) : undefined,
      };

    } catch (err) {
      console.warn('⚠️ Erro ao parsear transação:', err);
      return null;
    }
  };

  // ✅ Buscar apenas uma vez na montagem
  useEffect(() => {
    isMountedRef.current = true;
    
    // Tentar usar cache primeiro
    const cached = cache.get();
    if (cached && Date.now() - cached.timestamp < 30000) {
      console.log('💾 Inicializando com cache');
      setTransactions(cached.data);
    } else {
      fetchTransactions();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, []); // ✅ Array vazio = rodar APENAS uma vez

  return {
    transactions,
    loading,
    error,
    refetch: () => fetchTransactions(30, true), // force refresh
  };
}

