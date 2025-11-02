import { useState, useRef } from 'react';
import { useConnection, useAnchorWallet } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { getConfig } from '../constants';
import { uploadToIPFS } from '../services/ipfsUpload';
import { createTokenWithMetadataRaw } from '../services/rawTransactions';  // ✅ NOVO NOME
import toast from 'react-hot-toast';

export interface CreateTokenResult {
  success: boolean;
  signature: string;
  mintAddress: string;
  tokenInfoPDA: string;
  imageUri: string;
  metadataUri: string;
}

export function useCreateToken() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  
  const isExecutingRef = useRef(false);

  const createToken = async (
    imageFile: File,
    params: {
      tokenId: number;
      name: string;
      symbol: string;
      description: string;
      initialRatio: number;
      lockDurationDays: number;
    }
  ): Promise<CreateTokenResult | null> => {
    if (isExecutingRef.current) {
      console.warn('⚠️ Já está criando um token, aguarde...');
      return null;
    }

    if (!wallet) {
      toast.error('Wallet not connected');
      return null;
    }

    isExecutingRef.current = true;
    setLoading(true);

    try {
      const config = getConfig();

      // 1. Upload IPFS
      setUploadProgress('📤 Uploading to IPFS...');
      console.log('📤 Uploading to IPFS...');

      const { imageUri, metadataUri } = await uploadToIPFS(imageFile, {
        name: params.name,
        symbol: params.symbol,
        description: params.description,
      });

      console.log('✅ IPFS Upload complete!');
      console.log('🖼️ Image URI:', imageUri);
      console.log('📋 Metadata URI:', metadataUri);

      // 2. Criar token + metadata (UMA TRANSAÇÃO SÓ!)
      setUploadProgress('🔨 Creating token with metadata...');
      console.log('🔨 Creating token + metadata on Solana...');

      await new Promise(resolve => setTimeout(resolve, 1000));

      const result = await createTokenWithMetadataRaw(  // ✅ NOME NOVO
        connection,
        wallet,
        {
          tokenId: params.tokenId,
          name: params.name,
          symbol: params.symbol,
          uri: metadataUri,
          initialRatio: params.initialRatio,
          lockDurationDays: params.lockDurationDays,
        },
        config.programId,
        config.statePDA,
        config.usdcMint
      );

      console.log('✅ TOKEN + METADATA CRIADOS!');
      console.log('🪙 Mint Address:', result.mintAddress.toBase58());
      console.log('📝 Signature:', result.signature);
      
      toast.success(`Token ${params.symbol} criado com metadados!`);

      return {
        success: true,
        signature: result.signature,
        mintAddress: result.mintAddress.toBase58(),
        tokenInfoPDA: result.tokenInfoPDA.toBase58(),
        imageUri,
        metadataUri,
      };

    } catch (error: any) {
      console.error('❌ Create token error:', error);
      toast.error(error.message || 'Failed to create token');
      return null;
    } finally {
      setLoading(false);
      setUploadProgress('');
      setTimeout(() => {
        isExecutingRef.current = false;
      }, 3000);
    }
  };

  return {
    createToken,
    loading,
    uploadProgress,
  };
}

