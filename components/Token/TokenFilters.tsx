'use client';

import React from 'react';
import { TokenFilters as Filters } from '@/lib/types/token';
import { Search, Filter } from 'lucide-react';

interface TokenFiltersProps {
  onFilterChange: (filters: Filters) => void;
}

export function TokenFilters({ onFilterChange }: TokenFiltersProps) {
  const [filters, setFilters] = React.useState<Filters>({
    search: '',
    locked: 'ALL',
    sortBy: 'NEWEST',
  });

  const updateFilters = (updates: Partial<Filters>) => {
    const newFilters = { ...filters, ...updates };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Search size={16} className="inline mr-1" />
            Search
          </label>
          <input
            type="text"
            placeholder="Name or symbol..."
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Lock Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Filter size={16} className="inline mr-1" />
            Lock Status
          </label>
          <select
            value={filters.locked}
            onChange={(e) => updateFilters({ locked: e.target.value as any })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Tokens</option>
            <option value="LOCKED">🔒 Locked Only</option>
            <option value="UNLOCKED">🔓 Unlocked Only</option>
          </select>
        </div>

        {/* Sort By */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sort By
          </label>
          <select
            value={filters.sortBy}
            onChange={(e) => updateFilters({ sortBy: e.target.value as any })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="NEWEST">📅 Newest First</option>
            <option value="OLDEST">📅 Oldest First</option>
            <option value="NAME">🔤 Name (A-Z)</option>
            <option value="SUPPLY">💰 Supply (High-Low)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
