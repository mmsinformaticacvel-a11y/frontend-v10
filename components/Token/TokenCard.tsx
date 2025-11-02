'use client';

import React from 'react';
import { TokenDisplay } from '@/lib/types/token';
import { ExternalLink, Copy, Lock, Unlock, Calendar, Coins } from 'lucide-react';

interface TokenCardProps {
  token: TokenDisplay;
}

export function TokenCard({ token }: TokenCardProps) {
  const [copied, setCopied] = React.useState(false);

  const copyAddress = () => {
    navigator.clipboard.writeText(token.mint.toBase58());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatSupply = (supply: bigint) => {
    const formatted = Number(supply) / Math.pow(10, token.decimals);
    return formatted.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{token.name}</h3>
          <p className="text-sm text-gray-500">${token.symbol}</p>
        </div>
        <div className={`rounded-full px-3 py-1 text-xs font-medium ${
          token.isLocked 
            ? 'bg-red-100 text-red-700'
            : 'bg-green-100 text-green-700'
        }`}>
          {token.isLocked ? (
            <span className="flex items-center gap-1">
              <Lock size={12} /> Locked
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Unlock size={12} /> Unlocked
            </span>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-500 mb-1">📊 Collateral Ratio</p>
          <p className="text-lg font-semibold text-gray-900">
            {token.collateralRatio}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">💰 Total Supply</p>
          <p className="text-lg font-semibold text-gray-900">
            {formatSupply(token.supply)}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">🆔 Token ID</p>
          <p className="text-lg font-semibold text-gray-900">
            #{token.tokenId}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">📅 Age</p>
          <p className="text-lg font-semibold text-gray-900">
            {token.ageInDays}d
          </p>
        </div>
      </div>

      {/* Lock Duration */}
      {token.isLocked && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3">
          <p className="text-xs text-red-600 mb-1">🔒 Lock Duration</p>
          <p className="text-sm font-medium text-red-700">
            {Number(token.lockDurationSeconds) / (24 * 60 * 60)} days
          </p>
        </div>
      )}

      {/* Address */}
      <div className="mb-4">
        <p className="text-xs text-gray-500 mb-2">📍 Mint Address</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-xs bg-gray-50 rounded px-2 py-1 text-gray-700 overflow-hidden text-ellipsis">
            {token.mint.toBase58().slice(0, 8)}...{token.mint.toBase58().slice(-8)}
          </code>
          <button
            onClick={copyAddress}
            className="p-2 rounded hover:bg-gray-100 transition"
            title="Copy address"
          >
            {copied ? (
              <span className="text-green-600 text-xs">✓</span>
            ) : (
              <Copy size={14} className="text-gray-600" />
            )}
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <a
          href={token.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition flex items-center justify-center gap-2"
        >
          <ExternalLink size={14} />
          View on Explorer
        </a>
      </div>
    </div>
  );
}
