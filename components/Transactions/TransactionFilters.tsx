'use client';

import { useState } from 'react';

interface TransactionFiltersProps {
  onFilterChange: (filters: FilterState) => void;
}

export interface FilterState {
  type: 'ALL' | 'DEPOSIT' | 'WITHDRAW' | 'TOKEN_CREATED';
  period: 'ALL' | 'TODAY' | 'WEEK' | 'MONTH';
  search: string;
}

export function TransactionFilters({ onFilterChange }: TransactionFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    type: 'ALL',
    period: 'ALL',
    search: '',
  });

  const handleChange = (key: keyof FilterState, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 mb-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            🔍 Tipo de Transação
          </label>
          <select
            value={filters.type}
            onChange={(e) => handleChange('type', e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="ALL">Todas</option>
            <option value="DEPOSIT">💰 Depósitos</option>
            <option value="WITHDRAW">💸 Saques</option>
            <option value="TOKEN_CREATED">🪙 Tokens Criados</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            📅 Período
          </label>
          <select
            value={filters.period}
            onChange={(e) => handleChange('period', e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="ALL">Todo período</option>
            <option value="TODAY">Hoje</option>
            <option value="WEEK">Última semana</option>
            <option value="MONTH">Último mês</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            🔎 Buscar Assinatura
          </label>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => handleChange('search', e.target.value)}
            placeholder="Digite parte da assinatura..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </div>
    </div>
  );
}
