import React from 'react';
import {
  Calendar,
  Columns2,
  Copy,
  Eraser,
  FileText,
  Filter,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { ChecklistModel, ViewMode } from '../types/checklist';
import { getTodayISO } from '../utils/dateUtils';

interface ModelToolbarProps {
  models: ChecklistModel[];
  activeModel: ChecklistModel;
  viewMode: ViewMode;
  sectors: string[];
  selectedSectorFilter: string;
  onSelectModel: (modelId: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectSectorFilter: (sector: string) => void;
  onOpenSectorsModal: () => void;
  onOpenAddTaskModal: () => void;
  onNewModel: () => void;
  onDuplicateModel: () => void;
  onRenameModel: () => void;
  onShareModel: () => void;
  onClearChecks: () => void;
  onRestoreDefaults: () => void;
  onDeleteModel: () => void;
  onDateChange: (date: string) => void;
  onResponsibleChange: (responsible: string) => void;
}

export const ModelToolbar: React.FC<ModelToolbarProps> = ({
  models,
  activeModel,
  viewMode,
  sectors,
  selectedSectorFilter,
  onSelectModel,
  onChangeViewMode,
  onSelectSectorFilter,
  onOpenSectorsModal,
  onOpenAddTaskModal,
  onNewModel,
  onDuplicateModel,
  onRenameModel,
  onShareModel,
  onClearChecks,
  onRestoreDefaults,
  onDeleteModel,
  onDateChange,
  onResponsibleChange,
}) => {
  const openDone = activeModel.openTasks.filter((t) => t.completed).length;
  const openTotal = activeModel.openTasks.length;
  const closeDone = activeModel.closeTasks.filter((t) => t.completed).length;
  const closeTotal = activeModel.closeTasks.length;
  const canDeleteModel = models.length > 1;

  return (
    <section className="bg-white border border-sheetborder rounded-xl shadow-sm p-4 sm:p-5 space-y-4">
      {/* Row 1: Model selector + Model actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-sheetborder">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
          <label
            htmlFor="model-selector"
            className="text-xs font-semibold uppercase tracking-wider text-inkmuted shrink-0"
          >
            Modelo ativo
          </label>
          <select
            id="model-selector"
            value={activeModel.id}
            onChange={(e) => onSelectModel(e.target.value)}
            className="w-full sm:max-w-md rounded-lg border border-sheetborder bg-paperbg/60 px-3 py-2 text-sm font-medium text-inkmain focus:border-accent focus:bg-white focus:outline-none"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.modelName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onNewModel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-inkmain px-2.5 py-1.5 text-xs font-medium text-white hover:bg-inkmain/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Modelo
          </button>

          <button
            type="button"
            onClick={onDuplicateModel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-2.5 py-1.5 text-xs font-medium text-inkmain hover:bg-paperbg transition-colors"
            title="Clonar modelo atual"
          >
            <Copy className="w-3.5 h-3.5 text-inkmuted" />
            Duplicar
          </button>

          <button
            type="button"
            onClick={onRenameModel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-2.5 py-1.5 text-xs font-medium text-inkmain hover:bg-paperbg transition-colors"
            title="Renomear modelo atual"
          >
            <Pencil className="w-3.5 h-3.5 text-inkmuted" />
            Renomear
          </button>

          <button
            type="button"
            onClick={onShareModel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/35 bg-accent-soft/70 px-2.5 py-1.5 text-xs font-semibold text-accent-hover hover:bg-accent-soft transition-colors"
            title="Gerar link compartilhável do modelo"
          >
            <Share2 className="w-3.5 h-3.5" />
            Compartilhar Modelo
          </button>

          <button
            type="button"
            onClick={onClearChecks}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-2.5 py-1.5 text-xs font-medium text-inkmain hover:bg-paperbg transition-colors"
            title="Desmarcar todos os checkboxes das duas folhas"
          >
            <Eraser className="w-3.5 h-3.5 text-inkmuted" />
            Limpar Marcações
          </button>

          <button
            type="button"
            onClick={onRestoreDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-2.5 py-1.5 text-xs font-medium text-inkmuted hover:text-inkmain hover:bg-paperbg transition-colors"
            title="Restaurar modelos e setores originais de consultoria"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Padrões
          </button>

          <button
            type="button"
            onClick={onDeleteModel}
            disabled={!canDeleteModel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={
              canDeleteModel
                ? 'Excluir modelo atual'
                : 'Não é possível excluir o único modelo restante'
            }
          >
            <Trash2 className="w-3.5 h-3.5" />
            Excluir
          </button>
        </div>
      </div>

      {/* Row 2: Sheet Header Metadata (ONLY Date + Responsible, per visual rules) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-sheetborder">
        <div>
          <label
            htmlFor="sheet-date-input"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-inkmuted mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-accent" />
            Data das Folhas
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="sheet-date-input"
              type="date"
              value={activeModel.date}
              onChange={(e) => onDateChange(e.target.value)}
              className="rounded-lg border border-sheetborder bg-paperbg/50 px-3 py-2 text-sm font-mono text-inkmain focus:border-accent focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onDateChange(getTodayISO())}
              className="rounded-lg border border-sheetborder bg-white px-3 py-2 text-xs font-semibold text-inkmain hover:bg-paperbg transition-colors"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => onDateChange('')}
              className="rounded-lg border border-sheetborder bg-white px-3 py-2 text-xs font-medium text-inkmuted hover:text-inkmain hover:bg-paperbg transition-colors"
              title="Deixar em branco para preenchimento à caneta (__/__/20__)"
            >
              Em branco
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="sheet-responsible-input"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-inkmuted mb-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-accent" />
            Responsável
          </label>
          <input
            id="sheet-responsible-input"
            type="text"
            value={activeModel.responsible}
            onChange={(e) => onResponsibleChange(e.target.value)}
            placeholder="Nome do responsável (ou deixe vazio para preencher à caneta)"
            className="w-full rounded-lg border border-sheetborder bg-paperbg/50 px-3 py-2 text-sm text-inkmain placeholder:text-inkmuted/60 focus:border-accent focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Row 3: All controls aligned in a single compact row on desktop */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        {/* View Mode Selector */}
        <div
          role="tablist"
          aria-label="Modo de visualização das folhas"
          className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-lg bg-paperbg p-1 border border-sheetborder self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'open'}
            onClick={() => onChangeViewMode('open')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'open'
                ? 'bg-white text-inkmain shadow-sm border border-sheetborder'
                : 'text-inkmuted hover:text-inkmain'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Folha 01: Abertura</span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-accent-soft text-accent-hover font-semibold">
              {openDone}/{openTotal}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'close'}
            onClick={() => onChangeViewMode('close')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'close'
                ? 'bg-white text-inkmain shadow-sm border border-sheetborder'
                : 'text-inkmuted hover:text-inkmain'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Folha 02: Fechamento</span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-accent-soft text-accent-hover font-semibold">
              {closeDone}/{closeTotal}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'split'}
            onClick={() => onChangeViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'split'
                ? 'bg-white text-inkmain shadow-sm border border-sheetborder'
                : 'text-inkmuted hover:text-inkmain'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Visão Dupla (2 Folhas)</span>
          </button>
        </div>

        {/* Sector Filter + Manage Sectors + Add Task aligned in one row */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="w-3.5 h-3.5 text-inkmuted shrink-0" />
            <select
              aria-label="Filtrar tarefas por setor"
              value={selectedSectorFilter}
              onChange={(e) => onSelectSectorFilter(e.target.value)}
              className="w-[145px] rounded-lg border border-sheetborder bg-paperbg/60 px-2 py-1.5 text-xs font-medium text-inkmain truncate focus:border-accent focus:bg-white focus:outline-none"
            >
              <option value="ALL">Todos os setores</option>
              {sectors.map((sector) => (
                <option key={sector} value={sector}>
                  {sector}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenSectorsModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-2.5 py-1.5 text-xs font-semibold text-inkmain whitespace-nowrap hover:bg-paperbg transition-colors shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-accent shrink-0" />
            Gerenciar Setores
          </button>

          <button
            type="button"
            onClick={onOpenAddTaskModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-accent-hover transition-colors shadow-sm shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            Adicionar Tarefa
          </button>
        </div>
      </div>
    </section>
  );
};
