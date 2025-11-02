import { PublicKey } from '@solana/web3.js';

export interface ProtocolConfig {
  id: string;
  name: string;
  version: string;
  programId: PublicKey;
  statePDA: PublicKey;
  lastroVault: PublicKey;
  usdcMint: PublicKey;
  stateSeed: string;
  network: 'devnet' | 'mainnet-beta' | 'testnet';
  rpcEndpoint: string;
  
  // Carteiras admin
  treasuryOwner: PublicKey;
  protocolAdmin: PublicKey;
  emergencyAdmin: PublicKey;
  deployOwner?: PublicKey;
  
  // Metadata
  createdAt: string;
  deployedAt?: string;
  active: boolean;
}

// ============================================
// LISTA DE PROTOCOLOS CONFIGURADOS
// ============================================

export const PROTOCOLS: Record<string, ProtocolConfig> = {
  'protocol_v10_devnet': {
    id: 'protocol_v10_devnet',
    name: 'Protocolo 10',
    version: '0.1.0',
    programId: new PublicKey('FUFPRsCnjompaUHJb495hJYk71MCaPZEyn8spndskbxC'),
    statePDA: new PublicKey('GysrQjgWhHDzPXMueHTCAiXs3jxrv7XrQ4QaWf95VSPf'),
    lastroVault: new PublicKey('CbxGSM2n78uNEp19hfJLYxRoKfQEEpqVJsxqNCdyQ4u'),
    usdcMint: new PublicKey('57SFBFe8MGhiEHCC96aFVZqY4qUPUtE1eQw14e8ED4Ei'),
    stateSeed: 'protocol_10_main',
    network: 'devnet',
    rpcEndpoint: 'https://api.devnet.solana.com',
    
    treasuryOwner: new PublicKey('H4qfHmDh5Dx6CQ4J6Puf2xM6qpDvAkemuDB3e5VvahPW'),
    protocolAdmin: new PublicKey('CSfqFM9Rr6pCtx1asZSL1AE7F2Cy7rAyLCvzPbrL2WJF'),
    emergencyAdmin: new PublicKey('GzTrxGzuLKNviFWBRpx5ynPhEPU4vRZmLhuzJ2W5h3yw'),
    deployOwner: new PublicKey('6gDrYd8KbVK3RTYXW28zQsHerTYww7gde9z4KbyT9ckm'),
    
    createdAt: '2025-10-27',
    deployedAt: '2025-10-27',
    active: true,
  },
  
  // Exemplo de como adicionar V11 no futuro:
  /*
  'protocol_v11_devnet': {
    id: 'protocol_v11_devnet',
    name: 'Protocolo 11',
    version: '0.2.0',
    programId: new PublicKey('...novo...'),
    statePDA: new PublicKey('...novo...'),
    lastroVault: new PublicKey('...novo...'),
    usdcMint: new PublicKey('57SFBFe8MGhiEHCC96aFVZqY4qUPUtE1eQw14e8ED4Ei'),
    stateSeed: 'protocol_11_main',
    network: 'devnet',
    rpcEndpoint: 'https://api.devnet.solana.com',
    
    treasuryOwner: new PublicKey('...'),
    protocolAdmin: new PublicKey('...'),
    emergencyAdmin: new PublicKey('...'),
    
    createdAt: '2025-11-01',
    active: false,
  },
  */
};

// ============================================
// HELPERS
// ============================================

/**
 * Retorna lista de todos os protocolos
 */
export function getAllProtocols(): ProtocolConfig[] {
  return Object.values(PROTOCOLS);
}

/**
 * Retorna protocolos ativos
 */
export function getActiveProtocols(): ProtocolConfig[] {
  return Object.values(PROTOCOLS).filter(p => p.active);
}

/**
 * Busca protocolo por ID
 */
export function getProtocolById(id: string): ProtocolConfig | undefined {
  return PROTOCOLS[id];
}

/**
 * Busca protocolo por Program ID
 */
export function getProtocolByProgramId(programId: string): ProtocolConfig | undefined {
  return Object.values(PROTOCOLS).find(
    p => p.programId.toBase58() === programId
  );
}

