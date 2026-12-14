import React, { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { SheetKey, Task } from '../types/checklist';

interface EditTaskModalProps {
  isOpen: boolean;
  sheet: SheetKey;
  task: Task | null;
  sectors: string[];
  managedClientName?: string | null;
  onClose: () => void;
  onSave: (updated: { id: string; sector: string; text: string; note: string }) => void;
  onOpenSectorsModal: () => void;
}

export const EditTaskModal: React.FC<EditTaskModalProps> = ({
  isOpen,
  sheet,
  task,
  sectors,
  managedClientName = null,
  onClose,
  onSave,
  onOpenSectorsModal,
}) => {
  const [sector, setSector] = useState(
    task ? (sectors.includes(task.sector) ? task.sector : sectors[0] || task.sector) : ''
  );
  const [text, setText] = useState(task?.text || '');
  const [note, setNote] = useState(task?.note || '');

  if (!isOpen || !task) return null;

  const effectiveSector = sectors.includes(sector) ? sector : sectors[0] || sector;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSave({
      id: task.id,
      sector: effectiveSector || 'Geral',
      text: text.trim(),
      note: note.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-title"
    >
      <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-sheetborder flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-accent-soft text-accent">
                {sheet === 'open' ? 'FOLHA 01 · ABERTURA' : 'FOLHA 02 · FECHAMENTO'}
              </span>
              {managedClientName && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-300">
                  Cliente: {managedClientName}
                </span>
              )}
            </div>
            <h3 id="edit-task-title" className="text-base font-bold text-inkmain mt-1">
              Editar Procedimento
            </h3>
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

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
              Título do Procedimento *
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              autoFocus
              className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
              Explicação / Padrão Técnico
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Detalhe o padrão de execução, temperaturas, tempos ou critérios de qualidade..."
              className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-sheetborder bg-white px-4 py-2 text-sm font-medium text-inkmain hover:bg-paperbg"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
