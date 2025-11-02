'use client';

import { useState, useMemo } from 'react';
import { Header } from '@/components/Layout/Header';
import { useTransactionHistory } from '@/lib/hooks/useTransactionHistory';
import { TransactionFilters, TransactionRow, FilterState } from '@/components/Transactions';

export default function TransactionsPage() {
  const { transactions, loading, error, refetch } = useTransactionHistory();
  const [filters, setFilters] = useState<FilterState>({
    type: 'ALL',
    period: 'ALL',
    search: '',
  });

  // ✅ Aplicar filtros
  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Filtro de tipo
    if (filters.type !== 'ALL') {
      filtered = filtered.filter(tx => tx.type === filters.type);
    }

    // Filtro de período
    if (filters.period !== 'ALL') {
      const now = Date.now() / 1000;
      const periods = {
        TODAY: 24 * 60 * 60,
        WEEK: 7 * 24 * 60 * 60,
        MONTH: 30 * 24 * 60 * 60,
      };
      const cutoff = now - periods[filters.period as keyof typeof periods];
      filtered = filtered.filter(tx => tx.timestamp >= cutoff);
    }

    // Filtro de busca
    if (filters.search) {
      filtered = filtered.filter(tx => 
        tx.signature.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    return filtered;
  }, [transactions, filters]);

  // ✅ Estatísticas
  const stats = useMemo(() => {
    const deposits = filteredTransactions.filter(tx => tx.type === 'DEPOSIT' && tx.success);
    const withdraws = filteredTransactions.filter(tx => tx.type === 'WITHDRAW' && tx.success);

    return {
      total: filteredTransactions.length,
      deposits: deposits.length,
      withdraws: withdraws.length,
      totalDeposited: deposits.reduce((sum, tx) => sum + tx.amount, 0),
      totalWithdrawn: withdraws.reduce((sum, tx) => sum + tx.amount, 0),
      successRate: filteredTransactions.length > 0
        ? ((filteredTransactions.filter(tx => tx.success).length / filteredTransactions.length) * 100).toFixed(1)
        : '0',
    };
  }, [filteredTransactions]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Cabeçalho */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">
            📜 Histórico de Transações
          </h1>
          <p className="mt-2 text-gray-600">
            Todas as transações do vault de lastro
          </p>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-5">
          <div className="rounded-lg bg-white border border-gray-200 p-4">
            <p className="text-sm text-gray-600">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-lg bg-green-50 border border-green-200 p-4">
            <p className="text-sm text-green-600">💰 Depósitos</p>
            <p className="text-2xl font-bold text-green-700">{stats.deposits}</p>
            <p className="text-xs text-green-600 mt-1">
              {stats.totalDeposited.toFixed(2)} USDC
            </p>
          </div>
          <div className="rounded-lg bg-orange-50 border border-orange-200 p-4">
            <p className="text-sm text-orange-600">💸 Saques</p>
            <p className="text-2xl font-bold text-orange-700">{stats.withdraws}</p>
            <p className="text-xs text-orange-600 mt-1">
              {stats.totalWithdrawn.toFixed(2)} USDC
            </p>
          </div>
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
            <p className="text-sm text-blue-600">Taxa de Sucesso</p>
            <p className="text-2xl font-bold text-blue-700">{stats.successRate}%</p>
          </div>
          <div className="rounded-lg bg-purple-50 border border-purple-200 p-4">
            <p className="text-sm text-purple-600">Saldo Líquido</p>
            <p className={`text-2xl font-bold ${
              stats.totalDeposited - stats.totalWithdrawn >= 0 
                ? 'text-green-700' 
                : 'text-red-700'
            }`}>
              {(stats.totalDeposited - stats.totalWithdrawn).toFixed(2)}
            </p>
            <p className="text-xs text-purple-600 mt-1">USDC</p>
          </div>
        </div>

        {/* Filtros */}
        <TransactionFilters onFilterChange={setFilters} />

        {/* Botão Atualizar */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-gray-600">
            Mostrando <strong>{filteredTransactions.length}</strong> de <strong>{transactions.length}</strong> transações
          </p>
          <button
            onClick={refetch}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:bg-gray-300 transition"
          >
            {loading ? '🔄 Carregando...' : '🔄 Atualizar'}
          </button>
        </div>

        {/* Erro */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-red-800">❌ {error}</p>
          </div>
        )}

        {/* Lista de Transações */}
        <div className="space-y-4">
          {loading ? (
            <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
              <div className="animate-spin text-4xl mb-2">🔄</div>
              <p className="text-gray-500">Carregando transações...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
              <p className="text-4xl mb-2">📭</p>
              <p className="text-gray-500">
                {transactions.length === 0 
                  ? 'Nenhuma transação encontrada'
                  : 'Nenhuma transação corresponde aos filtros'}
              </p>
            </div>
          ) : (
            filteredTransactions.map((tx) => (
              <TransactionRow key={tx.signature} transaction={tx} />
            ))
          )}
        </div>
      </main>
    </div>
  );
}


