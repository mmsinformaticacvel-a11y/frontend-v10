'use client';

import { Header } from '@/components/Layout/Header';
import { DepositCollateral, WithdrawCollateral } from '@/components/Collateral';
import { VaultDashboard } from '@/components/Collateral/VaultDashboard';
import { useWallet } from '@solana/wallet-adapter-react';
import { TREASURY_OWNER } from '@/lib/constants';

export default function CollateralPage() {
  const wallet = useWallet();
  const isTreasuryOwner = wallet.publicKey?.toBase58() === TREASURY_OWNER().toBase58();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">
            Gerenciamento de Lastro
          </h1>
          <p className="mt-2 text-gray-600">
            Gerencie depósitos e saques de USDC no vault do protocolo
          </p>
        </div>

        <VaultDashboard />

        {wallet.connected && !isTreasuryOwner && (
          <div className="mb-6 rounded-lg bg-yellow-50 border border-yellow-200 p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h3 className="font-semibold text-yellow-900">Acesso Restrito</h3>
                <p className="text-sm text-yellow-800 mt-1">
                  Apenas a carteira <strong>Treasury Owner</strong> pode gerenciar o lastro.
                </p>
                <p className="text-xs font-mono text-yellow-700 mt-2">
                  Treasury: {TREASURY_OWNER().toBase58()}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <DepositCollateral />
          <WithdrawCollateral />
        </div>
      </main>
    </div>
  );
}

