import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppWalletProvider } from '@/lib/context/WalletProvider';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Protocolo 10 - Token Manager',
  description: 'Gerenciador do Protocolo 10 Token-2022',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <AppWalletProvider>
          {children}
        </AppWalletProvider>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}


