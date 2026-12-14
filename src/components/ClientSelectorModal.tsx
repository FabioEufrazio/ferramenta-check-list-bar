import React, { useMemo, useRef, useState } from 'react';
import { Check, Search, UserCheck, Users, X } from 'lucide-react';
import type { ClientAccountSummary } from '../types/checklist';

interface ClientSelectorModalProps {
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  clients: ClientAccountSummary[];
  ownUid: string;
  activeClientUid: string;
  onSelectOwnAccount: () => void;
  onSelectClient: (client: ClientAccountSummary) => void;
  onClose: () => void;
}

export const ClientSelectorModal: React.FC<ClientSelectorModalProps> = ({
  isOpen,
  loading,
  error,
  clients,
  ownUid,
  activeClientUid,
  onSelectOwnAccount,
  onSelectClient,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const backdropMouseDownRef = useRef(false);

  const filteredClients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term)
    );
  }, [clients, search]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-selector-title"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onMouseUp={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-sheetborder flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 id="client-selector-title" className="text-base font-bold text-inkmain">
                Modo Consultor — Contas Cadastradas
              </h3>
              <p className="text-xs text-inkmuted mt-0.5">
                Selecione um cliente para editar folhas, tarefas e setores em tempo real.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-inkmuted hover:text-inkmain hover:bg-paperbg"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-sheetborder bg-paperbg/40">
          <div className="relative">
            <Search className="w-4 h-4 text-inkmuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou e-mail do cliente..."
              autoFocus
              className="w-full rounded-lg border border-sheetborder bg-white pl-9 pr-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* Clients list */}
        <div className="flex-1 overflow-y-auto divide-y divide-sheetborder px-5">
          {loading ? (
            <div className="py-10 text-center text-sm text-inkmuted">
              Carregando contas cadastradas...
            </div>
          ) : error ? (
            <div className="py-8 text-center text-xs text-red-700">
              {error}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="py-10 text-center text-sm text-inkmuted">
              Nenhuma conta encontrada para “{search}”.
            </div>
          ) : (
            filteredClients.map((client) => {
              const isOwn = client.uid === ownUid;
              const isSelected = client.uid === activeClientUid;

              return (
                <button
                  key={client.uid}
                  type="button"
                  onClick={() => {
                    if (isOwn) {
                      onSelectOwnAccount();
                    } else {
                      onSelectClient(client);
                    }
                    onClose();
                  }}
                  className={`w-full py-3 px-2 -mx-2 rounded-lg text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? 'bg-accent-soft/50' : 'hover:bg-paperbg/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-inkmain truncate">
                        {client.name}
                      </span>
                      {isOwn && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-paperbg border border-sheetborder text-inkmuted">
                          Minha conta
                        </span>
                      )}
                      {isSelected && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-accent-soft text-accent-hover">
                          Editando agora
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-inkmuted truncate mt-0.5">
                      {client.email || 'Sem e-mail registrado'}
                    </p>
                  </div>

                  <span className="shrink-0 text-accent">
                    {isSelected ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <UserCheck className="w-4 h-4 opacity-40" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-sheetborder bg-paperbg/40 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-inkmuted">
            {clients.length} {clients.length === 1 ? 'conta' : 'contas'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-inkmain px-4 py-1.5 text-xs font-semibold text-white hover:bg-inkmain/90"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
