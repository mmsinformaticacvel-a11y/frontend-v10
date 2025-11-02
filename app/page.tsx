'use client';

import { Header } from '@/components/Layout/Header';
import { useWallet } from '@solana/wallet-adapter-react';
import Link from 'next/link';

export default function Home() {
  const { connected } = useWallet();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg bg-white p-8 shadow">
          <h2 className="text-3xl font-bold text-gray-900">
            Dashboard do Protocolo 10
          </h2>
          <p className="mt-4 text-gray-600">
            {connected 
              ? '✅ Carteira conectada! Gerencie seus tokens aqui.' 
              : '⚠️ Conecte sua carteira para começar.'}
          </p>
          
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-lg border border-gray-200 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                Program ID
              </h3>
              <p className="text-xs font-mono text-gray-900 break-all">
                FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC
              </p>
            </div>
            
            <div className="rounded-lg border border-gray-200 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                State PDA
              </h3>
              <p className="text-xs font-mono text-gray-900 break-all">
                GysrQjgWhHDzPXMueHTCAiXs3jxrv7XrQ4QaWf95VSPf
              </p>
            </div>
            
            <div className="rounded-lg border border-gray-200 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                Status
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-2xl">✅</span>
                <span className="text-lg font-semibold text-green-600">
                  Operacional
                </span>
              </div>
            </div>
          </div>

          {/* Ações Rápidas */}
          {connected && (
            <div className="mt-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Ações Rápidas
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Link href="/token/create">
                  <div className="rounded-lg border-2 border-blue-500 bg-blue-50 p-4 text-center hover:bg-blue-100 transition cursor-pointer">
                    <span className="text-2xl mb-2 block">🪙</span>
                    <span className="font-semibold text-blue-900">Criar Token</span>
                  </div>
                </Link>
                
                <Link href="/collateral">
                  <div className="rounded-lg border-2 border-green-500 bg-green-50 p-4 text-center hover:bg-green-100 transition cursor-pointer">
                    <span className="text-2xl mb-2 block">💵</span>
                    <span className="font-semibold text-green-900">Gerenciar Lastro</span>
                  </div>
                </Link>
                
                <Link href="/admin">
                  <div className="rounded-lg border-2 border-purple-500 bg-purple-50 p-4 text-center hover:bg-purple-100 transition cursor-pointer">
                    <span className="text-2xl mb-2 block">⚙️</span>
                    <span className="font-semibold text-purple-900">Admin Panel</span>
                  </div>
                </Link>
                
                <Link href="/transactions">
                  <div className="rounded-lg border-2 border-orange-500 bg-orange-50 p-4 text-center hover:bg-orange-100 transition cursor-pointer">
                    <span className="text-2xl mb-2 block">📊</span>
                    <span className="font-semibold text-orange-900">Transações</span>
                  </div>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

