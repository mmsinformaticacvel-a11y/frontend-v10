'use client';

import React, { useState, useMemo } from 'react';
import { Header } from '@/components/Layout/Header';
import { useTokensList } from '@/lib/hooks/useTokensList';
import { TokenCard, TokenFilters } from '@/components/Token';
import { TokenFilters as Filters } from '@/lib/types/token';
import { Coins } from 'lucide-react';

export default function TokensPage() {
  const { tokens, stats, loading, error, refetch } = useTokensList();
  const [filters, setFilters] = useState<Filters>({
    search: '',
    locked: 'ALL',
    sortBy: 'NEWEST',
  });

  // ✅ Aplicar filtros
  const filteredTokens = useMemo(() => {
    let filtered = [...tokens];

    // Filtro de busca
    if (filters.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(t => 
        t.name.toLowerCase().includes(search) ||
        t.symbol.toLowerCase().includes(search) ||
        t.mint.toBase58().includes(search)
      );
    }

    // Filtro de lock
    if (filters.locked !== 'ALL') {
      filtered = filtered.filter(t => 
        filters.locked === 'LOCKED' ? t.isLocked : !t.isLocked
      );
    }

    // Ordenação
    switch (filters.sortBy) {
      case 'NEWEST':
        filtered.sort((a, b) => Number(b.launchTimestamp - a.launchTimestamp));
        break;
      case 'OLDEST':
        filtered.sort((a, b) => Number(a.launchTimestamp - b.launchTimestamp));
        break;
      case 'NAME':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'SUPPLY':
        filtered.sort((a, b) => Number(b.supply - a.supply));
        break;
    }

    return filtered;
  }, [tokens, filters]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Coins size={32} />
            Tokens Created
          </h1>
          <p className="mt-2 text-gray-600">
            All tokens created by the protocol
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-4">
          <div className="rounded-lg bg-white border border-gray-200 p-4">
            <p className="text-sm text-gray-600">Total Tokens</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-sm text-red-600">🔒 Locked</p>
            <p className="text-2xl font-bold text-red-700">{stats.locked}</p>
          </div>
          <div className="rounded-lg bg-green-50 border border-green-200 p-4">
            <p className="text-sm text-green-600">🔓 Unlocked</p>
            <p className="text-2xl font-bold text-green-700">{stats.unlocked}</p>
          </div>
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
            <p className="text-sm text-blue-600">Avg Ratio</p>
            <p className="text-2xl font-bold text-blue-700">
              {stats.averageCollateralRatio.toFixed(0)}%
            </p>
          </div>
        </div>

        {/* Filters */}
        <TokenFilters onFilterChange={setFilters} />

        {/* Info Bar */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-gray-600">
            Showing <strong>{filteredTokens.length}</strong> of <strong>{tokens.length}</strong> tokens
          </p>
          <button
            onClick={refetch}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:bg-gray-300 transition"
          >
            {loading ? '🔄 Loading...' : '🔄 Refresh'}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-red-800">❌ {error}</p>
          </div>
        )}

        {/* Token Grid */}
        {loading ? (
          <div className="rounded-lg border border-gray-200 bg-white p-12 text-center">
            <div className="animate-spin text-4xl mb-2">🔄</div>
            <p className="text-gray-500">Loading tokens...</p>
          </div>
        ) : filteredTokens.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-12 text-center">
            <Coins size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500">
              {tokens.length === 0 
                ? 'No tokens created yet'
                : 'No tokens match the filters'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTokens.map((token) => (
              <TokenCard key={token.mint.toBase58()} token={token} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
