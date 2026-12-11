import React, { useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import type { SheetKey, ViewMode } from '../types/checklist';

interface AddTaskFormProps {
  sectors: string[];
  viewMode: ViewMode;
  onAddTask: (payload: {
    sheet: SheetKey;
    sector: string;
    text: string;
    note: string;
  }) => void;
  onOpenSectorsModal: () => void;
}

export const AddTaskForm: React.FC<AddTaskFormProps> = ({
  sectors,
  viewMode,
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

  const sheet: SheetKey =
    sheetSelection.forMode === viewMode
      ? sheetSelection.value
      : viewMode === 'close'
        ? 'close'
        : 'open';

  const effectiveSector = sectors.includes(sector) ? sector : sectors[0] || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddTask({
      sheet,
      sector: effectiveSector || 'Geral',
      text: text.trim(),
      note: note.trim(),
    });
    setText('');
    setNote('');
  };

  return (
    <section className="bg-white border border-sheetborder rounded-xl shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-inkmuted">
          Adicionar Novo Procedimento
        </h2>
        <button
          type="button"
          onClick={onOpenSectorsModal}
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Gerenciar Setores
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Destination sheet */}
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-inkmuted mb-1">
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
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-inkmuted mb-1">
              Setor Operacional
            </label>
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

          {/* Procedure title */}
          <div className="md:col-span-6">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-inkmuted mb-1">
              Título do Procedimento *
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex.: Purgar linhas de chope e conferir pressão de CO2"
              required
              className="w-full rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-inkmuted mb-1">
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

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shrink-0 h-[38px]"
          >
            <Plus className="w-4 h-4" />
            Adicionar Tarefa
          </button>
        </div>
      </form>
    </section>
  );
};
