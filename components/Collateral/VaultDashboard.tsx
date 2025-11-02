'use client';

import { useState, useEffect } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import { getConfig } from '@/lib/constants';

interface VaultStats {
  currentBalance: number;
  transactionCount: number;
}

export function VaultDashboard() {
  const { connection } = useConnection();
  const [stats, setStats] = useState<VaultStats>({
    currentBalance: 0,
    transactionCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVaultStats();
    
    // ✅ Auto-refresh a cada 5 segundos
    const interval = setInterval(fetchVaultStats, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchVaultStats = async () => {
    try {
      const config = getConfig();
      
      const balance = await connection.getTokenAccountBalance(config.lastroVault);
      const currentBalance = balance.value.uiAmount || 0;
      
      const signatures = await connection.getSignaturesForAddress(
        config.lastroVault,
        { limit: 100 }
      );
      
      setStats({
        currentBalance,
        transactionCount: signatures.length,
      });
      setLoading(false);
    } catch (error) {
      console.error('Error fetching vault stats:', error);
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">
          📊 Dashboard do Lastro
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Auto-refresh: 5s</span>
          <button
            onClick={fetchVaultStats}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-300"
          >
            {loading ? '⏳' : '🔄'} Atualizar
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-3xl">💰</span>
            <h3 className="text-sm font-medium text-green-900">
              Saldo Atual do Vault
            </h3>
          </div>
          <p className="text-3xl font-bold text-green-700">
            {stats.currentBalance.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="text-xs text-green-600 mt-1">USDC disponível</p>
        </div>
        
        <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-3xl">📝</span>
            <h3 className="text-sm font-medium text-purple-900">
              Total de Transações
            </h3>
          </div>
          <p className="text-3xl font-bold text-purple-700">
            {stats.transactionCount}
          </p>
          <p className="text-xs text-purple-600 mt-1">Histórico completo</p>
        </div>
      </div>
    </div>
  );
}

