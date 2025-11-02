'use client';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  signature: string;
  type: 'deposit' | 'withdraw' | 'create_token';
  amount?: number;
  mintAddress?: string;
}

export function TransactionModal({ 
  isOpen, 
  onClose, 
  signature, 
  type,
  amount = 0,
  mintAddress 
}: TransactionModalProps) {
  if (!isOpen) return null;

  const typeConfig = {
    deposit: { emoji: '💰', title: 'Depósito Realizado', color: 'green' },
    withdraw: { emoji: '💸', title: 'Saque Realizado', color: 'orange' },
    create_token: { emoji: '🪙', title: 'Token Criado', color: 'blue' },
  };

  const config = typeConfig[type];
  const explorerUrl = `https://explorer.solana.com/tx/${signature}?cluster=devnet`;

  const handleCopy = () => {
    navigator.clipboard.writeText(signature);
    alert('Assinatura copiada!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="text-center mb-4">
          <div className="text-6xl mb-2">{config.emoji}</div>
          <h2 className="text-2xl font-bold text-gray-900">{config.title}</h2>
          <p className="text-sm text-gray-500 mt-1">Transação confirmada com sucesso!</p>
        </div>

        {/* Valor (para deposit/withdraw) */}
        {amount > 0 && type !== 'create_token' && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Valor</p>
            <p className="text-xl font-bold text-gray-900">{amount.toFixed(2)} USDC</p>
          </div>
        )}

        {/* Mint Address (para create_token) */}
        {mintAddress && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-600 mb-1">🪙 Mint Address</p>
            <code className="text-xs bg-white px-2 py-1 rounded block break-all">
              {mintAddress}
            </code>
          </div>
        )}

        {/* Assinatura */}
        <div className="mb-6">
          <p className="text-xs text-gray-500 mb-2">Assinatura da Transação:</p>
          <code className="text-xs bg-gray-100 px-2 py-1 rounded block break-all">
            {signature}
          </code>
        </div>

        {/* Botões */}
        <div className="flex gap-3">
          <button
            onClick={handleCopy}
            className="flex-1 rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-700 transition"
          >
            📋 Copiar
          </button>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 text-center transition"
          >
            🔗 Explorer
          </a>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 rounded-lg bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200 transition"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}

