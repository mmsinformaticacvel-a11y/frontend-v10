'use client';

import { useState, useEffect } from 'react';
import { getActiveProtocol, setActiveProtocol } from '@/lib/config/active';
import { getAllProtocols, ProtocolConfig } from '@/lib/config/protocols';
import toast from 'react-hot-toast';

export function ProtocolSelector() {
  const [protocols, setProtocols] = useState<ProtocolConfig[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    setProtocols(getAllProtocols());
    setActiveId(getActiveProtocol().id);
  }, []);

  const handleSwitch = (protocolId: string) => {
    try {
      setActiveProtocol(protocolId);
      setActiveId(protocolId);
      toast.success(`Switched to ${protocolId}`);
      
      // Recarregar página para aplicar mudanças
      setTimeout(() => window.location.reload(), 1000);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        🔄 Trocar Protocolo
      </h3>
      
      <div className="space-y-3">
        {protocols.map((protocol) => (
          <button
            key={protocol.id}
            onClick={() => handleSwitch(protocol.id)}
            disabled={protocol.id === activeId}
            className={`w-full rounded-lg border-2 p-4 text-left transition ${
              protocol.id === activeId
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-blue-300'
            } ${!protocol.active && 'opacity-50'}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-gray-900">
                    {protocol.name}
                  </h4>
                  <span className="text-xs rounded-full bg-gray-100 px-2 py-1">
                    v{protocol.version}
                  </span>
                  {protocol.id === activeId && (
                    <span className="text-xs rounded-full bg-green-100 px-2 py-1 text-green-800">
                      ✓ Ativo
                    </span>
                  )}
                </div>
                
                <p className="text-xs text-gray-500 mb-2">
                  {protocol.network} • {protocol.programId.toBase58().slice(0, 8)}...
                </p>
                
                <div className="text-xs text-gray-600">
                  <p>Deployed: {protocol.deployedAt || 'Not deployed'}</p>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
      
      <div className="mt-6 rounded-lg bg-blue-50 p-4">
        <p className="text-xs text-blue-800">
          💡 <strong>Dica:</strong> Para adicionar um novo protocolo, edite{' '}
          <code className="bg-blue-100 px-1 rounded">lib/config/protocols.ts</code>
        </p>
      </div>
    </div>
  );
}

