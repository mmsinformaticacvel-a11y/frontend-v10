'use client';

import { ParsedTransaction } from '@/lib/hooks/useTransactionHistory';

interface TransactionRowProps {
  transaction: ParsedTransaction;
}

export function TransactionRow({ transaction }: TransactionRowProps) {
  const typeConfig = {
    DEPOSIT: { emoji: '💰', color: 'bg-green-50 border-green-200', textColor: 'text-green-800', label: 'Depósito' },
    WITHDRAW: { emoji: '💸', color: 'bg-orange-50 border-orange-200', textColor: 'text-orange-800', label: 'Saque' },
    TOKEN_CREATED: { emoji: '🪙', color: 'bg-blue-50 border-blue-200', textColor: 'text-blue-800', label: 'Token Criado' },
    METADATA_CREATED: { emoji: '🏷️', color: 'bg-purple-50 border-purple-200', textColor: 'text-purple-800', label: 'Metadata' },
    UNKNOWN: { emoji: '❓', color: 'bg-gray-50 border-gray-200', textColor: 'text-gray-800', label: 'Desconhecido' },
  };

  const config = typeConfig[transaction.type] || typeConfig.UNKNOWN;

  return (
    <div className={`rounded-lg border p-4 ${config.color} hover:shadow-md transition`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-3xl">{config.emoji}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className={`font-semibold text-lg ${config.textColor}`}>
                  {config.label}
                </span>
                <span className={`text-xs px-2 py-1 rounded ${
                  transaction.success 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-red-100 text-red-700'
                }`}>
                  {transaction.success ? '✅ Success' : '❌ Failed'}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                {new Date(transaction.timestamp * 1000).toLocaleString('pt-BR')}
              </p>
            </div>
          </div>

          {(transaction.type === 'DEPOSIT' || transaction.type === 'WITHDRAW') && (
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <p className="text-xs text-gray-500">Valor</p>
                <p className="text-lg font-bold text-gray-900">
                  {transaction.amount.toFixed(2)} USDC
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Signer</p>
                <p className="text-sm font-mono text-gray-700">
                  {transaction.signer.slice(0, 8)}...{transaction.signer.slice(-8)}
                </p>
              </div>
            </div>
          )}

          {(transaction.type === 'TOKEN_CREATED' || transaction.type === 'METADATA_CREATED') && (
            <div className="mb-3 space-y-1">
              <p className="text-sm text-gray-600">
                ✅ Token criado com sucesso no programa
              </p>
            </div>
          )}

          <div className="mb-2">
            <p className="text-xs text-gray-500 mb-1">Assinatura</p>
            <code className="text-xs bg-gray-100 px-2 py-1 rounded block break-all">
              {transaction.signature}
            </code>
          </div>

          <a
            href={`https://explorer.solana.com/tx/${transaction.signature}?cluster=devnet`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 hover:underline"
          >
            🔗 Ver no Solana Explorer
          </a>
        </div>
      </div>
    </div>
  );
}
