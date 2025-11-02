'use client';

import { useState, useEffect } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { useCollateral } from '@/lib/hooks/useCollateral';
import { TransactionModal } from '@/components/UI/TransactionModal';
import { getConfig } from '@/lib/constants';
import toast from 'react-hot-toast';

export function DepositCollateral() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { loading, vaultBalance, depositCollateral, fetchVaultBalance } = useCollateral();
  const [amount, setAmount] = useState('');
  const [userBalance, setUserBalance] = useState(0);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [transactionResult, setTransactionResult] = useState<{
    signature: string;
    amount: number;
  } | null>(null);

  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      fetchVaultBalance();
      fetchUserBalance();
    }
  }, [wallet.connected, wallet.publicKey]);

  const fetchUserBalance = async () => {
    if (!wallet.publicKey) return;
    
    try {
      const config = getConfig();
      const userUsdcAccount = getAssociatedTokenAddressSync(
        config.usdcMint,
        wallet.publicKey,
        false,
        TOKEN_2022_PROGRAM_ID
      );
      
      const balance = await connection.getTokenAccountBalance(userUsdcAccount);
      setUserBalance(balance.value.uiAmount || 0);
    } catch (error) {
      console.error('Error fetching user balance:', error);
      setUserBalance(0);
    }
  };

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    const result = await depositCollateral(parseFloat(amount));
    if (result?.success) {
      setTransactionResult({
        signature: result.signature,
        amount: result.amount,
      });
      setModalOpen(true);
      setAmount('');
      await fetchUserBalance();
      await fetchVaultBalance();
    }
  };

  if (!wallet.connected) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <p className="text-gray-500">Connect your wallet to deposit collateral</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            💰 Depositar Lastro (USDC)
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Adicione USDC ao vault de lastro do protocolo
          </p>
        </div>

        <div className="mb-6 rounded-lg bg-gray-50 p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">Saldo Atual do Vault:</span>
            <span className="text-lg font-bold text-gray-900">
              {vaultBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} USDC
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Seu Saldo USDC:</span>
            <span className="text-lg font-semibold text-blue-600">
              {userBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} USDC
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
                onClick={() => setAmount((userBalance * (percent / 100)).toFixed(2))}
                className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                disabled={loading}
              >
                {percent}%
              </button>
            ))}
          </div>

          <button
            onClick={handleDeposit}
            disabled={loading || !amount}
            className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {loading ? 'Processando...' : 'Depositar USDC'}
          </button>
        </div>
      </div>

      {transactionResult && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          signature={transactionResult.signature}
          type="deposit"
          amount={transactionResult.amount}
        />
      )}
    </>
  );
}

