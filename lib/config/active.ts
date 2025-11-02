import { ProtocolConfig, PROTOCOLS } from './protocols';

// ============================================
// PROTOCOLO ATIVO ATUAL
// ============================================

let activeProtocolId = 'protocol_v10_devnet'; // Padrão

/**
 * Retorna o protocolo ativo atual
 */
export function getActiveProtocol(): ProtocolConfig {
  const protocol = PROTOCOLS[activeProtocolId];
  if (!protocol) {
    throw new Error(`Protocol ${activeProtocolId} not found`);
  }
  return protocol;
}

/**
 * Altera o protocolo ativo
 */
export function setActiveProtocol(protocolId: string): void {
  if (!PROTOCOLS[protocolId]) {
    throw new Error(`Protocol ${protocolId} not found`);
  }
  activeProtocolId = protocolId;
  
  // Salvar no localStorage (opcional)
  if (typeof window !== 'undefined') {
    localStorage.setItem('activeProtocol', protocolId);
  }
}

/**
 * Carrega protocolo do localStorage
 */
export function loadActiveProtocolFromStorage(): void {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('activeProtocol');
    if (stored && PROTOCOLS[stored]) {
      activeProtocolId = stored;
    }
  }
}

// Carregar automaticamente ao iniciar
if (typeof window !== 'undefined') {
  loadActiveProtocolFromStorage();
}

