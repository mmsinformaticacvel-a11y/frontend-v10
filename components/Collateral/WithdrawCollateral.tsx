'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useCollateral } from '@/lib/hooks/useCollateral';
import { TransactionModal } from '@/components/UI/TransactionModal';
import toast from 'react-hot-toast';

export function WithdrawCollateral() {
  const wallet = useWallet();
  const { loading, vaultBalance, withdrawCollateral, fetchVaultBalance } = useCollateral();
  const [amount, setAmount] = useState('');
  const [localVaultBalance, setLocalVaultBalance] = useState(0);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [transactionResult, setTransactionResult] = useState<{
    signature: string;
    amount: number;
  } | null>(null);

  // ✅ Ref para controlar se já está processando
  const processingRef = useRef(false);
  const lastClickRef = useRef(0);

  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      loadVaultBalance();
    }
  }, [wallet.connected, wallet.publicKey]);

  useEffect(() => {
    setLocalVaultBalance(vaultBalance);
  }, [vaultBalance]);

  const loadVaultBalance = async () => {
    const balance = await fetchVaultBalance();
    setLocalVaultBalance(balance);
  };

  // ✅ Função com debounce
  const handleWithdraw = useCallback(async () => {
    const now = Date.now();
    
    // ✅ Prevenir cliques com menos de 3 segundos de diferença
    if (now - lastClickRef.current < 3000) {
      console.warn('⚠️ Aguarde 3 segundos entre transações');
      return;
    }

    // ✅ Verificar se já está processando
    if (processingRef.current || loading) {
      console.warn('⚠️ Já está processando, aguarde...');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    // ✅ Marcar como processando
    processingRef.current = true;
    lastClickRef.current = now;

    try {
      console.log(`🚀 Iniciando saque de ${amount} USDC...`);

      const result = await withdrawCollateral(parseFloat(amount));
      
      if (result?.success) {
        console.log(`✅ SAQUE CONCLUÍDO COM SUCESSO!`);
        console.log(`💰 Valor: ${amount} USDC`);
        console.log(`📝 Signature: ${result.signature}`);
        console.log(`🔗 Explorer: https://explorer.solana.com/tx/${result.signature}?cluster=devnet`);
        
        setTransactionResult({
          signature: result.signature,
          amount: result.amount,
        });
        setModalOpen(true);
        setAmount('');
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        await loadVaultBalance();
      }
    } finally {
      // ✅ Liberar após 3 segundos
      setTimeout(() => {
        processingRef.current = false;
      }, 3000);
    }
  }, [amount, loading, withdrawCollateral, loadVaultBalance]);

  if (!wallet.connected) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <p className="text-gray-500">Connect your wallet to withdraw collateral</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            💸 Sacar Lastro (USDC)
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Retire USDC do vault de lastro do protocolo
          </p>
        </div>

        <div className="mb-6 rounded-lg bg-gray-50 p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Saldo Disponível:</span>
            <span className="text-lg font-bold text-gray-900">
              {localVaultBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} USDC
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quantidade (USDC)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              disabled={loading}
              step="0.01"
              min="0"
            />
          </div>

          <div className="flex gap-2">
            {[25, 50, 75, 100].map((percent) => (
              <button
                key={percent}
                onClick={() => setAmount((localVaultBalance * (percent / 100)).toFixed(2))}
                className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading}
              >
                {percent}%
              </button>
            ))}
          </div>

          <button
            onClick={handleWithdraw}
            disabled={loading || !amount || processingRef.current}
            className="w-full rounded-lg bg-orange-600 px-4 py-3 font-semibold text-white hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {loading ? '⏳ Processando...' : 'Sacar USDC'}
          </button>
        </div>
      </div>

      {transactionResult && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            loadVaultBalance();
          }}
          signature={transactionResult.signature}
          type="withdraw"
          amount={transactionResult.amount}
        />
      )}
    </>
  );
}


