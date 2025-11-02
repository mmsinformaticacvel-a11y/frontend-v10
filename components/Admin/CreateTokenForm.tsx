'use client';

import { useState, useCallback, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { useCreateToken } from '@/lib/hooks/useCreateToken';
import { useAvailableTokenIds } from '@/lib/hooks/useAvailableTokenIds';
import { TransactionModal } from '@/components/UI/TransactionModal';
import toast from 'react-hot-toast';

export function CreateTokenForm() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { createToken, loading, uploadProgress } = useCreateToken();
  const { tokens: availableTokens, nextId, loading: tokensLoading } = useAvailableTokenIds();

  const [formData, setFormData] = useState({
    tokenId: '1',
    name: '',
    symbol: '',
    description: '',
    initialRatio: '1.00',
    lockDurationDays: '0',
  });

  // Auto-set nextId quando carregar
  useEffect(() => {
    if (nextId && nextId > 0) {
      setFormData(prev => ({
        ...prev,
        tokenId: nextId.toString()
      }));
    }
  }, [nextId]);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  
  const [modalOpen, setModalOpen] = useState(false);
  const [transactionResult, setTransactionResult] = useState<{
    signature: string;
    mintAddress: string;
    imageUri: string;
    metadataUri: string;
  } | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB');
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageFile) {
      toast.error('Please select an image');
      return;
    }

    const result = await createToken(imageFile, {
      tokenId: parseInt(formData.tokenId),
      name: formData.name,
      symbol: formData.symbol.toUpperCase(),
      description: formData.description,
      initialRatio: parseFloat(formData.initialRatio),
      lockDurationDays: parseInt(formData.lockDurationDays),
    });

    if (result?.success) {
      setTransactionResult({
        signature: result.signature,
        mintAddress: result.mintAddress,
        imageUri: result.imageUri,
        metadataUri: result.metadataUri,
      });
      setModalOpen(true);
      
      // Reset form
      setFormData({
        tokenId: nextId.toString(),
        name: '',
        symbol: '',
        description: '',
        initialRatio: '1.00',
        lockDurationDays: '0',
      });
      setImageFile(null);
      setImagePreview('');
    }
  }, [imageFile, formData, createToken, nextId]);

  if (!wallet.connected) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <p className="text-gray-500">Connect your wallet to create tokens</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">🪙 Criar Novo Token</h2>
          <p className="mt-1 text-sm text-gray-600">
            Crie uma nova stablecoin lastreada em USDC
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ✅ TOKEN ID SELECTOR - ALTERADO */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🆔 Token ID (1-255)
            </label>
            
            {tokensLoading ? (
              <div className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-gray-50 text-gray-500">
                ⏳ Carregando IDs disponíveis...
              </div>
            ) : (
              <select
                value={formData.tokenId}
                onChange={(e) => setFormData({ ...formData, tokenId: e.target.value })}
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                {/* Mostrar próximo ID disponível em destaque */}
                <optgroup label="➕ Próximo disponível">
                  <option value={nextId.toString()}>
                    Token ID #{nextId}
                  </option>
                </optgroup>

                {/* Mostrar tokens já criados com seus nomes */}
                {availableTokens.length > 0 && (
                  <optgroup label="📦 Tokens já criados (referência)">
                    {availableTokens.map(token => (
                      <option 
                        key={token.id} 
                        value={token.id}
                        disabled
                      >
                        ID #{token.id} - {token.name}
                      </option>
                    ))}
                  </optgroup>
                )}

                {/* Outros IDs disponíveis */}
                <optgroup label="🆓 Outros IDs disponíveis">
                  {Array.from({ length: 255 }, (_, i) => i + 1)
                    .filter(id => 
                      !availableTokens.some(t => t.id === id)
                    )
                    .map(id => (
                      <option key={id} value={id}>
                        Token ID #{id}
                      </option>
                    ))}
                </optgroup>
              </select>
            )}
            
            <p className="mt-1 text-xs text-gray-500">
              ✅ Os IDs já criados aparecem para referência (desativados).
              📍 Use o próximo ID disponível ou escolha outro livre.
            </p>
          </div>

          {/* Upload de Imagem */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🖼️ Logo do Token
            </label>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-32 h-32 rounded-lg object-cover border-2 border-gray-300"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                    <span className="text-4xl">🖼️</span>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={loading}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <p className="mt-2 text-xs text-gray-500">
                  PNG, JPG ou GIF • Max 5MB • Recomendado: 512x512px
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome do Token
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Brazilian Real"
                required
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            {/* Símbolo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Símbolo
              </label>
              <input
                type="text"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                placeholder="Ex: BRL"
                maxLength={10}
                required
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>

          {/* Descrição */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descrição
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Descreva a finalidade deste token..."
              rows={3}
              required
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Initial Ratio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ratio Inicial (USDC)
              </label>
              <input
                type="number"
                value={formData.initialRatio}
                onChange={(e) => setFormData({ ...formData, initialRatio: e.target.value })}
                step="0.000001"
                min="0"
                required
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
              <p className="mt-1 text-xs text-gray-500">
                Ex: 5.50 significa 1 {formData.symbol || 'TOKEN'} = 5.50 USDC
              </p>
            </div>

            {/* Lock Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🔒 Lock Duration (dias)
              </label>
              <input
                type="number"
                value={formData.lockDurationDays}
                onChange={(e) => setFormData({ ...formData, lockDurationDays: e.target.value })}
                min="0"
                max="3650"
                required
                disabled={loading}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
              <p className="mt-1 text-xs text-gray-500">
                0 = sem lock, 365 = 1 ano
              </p>
            </div>
          </div>

          {/* Upload Progress */}
          {uploadProgress && (
            <div className="rounded-lg bg-purple-50 border border-purple-200 p-4">
              <p className="text-sm text-purple-800 flex items-center gap-2">
                <span className="animate-spin">⏳</span>
                {uploadProgress}
              </p>
            </div>
          )}

          {/* Botão Submit */}
          <button
            type="submit"
            disabled={loading || !imageFile}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {loading ? '⏳ Criando Token...' : '🚀 Criar Token'}
          </button>
        </form>
      </div>

      {/* Modal de Sucesso */}
      {transactionResult && (
        <TransactionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          signature={transactionResult.signature}
          type="create_token"
          mintAddress={transactionResult.mintAddress}
        />
      )}
    </>
  );
}

