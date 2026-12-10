import React from 'react';
import { CheckCircle2, ClipboardCheck, Download, FileText, User, X } from 'lucide-react';
import type { SharedTemplate } from '../types/checklist';

interface ImportSharedModalProps {
  isOpen: boolean;
  loading: boolean;
  importing: boolean;
  error: string | null;
  sharedTemplate: SharedTemplate | null;
  isAuthenticated: boolean;
  onImport: () => void;
  onDismiss: () => void;
}

export const ImportSharedModal: React.FC<ImportSharedModalProps> = ({
  isOpen,
  loading,
  importing,
  error,
  sharedTemplate,
  isAuthenticated,
  onImport,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/55 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-shared-title"
    >
      <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-sheetborder flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                Modelo Compartilhado
              </span>
              <h3 id="import-shared-title" className="text-base font-bold text-inkmain">
                Importar Checklist para sua Conta
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-inkmuted hover:text-inkmain hover:bg-paperbg"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="py-12 text-center text-sm text-inkmuted">
              Carregando modelo compartilhado...
            </div>
          ) : error || !sharedTemplate ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-semibold text-red-700">
                {error || 'Modelo compartilhado não encontrado.'}
              </p>
              <p className="text-xs text-inkmuted">
                Verifique se o link foi copiado corretamente ou solicite um novo link ao consultor.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Summary Card */}
              <div className="rounded-xl border border-sheetborder bg-paperbg/60 p-4 space-y-2">
                <h4 className="text-lg font-bold text-inkmain">
                  {sharedTemplate.modelName}
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-inkmuted">
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-accent" />
                    Compartilhado por <strong className="text-inkmain">{sharedTemplate.authorName}</strong>
                  </span>
                  <span className="font-mono px-2 py-0.5 rounded bg-white border border-sheetborder text-inkmain">
                    Folha 01: {sharedTemplate.openTasks.length} itens
                  </span>
                  <span className="font-mono px-2 py-0.5 rounded bg-white border border-sheetborder text-inkmain">
                    Folha 02: {sharedTemplate.closeTasks.length} itens
                  </span>
                </div>

                {sharedTemplate.sectors.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {sharedTemplate.sectors.map((sec) => (
                      <span
                        key={sec}
                        className="font-mono text-[10px] uppercase tracking-wide px-2 py-0.5 rounded bg-white border border-sheetborder text-inkmuted"
                      >
                        {sec}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Preview of the 2 Sheets */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-sheetborder p-3.5 bg-white">
                  <div className="flex items-center gap-1.5 mb-2.5 pb-2 border-b border-sheetborder">
                    <FileText className="w-3.5 h-3.5 text-accent" />
                    <span className="font-mono text-[11px] font-bold uppercase text-accent">
                      Folha 01 — Abertura
                    </span>
                  </div>
                  {sharedTemplate.openTasks.length === 0 ? (
                    <p className="text-xs text-inkmuted italic">Sem tarefas.</p>
                  ) : (
                    <ul className="space-y-2">
                      {sharedTemplate.openTasks.map((t, i) => (
                        <li key={t.id || i} className="text-xs">
                          <p className="font-semibold text-inkmain">
                            {i + 1}. {t.text}
                          </p>
                          {t.note && (
                            <p className="text-[11px] text-inkmuted mt-0.5">{t.note}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-lg border border-sheetborder p-3.5 bg-white">
                  <div className="flex items-center gap-1.5 mb-2.5 pb-2 border-b border-sheetborder">
                    <FileText className="w-3.5 h-3.5 text-accent" />
                    <span className="font-mono text-[11px] font-bold uppercase text-accent">
                      Folha 02 — Fechamento
                    </span>
                  </div>
                  {sharedTemplate.closeTasks.length === 0 ? (
                    <p className="text-xs text-inkmuted italic">Sem tarefas.</p>
                  ) : (
                    <ul className="space-y-2">
                      {sharedTemplate.closeTasks.map((t, i) => (
                        <li key={t.id || i} className="text-xs">
                          <p className="font-semibold text-inkmain">
                            {i + 1}. {t.text}
                          </p>
                          {t.note && (
                            <p className="text-[11px] text-inkmuted mt-0.5">{t.note}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-sheetborder bg-paperbg/40 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-sheetborder bg-white px-4 py-2 text-xs sm:text-sm font-medium text-inkmain hover:bg-paperbg"
          >
            {isAuthenticated ? 'Fechar sem importar' : 'Voltar'}
          </button>

          {sharedTemplate && !error && (
            <button
              type="button"
              onClick={onImport}
              disabled={importing}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-60"
            >
              {isAuthenticated ? (
                <>
                  <Download className="w-4 h-4" />
                  {importing ? 'Salvando na sua conta...' : 'Salvar na minha conta'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Fazer login para salvar na minha conta
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
