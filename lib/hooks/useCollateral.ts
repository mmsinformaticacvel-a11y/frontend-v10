import { useState, useRef } from 'react';
import { useConnection, useWallet, useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { getConfig } from '../constants';
import { depositCollateralRaw, withdrawCollateralRaw } from '../services/rawTransactions';
import toast from 'react-hot-toast';

export function useCollateral() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const anchorWallet = useAnchorWallet();
  const [loading, setLoading] = useState(false);
  const [vaultBalance, setVaultBalance] = useState<number>(0);
  
  // ✅ Lock para prevenir execução dupla
  const isExecutingRef = useRef(false);

  const fetchVaultBalance = async () => {
    try {
      const config = getConfig();
      const balance = await connection.getTokenAccountBalance(config.lastroVault);
      setVaultBalance(balance.value.uiAmount || 0);
      return balance.value.uiAmount || 0;
    } catch (error) {
      console.error('❌ Error fetching vault balance:', error);
      return 0;
    }
  };

  const depositCollateral = async (amount: number) => {
    // ✅ Verificar se já está executando
    if (isExecutingRef.current) {
      console.warn('⚠️ Depósito já está em andamento, ignorando chamada duplicada');
      return null;
    }

    if (!wallet.publicKey || !anchorWallet) {
      toast.error('Wallet not connected');
      return null;
    }

    // ✅ Ativar lock
    isExecutingRef.current = true;
    setLoading(true);

    try {
      const config = getConfig();
      
      if (amount <= 0) {
        toast.error('Amount must be greater than 0');
        return null;
      }

      if (wallet.publicKey.toBase58() !== config.treasuryOwner.toBase58()) {
        toast.error('Only Treasury Owner can deposit collateral');
        return null;
      }

      const userUsdcAccount = getAssociatedTokenAddressSync(
        config.usdcMint,
        wallet.publicKey,
        false,
        TOKEN_2022_PROGRAM_ID
      );

      const userBalance = await connection.getTokenAccountBalance(userUsdcAccount);
      if ((userBalance.value.uiAmount || 0) < amount) {
        toast.error(`Insufficient USDC balance. You have ${userBalance.value.uiAmount} USDC`);
        return null;
      }

      console.log(`🚀 Iniciando depósito de ${amount} USDC...`);

      const signature = await depositCollateralRaw(
        connection,
        anchorWallet,
        amount,
        userUsdcAccount,
        config.lastroVault,
        config.usdcMint,
        config.statePDA,
        config.programId,
        TOKEN_2022_PROGRAM_ID
      );

      console.log(`✅ DEPÓSITO CONCLUÍDO!`);
      console.log(`💰 Valor: ${amount} USDC`);
      console.log(`📝 Signature: ${signature}`);
      console.log(`🔗 Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
      
      // ✅ Aguardar um pouco antes de atualizar saldo
      await new Promise(resolve => setTimeout(resolve, 2000));
      await fetchVaultBalance();
      
      return { success: true, signature, amount, type: 'deposit' as const };
      
    } catch (error: any) {
      console.error('❌ Deposit error:', error);
      
      // ✅ Ignorar erro de transação já processada
      if (error.message?.includes('already been processed')) {
        console.warn('⚠️ Transação já foi processada anteriormente');
        return null;
      }
      
      toast.error(error.message || 'Failed to deposit');
      return null;
    } finally {
      setLoading(false);
      // ✅ Desativar lock após 3 segundos (tempo de segurança)
      setTimeout(() => {
        isExecutingRef.current = false;
      }, 3000);
    }
  };

  const withdrawCollateral = async (amount: number) => {
    // ✅ Verificar se já está executando
    if (isExecutingRef.current) {
      console.warn('⚠️ Saque já está em andamento, ignorando chamada duplicada');
      return null;
    }

    if (!wallet.publicKey || !anchorWallet) {
      toast.error('Wallet not connected');
      return null;
    }

    // ✅ Ativar lock
    isExecutingRef.current = true;
    setLoading(true);

    try {
      const config = getConfig();
      
      if (amount <= 0) {
        toast.error('Amount must be greater than 0');
        return null;
      }

      if (wallet.publicKey.toBase58() !== config.treasuryOwner.toBase58()) {
        toast.error('Only Treasury Owner can withdraw collateral');
        return null;
      }

      if (vaultBalance < amount) {
        toast.error(`Insufficient vault balance. Available: ${vaultBalance} USDC`);
        return null;
      }

      const destination = getAssociatedTokenAddressSync(
        config.usdcMint,
        wallet.publicKey,
        false,
        TOKEN_2022_PROGRAM_ID
      );

      console.log(`🚀 Iniciando saque de ${amount} USDC...`);

      const signature = await withdrawCollateralRaw(
        connection,
        anchorWallet,
        amount,
        destination,
        config.lastroVault,
        config.usdcMint,
        config.statePDA,
        config.programId,
        TOKEN_2022_PROGRAM_ID
      );

      console.log(`✅ SAQUE CONCLUÍDO!`);
      console.log(`💰 Valor: ${amount} USDC`);
      console.log(`📝 Signature: ${signature}`);
      console.log(`🔗 Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
      
      // ✅ Aguardar antes de atualizar
      await new Promise(resolve => setTimeout(resolve, 2000));
      await fetchVaultBalance();
      
      return { success: true, signature, amount, type: 'withdraw' as const };
      
    } catch (error: any) {
      console.error('❌ Withdraw error:', error);
      
      // ✅ Ignorar erro de transação já processada
      if (error.message?.includes('already been processed')) {
        console.warn('⚠️ Transação já foi processada, mas pode ter sido bem-sucedida');
        toast.warning('Transação pode ter sido processada. Verifique o saldo.');
        
        // ✅ Ainda assim atualizar o saldo
        await new Promise(resolve => setTimeout(resolve, 2000));
        await fetchVaultBalance();
        
        return null;
      }
      
      toast.error(error.message || 'Failed to withdraw');
      return null;
    } finally {
      setLoading(false);
      // ✅ Desativar lock após 3 segundos
      setTimeout(() => {
        isExecutingRef.current = false;
      }, 3000);
    }
  };

  return {
    loading,
    vaultBalance,
    fetchVaultBalance,
    depositCollateral,
    withdrawCollateral,
  };
}
