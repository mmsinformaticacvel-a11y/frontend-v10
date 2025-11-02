'use client';

import { Header } from '@/components/Layout/Header';
import { CreateTokenForm } from '@/components/Admin/CreateTokenForm';
import { MintTokenForm } from '@/components/Admin/MintTokenForm';
import { InitializeTransferHookForm } from '@/components/Admin/InitializeTransferHookForm';
import { useWallet } from '@solana/wallet-adapter-react';
import { PROTOCOL_ADMIN } from '@/lib/constants';  // ✅ Usar PROTOCOL_ADMIN

export default function AdminPage() {
  const wallet = useWallet();
  const isAdmin = wallet.publicKey?.toBase58() === PROTOCOL_ADMIN().toBase58();  // ✅

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">
            ⚙️ Administração
          </h1>
          <p className="mt-2 text-gray-600">
            Gerenciamento de tokens e configurações do protocolo
          </p>
        </div>

        {wallet.connected && !isAdmin && (
          <div className="mb-6 rounded-lg bg-yellow-50 border border-yellow-200 p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h3 className="font-semibold text-yellow-900">Acesso Restrito</h3>
                <p className="text-sm text-yellow-800 mt-1">
                  Apenas a carteira <strong>Protocol Admin</strong> pode criar tokens.
                </p>
                <p className="text-xs font-mono text-yellow-700 mt-2">
                  Admin: {PROTOCOL_ADMIN().toBase58()}
                </p>
              </div>
            </div>
          </div>
        )}

        {!wallet.connected ? (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
            <p className="text-4xl mb-2">🔐</p>
            <p className="text-gray-500">Conecte sua carteira para acessar o painel de administração</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            <CreateTokenForm />
            <MintTokenForm />
	    <InitializeTransferHookForm /> {/* ✅ ADICIONE AQUI */}	
            <div className="rounded-lg border border-gray-200 bg-white p-6 opacity-50">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                🔥 Burn de Tokens
              </h3>
              <p className="text-sm text-gray-500">Em desenvolvimento...</p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-6 opacity-50">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                🎨 Mint de Tokens
              </h3>
              <p className="text-sm text-gray-500">Em desenvolvimento...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
