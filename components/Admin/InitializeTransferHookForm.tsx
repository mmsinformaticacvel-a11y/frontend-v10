'use client';

import { useState, useCallback } from 'react';
import { useWallet, useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { useAvailableTokenIds } from '@/lib/hooks/useAvailableTokenIds';
import { getConfig } from '@/lib/constants';
import { initializeTransferHookRaw } from '@/lib/services/rawTransactions';
import { TransactionModal } from '@/components/UI/TransactionModal';
import toast from 'react-hot-toast';

export function InitializeTransferHookForm() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const anchorWallet = useAnchorWallet();
  const { tokens: availableTokens, loading: tokensLoading, refetch } = useAvailableTokenIds();

  const [selectedTokenId, setSelectedTokenId] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [transactionResult, setTransactionResult] = useState<{
    signature: string;
  } | null>(null);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!anchorWallet) {
      toast.error('Conecte sua carteira');
      return;
    }

    if (!selectedTokenId) {
      toast.error('Selecione um token');
      return;
    }

    setLoading(true);

    try {
      const config = getConfig();
      const tokenId = parseInt(selectedTokenId);

      // Encontrar token na lista
      const selectedToken = availableTokens.find(t => t.id === tokenId);
      if (!selectedToken) {
        toast.error('Token não encontrado');
        setLoading(false);
        return;
      }

      const tokenMint = new PublicKey(selectedToken.mint);

      console.log('🔧 Inicializando Transfer Hook...');
      console.log('  Token ID:', tokenId);
      console.log('  Mint:', tokenMint.toBase58());

      const result = await initializeTransferHookRaw(
        connection,
        anchorWallet,
        tokenMint,
        config.programId,
        config.statePDA
      );

      toast.success('✅ Transfer Hook inicializado!');
      console.log('Signature:', result.signature);

      setTransactionResult({ signature: result.signature });
      setModalOpen(true);

      // Reset e recarregar lista
      setSelectedTokenId('');
      //await refetch();
      //setTimeout(() => window.location.reload(), 2000);


    } catch (error: any) {
      console.error('Erro:', error);

      let errorMessage = 'Erro ao inicializar Transfer Hook';

      if (error.message?.includes('já foi inicializado')) {
        errorMessage = '⚠️ Transfer Hook já foi inicializado para este token!';
      } else if (error.message?.includes('ConstraintHasOne') || error.message?.includes('0xbc4')) {
        errorMessage = '🔒 Você não é o protocol_admin! Use a carteira correta.';
      } else if (error.message?.includes('insufficient funds')) {
        errorMessage = '💰 Saldo insuficiente de SOL para pagar fees';
      } else if (error.message?.includes('User rejected')) {
        errorMessage = 'Transação rejeitada pelo usuário';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [selectedTokenId, anchorWallet, availableTokens, connection, refetch]);

  if (!wallet.connected) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <p className="text-gray-500">Conecte sua carteira para inicializar Transfer Hooks</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">🔧 Inicializar Transfer Hook</h2>
          <p className="mt-1 text-sm text-gray-600">
            Necessário para permitir transferências do token
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Token Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🪙 Selecionar Token
            </label>

            {tokensLoading ? (
              <div className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 text-gray-500">
                ⏳ Carregando tokens...
              </div>
            ) : (
              <select
                value={selectedTokenId}
                onChange={(e) => setSelectedTokenId(e.target.value)}
                disabled={loading}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Selecione um token...</option>
                {availableTokens.length > 0 ? (
                  availableTokens.map(token => (
                    <option key={token.id} value={token.id}>
                      ID #{token.id} - {token.name} ({token.symbol})
                    </option>
                  ))
                ) : (
                  <option value="" disabled>Nenhum token disponível</option>
                )}
              </select>
            )}

            <p className="mt-1 text-xs text-gray-500">
              Selecione o token que precisa do Transfer Hook inicializado
            </p>
          </div>

          {/* Info Box */}
          <div className="rounded-lg bg-purple-50 border border-purple-200 p-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">ℹ️</span>
              <div className="text-sm text-purple-800">
                <p className="font-semibold mb-1">Sobre Transfer Hooks:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Necessário para permitir transferências do token</li>
                  <li>Você precisa ser o protocol_admin</li>
                  <li>Esta operação só precisa ser feita UMA VEZ por token</li>
                  <li>Após inicializado, o token poderá ser transferido normalmente</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Warning Box */}
          <div className="rounded-lg bg-orange-50 border border-orange-200 p-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">⚠️</span>
              <div className="text-sm text-orange-800">
                <p className="font-semibold mb-1">Importante:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li className="font-semibold">Apenas o PROTOCOL ADMIN pode executar esta função</li>
                  <li>O token já deve ter sido criado (create_token + create_token_metadata)</li>
                  <li>Se der erro "ConstraintHasOne", você não é o protocol_admin</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !selectedTokenId || availableTokens.length === 0}
            className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold text-white hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {loading ? '⏳ Inicializando...' : '🚀 Inicializar Transfer Hook'}
          </button>
        </form>
      </div>

      {/* Success Modal */}
      {transactionResult && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          signature={transactionResult.signature}
          type="init_hook"
        />
      )}
    </>
  );
}

