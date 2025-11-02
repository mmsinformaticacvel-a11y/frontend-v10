'use client';

import { useState, useCallback } from 'react';
import { useWallet, useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { 
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID 
} from '@solana/spl-token';
import { useAvailableTokenIds } from '@/lib/hooks/useAvailableTokenIds';
import { getConfig } from '@/lib/constants';
import { mintTokenRaw } from '@/lib/services/rawTransactions';
import { TransactionModal } from '@/components/UI/TransactionModal';
import toast from 'react-hot-toast';

// ✅ Função robusta de validação de endereço Solana
function isValidSolanaAddress(address: string): boolean {
  try {
    const pubkey = new PublicKey(address);
    return PublicKey.isOnCurve(pubkey.toBytes());
  } catch {
    return false;
  }
}

export function MintTokenForm() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const anchorWallet = useAnchorWallet();
  const { tokens: availableTokens, loading: tokensLoading } = useAvailableTokenIds();

  const [formData, setFormData] = useState({
    tokenId: '1',
    amount: '1000', // ✅ MUDANÇA: Agora valor "humano" (não precisa mais os 6 zeros)
    mintToOther: false,
    destinationAddress: '',
  });

  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [transactionResult, setTransactionResult] = useState<{
    signature: string;
  } | null>(null);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!anchorWallet) {
      toast.error('Wallet not connected');
      return;
    }

    setLoading(true);

    try {
      const config = getConfig();
      const tokenId = parseInt(formData.tokenId);
      
      // ✅ MUDANÇA CRÍTICA: Converter valor "humano" para raw amount
      // Usuário digita "1000" → Vira 1000000000 (1000 * 10^6)
      const humanAmount = parseFloat(formData.amount);
      
      if (isNaN(humanAmount) || humanAmount <= 0) {
        toast.error('Quantidade inválida');
        setLoading(false);
        return;
      }
      
      // Converter para raw amount (com 6 decimals)
      const rawAmount = Math.floor(humanAmount * 1_000_000);
      const amount = BigInt(rawAmount);

      console.log('💰 Valores:');
      console.log('  Humano:', humanAmount, 'tokens');
      console.log('  Raw:', rawAmount);
      console.log('  BigInt:', amount.toString());

      // 1. Encontrar token na lista
      const selectedToken = availableTokens.find(t => t.id === tokenId);
      if (!selectedToken) {
        toast.error('Token não encontrado');
        setLoading(false);
        return;
      }

      const tokenMint = new PublicKey(selectedToken.mint);

      // 2. ✅ Determinar e VALIDAR endereço de destino
      let destinationOwner: PublicKey;
      
      if (formData.mintToOther) {
        const addressInput = formData.destinationAddress.trim();
        
        // Validação 1: Campo vazio
        if (!addressInput) {
          toast.error('Informe o endereço de destino');
          setLoading(false);
          return;
        }
        
        // Validação 2: Formato básico (deve ter 32-44 caracteres)
        if (addressInput.length < 32 || addressInput.length > 44) {
          toast.error('Endereço inválido: tamanho incorreto');
          setLoading(false);
          return;
        }
        
        // Validação 3: Tentar criar PublicKey
        try {
          destinationOwner = new PublicKey(addressInput);
        } catch (error) {
          toast.error('Endereço inválido: formato incorreto');
          setLoading(false);
          return;
        }
        
        // Validação 4: Verificar se é um endereço válido on-curve
        if (!isValidSolanaAddress(addressInput)) {
          toast.error('Endereço inválido: não é uma carteira válida');
          setLoading(false);
          return;
        }
        
        // Validação 5: Não pode ser o endereço do admin (inútil)
        if (destinationOwner.equals(anchorWallet.publicKey)) {
          toast.error('Use "Minha carteira" para mintar para você mesmo');
          setLoading(false);
          return;
        }
        
        console.log('✅ Endereço de destino validado:', destinationOwner.toBase58());
        
      } else {
        // Mintar para própria carteira
        destinationOwner = anchorWallet.publicKey;
      }

      // 3. ✅ Derivar ATA do destino
      let ataAddress: PublicKey;
      
      try {
        ataAddress = getAssociatedTokenAddressSync(
          tokenMint,
          destinationOwner,
          false,
          TOKEN_2022_PROGRAM_ID
        );
        
        console.log('✅ ATA derivada com sucesso:', ataAddress.toBase58());
        
      } catch (error) {
        console.error('Erro ao derivar ATA:', error);
        toast.error('Erro ao calcular endereço da conta de token');
        setLoading(false);
        return;
      }

      console.log('🔍 Informações do Mint:');
      console.log('  Token ID:', tokenId);
      console.log('  Mint:', tokenMint.toBase58());
      console.log('  Destination Owner:', destinationOwner.toBase58());
      console.log('  Destination ATA:', ataAddress.toBase58());
      console.log('  Amount:', amount.toString());
      console.log('  Mintar para outra carteira:', formData.mintToOther);

      // 4. ✅ Chamar função de mint
      console.log('🚀 Iniciando mint...');
      
      const result = await mintTokenRaw(
        connection,
        anchorWallet,
        { tokenId, amount },
        tokenMint,
        ataAddress,
        destinationOwner,
        config.programId,
        config.statePDA,
        config.lastroVault
      );

      setTransactionResult({ signature: result.signature });
      setModalOpen(true);

      // Reset form (mas mantém token e opção de destino)
      setFormData({
        tokenId: formData.tokenId,
        amount: '1000', // ✅ Reset para valor humano
        mintToOther: formData.mintToOther,
        destinationAddress: formData.destinationAddress,
      });

      if (formData.mintToOther) {
        toast.success(`✅ ${humanAmount} tokens minteados para ${destinationOwner.toBase58().slice(0, 8)}...!`);
      } else {
        toast.success(`✅ ${humanAmount} tokens minteados com sucesso!`);
      }
      
    } catch (error: any) {
      console.error('❌ Mint error:', error);
      
      // ✅ Verificar se é "falso erro" (transação já processada = SUCESSO)
      if (error.message?.includes('already been processed') || 
          error.message?.includes('AlreadyProcessed')) {
        console.log('✅ Transação já processada - tratando como sucesso!');
        
        const signature = error.signature || 'Verifique no explorer';
        
        toast.success('✅ Tokens minteados com sucesso!');
        
        setTransactionResult({ signature });
        setModalOpen(true);
        
        setFormData({
          tokenId: formData.tokenId,
          amount: '1000',
          mintToOther: formData.mintToOther,
          destinationAddress: formData.destinationAddress,
        });
        
        return;
      }
      
      // Parse error message real
      let errorMessage = 'Erro ao mintear token';
      
      if (error.message?.includes('ConstraintHasOne')) {
        errorMessage = '🔒 Apenas o protocol_admin pode mintar tokens! Você não tem permissão.';
      } else if (error.message?.includes('seed derivation') || 
                 error.message?.includes('Associated address does not match')) {
        errorMessage = '❌ Erro ao derivar ATA. Verifique o endereço de destino.';
      } else if (error.message?.includes('ConstraintMut')) {
        errorMessage = 'Erro de configuração: account não marcada como writable';
      } else if (error.message?.includes('InsufficientCollateral')) {
        errorMessage = 'Lastro insuficiente no vault';
      } else if (error.message?.includes('TokensLocked')) {
        errorMessage = 'Tokens ainda bloqueados';
      } else if (error.message?.includes('User rejected')) {
        errorMessage = '🚫 Transação rejeitada ou inválida. Verifique o endereço de destino.';
      } else if (error.message?.includes('Simulation failed')) {
        errorMessage = 'Simulação falhou - verifique lastro e configurações';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [formData, anchorWallet, availableTokens, connection]);

  if (!wallet.connected) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <p className="text-gray-500">Conecte sua carteira para mintear tokens</p>
      </div>
    );
  }

  // ✅ Calcular preview do amount em raw
  const humanAmount = parseFloat(formData.amount) || 0;
  const rawAmount = Math.floor(humanAmount * 1_000_000);

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">🪙 Mintear Tokens</h2>
          <p className="mt-1 text-sm text-gray-600">
            Crie novos tokens para você ou para outra carteira
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Token Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🪙 Selecionar Token
            </label>

            {tokensLoading ? (
              <div className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 text-gray-500">
                ⏳ Carregando tokens...
              </div>
            ) : (
              <select
                value={formData.tokenId}
                onChange={(e) => setFormData({ ...formData, tokenId: e.target.value })}
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                {availableTokens.length > 0 ? (
                  availableTokens.map(token => (
                    <option key={token.id} value={token.id}>
                      ID #{token.id} - {token.name} ({token.symbol})
                    </option>
                  ))
                ) : (
                  <option value="">Nenhum token disponível</option>
                )}
              </select>
            )}

            <p className="mt-1 text-xs text-gray-500">
              Selecione um token já criado para mintear
            </p>
          </div>

          {/* ✅ Amount Input - AGORA HUMANIZADO! */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📊 Quantidade de Tokens
            </label>
            <input
              type="text"
              value={formData.amount}
              onChange={(e) => {
                // Aceitar números e ponto decimal
                const value = e.target.value.replace(/[^0-9.]/g, '');
                // Permitir apenas um ponto decimal
                const parts = value.split('.');
                const cleaned = parts.length > 2 
                  ? parts[0] + '.' + parts.slice(1).join('')
                  : value;
                setFormData({ ...formData, amount: cleaned });
              }}
              placeholder="1000"
              required
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-lg font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            
            {/* ✅ Preview do valor em raw (só para conferência) */}
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  ✅ Você vai criar:
                </span>
                <span className="font-bold text-green-600">
                  {humanAmount.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 6 })} tokens
                </span>
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Raw amount (com 6 decimals):</span>
                <span className="font-mono">
                  {rawAmount.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>
          </div>

          {/* Opção de destino */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🎯 Destino
            </label>
            
            <div className="space-y-3">
              {/* Opção 1: Minha carteira */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mintDestination"
                  checked={!formData.mintToOther}
                  onChange={() => setFormData({ ...formData, mintToOther: false })}
                  disabled={loading}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700">
                  💼 Mintar para minha carteira (admin)
                </span>
              </label>

              {/* Opção 2: Outra carteira */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mintDestination"
                  checked={formData.mintToOther}
                  onChange={() => setFormData({ ...formData, mintToOther: true })}
                  disabled={loading}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-gray-700">
                  🌐 Mintar para outra carteira
                </span>
              </label>

              {/* Input de endereço */}
              {formData.mintToOther && (
                <div className="ml-6 mt-2">
                  <input
                    type="text"
                    value={formData.destinationAddress}
                    onChange={(e) => setFormData({ ...formData, destinationAddress: e.target.value })}
                    placeholder="Cole o endereço da carteira de destino"
                    required={formData.mintToOther}
                    disabled={loading}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    ✅ Deve ser um endereço Solana válido (32-44 caracteres)
                  </p>
                  
                  {/* Preview de validação */}
                  {formData.destinationAddress && (
                    <div className="mt-2 text-xs">
                      {isValidSolanaAddress(formData.destinationAddress.trim()) ? (
                        <span className="text-green-600">✅ Endereço válido</span>
                      ) : (
                        <span className="text-red-600">❌ Endereço inválido</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Info Box */}
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">ℹ️</span>
              <div className="text-sm text-blue-800">
                <p className="font-semibold mb-1">Como funciona:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Digite a quantidade de forma <strong>simples</strong> (ex: 1000 = mil tokens)</li>
                  <li>O sistema converte automaticamente para 6 decimals</li>
                  <li>A ATA será criada automaticamente se não existir</li>
                  <li>Tudo acontece em UMA transação</li>
                  <li>Você precisa ter lastro suficiente no vault</li>
                  {formData.mintToOther && (
                    <li className="font-semibold text-blue-900">
                      🌐 Os tokens irão para a carteira de destino!
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || availableTokens.length === 0 || !formData.amount || humanAmount <= 0}
            className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {loading 
              ? '⏳ Minteando...' 
              : formData.mintToOther 
                ? `🚀 Mintear ${humanAmount.toLocaleString('pt-BR')} Tokens para Outra Carteira` 
                : `🚀 Mintear ${humanAmount.toLocaleString('pt-BR')} Tokens`
            }
          </button>
        </form>
      </div>

      {/* Success Modal */}
      {transactionResult && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          signature={transactionResult.signature}
          type="mint_token"
        />
      )}
    </>
  );
}
