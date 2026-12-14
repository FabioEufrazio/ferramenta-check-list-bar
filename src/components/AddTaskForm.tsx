import React, { useRef, useState } from 'react';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import type { SheetKey, ViewMode } from '../types/checklist';

interface AddTaskFormProps {
  isOpen: boolean;
  sectors: string[];
  viewMode: ViewMode;
  managedClientName?: string | null;
  onClose: () => void;
  onAddTask: (payload: {
    sheet: SheetKey;
    sector: string;
    text: string;
    note: string;
  }) => Promise<void> | void;
  onOpenSectorsModal: () => void;
}

export const AddTaskForm: React.FC<AddTaskFormProps> = ({
  isOpen,
  sectors,
  viewMode,
  managedClientName = null,
  onClose,
  onAddTask,
  onOpenSectorsModal,
}) => {
  const [sheetSelection, setSheetSelection] = useState<{
    forMode: ViewMode;
    value: SheetKey;
  }>({
    forMode: viewMode,
    value: viewMode === 'close' ? 'close' : 'open',
  });
  const [sector, setSector] = useState<string>(sectors[0] || '');
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [addedCount, setAddedCount] = useState(0);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const backdropMouseDownRef = useRef(false);

  if (!isOpen) return null;

  const sheet: SheetKey =
    sheetSelection.forMode === viewMode
      ? sheetSelection.value
      : viewMode === 'close'
        ? 'close'
        : 'open';

  const effectiveSector = sectors.includes(sector) ? sector : sectors[0] || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await onAddTask({
      sheet,
      sector: effectiveSector || 'Geral',
      text: text.trim(),
      note: note.trim(),
    });
    setText('');
    setNote('');
    setAddedCount((c) => c + 1);
    titleInputRef.current?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-task-modal-title"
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
      <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-sheetborder flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="add-task-modal-title" className="text-base font-bold text-inkmain">
                Adicionar Novo Procedimento
              </h2>
              {managedClientName && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-300">
                  Cliente: {managedClientName}
                </span>
              )}
            </div>
            <p className="text-xs text-inkmuted mt-0.5">
              Adicione quantas tarefas precisar em sequência; feche no X ao terminar.
            </p>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Destination sheet */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
                Folha de Destino
              </label>
              <select
                value={sheet}
                onChange={(e) =>
                  setSheetSelection({
                    forMode: viewMode,
                    value: e.target.value as SheetKey,
                  })
                }
                className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain focus:border-accent focus:bg-white focus:outline-none"
              >
                <option value="open">Folha 01 — Abertura</option>
                <option value="close">Folha 02 — Fechamento</option>
              </select>
            </div>

            {/* Sector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-inkmuted">
                  Setor Operacional
                </label>
                <button
                  type="button"
                  onClick={onOpenSectorsModal}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Gerenciar Setores
                </button>
              </div>
              <select
                value={effectiveSector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain focus:border-accent focus:bg-white focus:outline-none"
              >
                {sectors.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Procedure title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
              Título do Procedimento *
            </label>
            <input
              ref={titleInputRef}
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex.: Purgar linhas de chope e conferir pressão de CO2"
              required
              autoFocus
              className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          {/* Technical explanation */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
              Explicação / Padrão Técnico (exibido abaixo do título na folha e no PDF)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Descartar o primeiro copo de cada torneira e validar manômetro conforme padrão da casa."
              className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-sheetborder">
            <span className="text-xs font-mono text-inkmuted">
              {addedCount > 0
                ? `${addedCount} ${addedCount === 1 ? 'tarefa adicionada' : 'tarefas adicionadas'} nesta sessão`
                : ' '}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-sheetborder bg-white px-4 py-2 text-sm font-medium text-inkmain hover:bg-paperbg"
              >
                Fechar
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar Tarefa
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
