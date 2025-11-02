import { getActiveProtocol } from './config/active';

// ============================================
// CONSTANTES DINÂMICAS DO PROTOCOLO ATIVO
// ============================================

function getConfig() {
  return getActiveProtocol();
}

export const PROGRAM_ID = () => getConfig().programId;
export const STATE_PDA = () => getConfig().statePDA;
export const LASTRO_VAULT = () => getConfig().lastroVault;
export const USDC_MINT = () => getConfig().usdcMint;
export const RPC_ENDPOINT = () => getConfig().rpcEndpoint;
export const STATE_SEED = () => getConfig().stateSeed;

export const TREASURY_OWNER = () => getConfig().treasuryOwner;
export const PROTOCOL_ADMIN = () => getConfig().protocolAdmin;
export const EMERGENCY_ADMIN = () => getConfig().emergencyAdmin;

// Exportar getConfig para uso direto
export { getActiveProtocol as getConfig };

