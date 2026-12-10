import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { ChecklistModel } from '../types/checklist';

interface SectorsModalProps {
  isOpen: boolean;
  sectors: string[];
  models: ChecklistModel[];
  onClose: () => void;
  onAddSector: (name: string) => Promise<void>;
  onRenameSector: (oldName: string, newName: string) => Promise<void>;
  onReorderSector: (index: number, direction: 'up' | 'down') => Promise<void>;
  onRequestDeleteSector: (sectorName: string, linkedCount: number, fallbackSector: string) => void;
  onRequestRestoreDefaultSectors: () => void;
}

export const SectorsModal: React.FC<SectorsModalProps> = ({
  isOpen,
  sectors,
  models,
  onClose,
  onAddSector,
  onRenameSector,
  onReorderSector,
  onRequestDeleteSector,
  onRequestRestoreDefaultSectors,
}) => {
  const [newSectorName, setNewSectorName] = useState('');
  const [editingSector, setEditingSector] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sectorUsageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    models.forEach((m) => {
      m.openTasks.forEach((t) => {
        counts[t.sector] = (counts[t.sector] || 0) + 1;
      });
      m.closeTasks.forEach((t) => {
        counts[t.sector] = (counts[t.sector] || 0) + 1;
      });
    });
    return counts;
  }, [models]);

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = newSectorName.trim();
    if (!trimmed) return;
    if (sectors.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setError('Já existe um setor com esse nome.');
      return;
    }
    setBusy(true);
    try {
      await onAddSector(trimmed);
      setNewSectorName('');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (sector: string) => {
    setError(null);
    setEditingSector(sector);
    setEditingValue(sector);
  };

  const cancelEdit = () => {
    setEditingSector(null);
    setEditingValue('');
    setError(null);
  };

  const saveEdit = async (oldName: string) => {
    setError(null);
    const trimmed = editingValue.trim();
    if (!trimmed) {
      setError('O nome do setor não pode ficar vazio.');
      return;
    }
    if (
      trimmed.toLowerCase() !== oldName.toLowerCase() &&
      sectors.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      setError('Já existe outro setor com esse nome.');
      return;
    }
    setBusy(true);
    try {
      await onRenameSector(oldName, trimmed);
      setEditingSector(null);
      setEditingValue('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inkmain/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sectors-modal-title"
    >
      <div className="bg-white border border-sheetborder rounded-xl shadow-xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-sheetborder flex items-center justify-between">
          <div>
            <h3 id="sectors-modal-title" className="text-base font-bold text-inkmain">
              Gerenciar Setores Operacionais
            </h3>
            <p className="text-xs text-inkmuted mt-0.5">
              Renomear atualiza todas as tarefas vinculadas em todos os seus modelos.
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

        {/* Add new sector */}
        <form onSubmit={handleAdd} className="px-5 py-4 border-b border-sheetborder bg-paperbg/40">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-inkmuted mb-1.5">
            Criar Novo Setor
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSectorName}
              onChange={(e) => setNewSectorName(e.target.value)}
              placeholder="Ex.: Caixa & Comandas, Estoque Seco..."
              className="flex-1 rounded-lg border border-sheetborder bg-white px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !newSectorName.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </button>
          </div>
          {error && <p className="text-xs text-red-700 mt-2">{error}</p>}
        </form>

        {/* Sectors List */}
        <div className="flex-1 overflow-y-auto divide-y divide-sheetborder px-5">
          {sectors.map((sector, index) => {
            const linkedCount = sectorUsageCounts[sector] || 0;
            const isEditing = editingSector === sector;
            const canDelete = sectors.length > 1;
            const fallbackSector = sectors[index + 1] || sectors[index - 1] || sectors[0];

            return (
              <div
                key={sector}
                className="py-3 flex items-center justify-between gap-2"
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveEdit(sector);
                        } else if (e.key === 'Escape') {
                          cancelEdit();
                        }
                      }}
                      autoFocus
                      className="flex-1 rounded-lg border border-accent bg-white px-2.5 py-1.5 text-sm text-inkmain focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(sector)}
                      disabled={busy}
                      className="p-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover"
                      title="Salvar nome"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="p-1.5 rounded-lg border border-sheetborder text-inkmuted hover:text-inkmain"
                      title="Cancelar edição"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-inkmain truncate">{sector}</p>
                      <p className="font-mono text-[11px] text-inkmuted">
                        {linkedCount} {linkedCount === 1 ? 'tarefa vinculada' : 'tarefas vinculadas'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReorderSector(index, 'up')}
                        disabled={busy || index === 0}
                        className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg disabled:opacity-30"
                        title="Mover setor para cima"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onReorderSector(index, 'down')}
                        disabled={busy || index === sectors.length - 1}
                        className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg disabled:opacity-30"
                        title="Mover setor para baixo"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(sector)}
                        disabled={busy}
                        className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg"
                        title="Renomear setor"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onRequestDeleteSector(sector, linkedCount, fallbackSector)
                        }
                        disabled={busy || !canDelete}
                        className="p-1.5 rounded text-inkmuted hover:text-red-700 hover:bg-red-50 disabled:opacity-30"
                        title={
                          canDelete
                            ? 'Apagar setor'
                            : 'É necessário manter ao menos 1 setor ativo'
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-sheetborder bg-paperbg/40 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRequestRestoreDefaultSectors}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-3 py-1.5 text-xs font-medium text-inkmuted hover:text-inkmain hover:bg-paperbg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Setores Padrão
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-inkmain px-4 py-1.5 text-xs font-semibold text-white hover:bg-inkmain/90"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
