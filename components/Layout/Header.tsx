'use client';

import { WalletConnect } from '../Wallet/WalletConnect';

export function Header() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Protocolo 10
            </h1>
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
              Devnet
            </span>
          </div>
          <WalletConnect />
        </div>
      </div>
    </header>
  );
}

