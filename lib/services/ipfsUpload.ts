// Usando Pinata (serviço IPFS gratuito)
const PINATA_API_KEY = process.env.NEXT_PUBLIC_PINATA_API_KEY || '';
const PINATA_SECRET_KEY = process.env.NEXT_PUBLIC_PINATA_SECRET_KEY || '';
const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT || '';

export interface TokenMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  external_url?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export async function uploadToIPFS(
  imageFile: File,
  metadata: {
    name: string;
    symbol: string;
    description: string;
    externalUrl?: string;
  }
): Promise<{ imageUri: string; metadataUri: string }> {
  try {
    console.log('📤 Uploading image to IPFS...');

    // 1. Upload da imagem
    const imageFormData = new FormData();
    imageFormData.append('file', imageFile);

    const imageResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: imageFormData,
    });

    if (!imageResponse.ok) {
      throw new Error(`Image upload failed: ${imageResponse.statusText}`);
    }

    const imageData = await imageResponse.json();
    const imageUri = `https://gateway.pinata.cloud/ipfs/${imageData.IpfsHash}`;
    console.log('✅ Image uploaded:', imageUri);

    // 2. Criar metadata JSON
    const metadataJson: TokenMetadata = {
      name: metadata.name,
      symbol: metadata.symbol,
      description: metadata.description,
      image: imageUri,
      external_url: metadata.externalUrl || '',
      attributes: [
        {
          trait_type: 'Type',
          value: 'Stablecoin',
        },
        {
          trait_type: 'Network',
          value: 'Solana',
        },
      ],
    };

    console.log('📤 Uploading metadata to IPFS...');

    // 3. Upload do metadata
    const metadataBlob = new Blob([JSON.stringify(metadataJson, null, 2)], {
      type: 'application/json',
    });

    const metadataFormData = new FormData();
    metadataFormData.append('file', metadataBlob, 'metadata.json');

    const metadataResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: metadataFormData,
    });

    if (!metadataResponse.ok) {
      throw new Error(`Metadata upload failed: ${metadataResponse.statusText}`);
    }

    const metadataData = await metadataResponse.json();
    const metadataUri = `https://gateway.pinata.cloud/ipfs/${metadataData.IpfsHash}`;
    console.log('✅ Metadata uploaded:', metadataUri);

    return {
      imageUri,
      metadataUri,
    };
  } catch (error) {
    console.error('❌ IPFS upload error:', error);
    throw error;
  }
}

// ✅ Versão MOCK para testar sem IPFS (desenvolvimento)
export async function uploadToIPFSMock(
  imageFile: File,
  metadata: {
    name: string;
    symbol: string;
    description: string;
  }
): Promise<{ imageUri: string; metadataUri: string }> {
  console.warn('⚠️ Using MOCK IPFS upload (development only)');
  
  // Simula delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    imageUri: `https://placeholder.com/token-images/${metadata.symbol.toLowerCase()}.png`,
    metadataUri: `https://placeholder.com/metadata/${metadata.symbol.toLowerCase()}.json`,
  };
}
