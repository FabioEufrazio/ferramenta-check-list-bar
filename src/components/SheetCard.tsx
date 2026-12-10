import React from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { SheetKey, Task } from '../types/checklist';
import { BLANK_DATE_PLACEHOLDER, BLANK_RESPONSIBLE_PLACEHOLDER, getTodayISO } from '../utils/dateUtils';
import { TaskRow } from './TaskRow';

interface SheetCardProps {
  sheet: SheetKey;
  date: string;
  responsible: string;
  tasks: Task[];
  allSheetTasksCount: number;
  isFiltered: boolean;
  observations: string;
  onDateChange: (value: string) => void;
  onResponsibleChange: (value: string) => void;
  onObservationsChange: (value: string) => void;
  onToggleTask: (sheet: SheetKey, taskId: string) => void;
  onReorderTasks: (sheet: SheetKey, orderedTasks: Task[]) => void;
  onMoveTask: (sheet: SheetKey, taskId: string, direction: 'up' | 'down') => void;
  onTransferTask: (fromSheet: SheetKey, taskId: string) => void;
  onEditTask: (sheet: SheetKey, task: Task) => void;
  onDeleteTask: (sheet: SheetKey, taskId: string) => void;
}

export const SheetCard: React.FC<SheetCardProps> = ({
  sheet,
  date,
  responsible,
  tasks,
  allSheetTasksCount,
  isFiltered,
  observations,
  onDateChange,
  onResponsibleChange,
  onObservationsChange,
  onToggleTask,
  onReorderTasks,
  onMoveTask,
  onTransferTask,
  onEditTask,
  onDeleteTask,
}) => {
  const isOpenSheet = sheet === 'open';
  const badge = isOpenSheet ? 'FOLHA 01' : 'FOLHA 02';
  const title = isOpenSheet
    ? 'CHECKLIST DE ABERTURA DO BAR'
    : 'CHECKLIST DE FECHAMENTO DO BAR';

  const completedCount = tasks.filter((t) => t.completed).length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    if (isFiltered) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    onReorderTasks(sheet, arrayMove(tasks, oldIndex, newIndex));
  };

  return (
    <article className="bg-white border border-sheetborder rounded-xl shadow-sm overflow-hidden flex flex-col">
      {/* Editorial Paper Sheet Header — STRICTLY badge + title + Date & Responsible only */}
      <div className="px-5 sm:px-7 pt-6 pb-4 border-b-2 border-inkmain bg-white">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center font-mono text-xs font-bold tracking-widest uppercase px-2.5 py-1 rounded bg-accent-soft text-accent border border-accent/25">
            {badge}
          </span>

          <span className="font-mono text-xs font-semibold text-inkmuted">
            {completedCount}/{tasks.length} concluídas
            {isFiltered && allSheetTasksCount !== tasks.length
              ? ` (de ${allSheetTasksCount})`
              : ''}
          </span>
        </div>

        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-inkmain">
          {title}
        </h2>

        {/* Strictly ONLY Data and Responsável — editable directly on sheet */}
        <div className="mt-4 pt-3 border-t border-sheetborder grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <label
              htmlFor={`sheet-date-${sheet}`}
              className="font-bold uppercase tracking-wider text-[11px] text-inkmuted shrink-0"
            >
              Data:
            </label>
            <input
              id={`sheet-date-${sheet}`}
              type="date"
              value={date}
              onChange={(e) => onDateChange(e.target.value)}
              className="font-mono text-xs sm:text-sm text-inkmain bg-paperbg/50 border border-sheetborder rounded-md px-2 py-1 focus:border-accent focus:bg-white focus:outline-none"
            />
            {!date && (
              <span className="font-mono text-xs text-inkmuted">
                ({BLANK_DATE_PLACEHOLDER})
              </span>
            )}
            <button
              type="button"
              onClick={() => onDateChange(getTodayISO())}
              className="text-[11px] font-semibold text-accent hover:text-accent-hover underline underline-offset-2"
            >
              Hoje
            </button>
            {date && (
              <button
                type="button"
                onClick={() => onDateChange('')}
                className="text-[11px] text-inkmuted hover:text-inkmain underline underline-offset-2"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <label
              htmlFor={`sheet-resp-${sheet}`}
              className="font-bold uppercase tracking-wider text-[11px] text-inkmuted shrink-0"
            >
              Responsável:
            </label>
            <input
              id={`sheet-resp-${sheet}`}
              type="text"
              value={responsible}
              onChange={(e) => onResponsibleChange(e.target.value)}
              placeholder={BLANK_RESPONSIBLE_PLACEHOLDER}
              className="flex-1 min-w-0 text-xs sm:text-sm text-inkmain bg-transparent border-b border-sheetborder focus:border-accent focus:outline-none py-0.5 placeholder:text-inkmuted/70"
            />
          </div>
        </div>
      </div>

      {/* Column legend bar */}
      <div className="px-4 py-2 bg-paperbg/80 border-b border-sheetborder flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-inkmuted">
        <div className="flex items-center gap-3">
          <span className="pl-7">OK</span>
          <span>Setor · Procedimento &amp; Explicação Técnica</span>
        </div>
        <span className="hidden sm:inline">Ações</span>
      </div>

      {/* Tasks List with Drag-and-Drop */}
      <div className="flex-1">
        {tasks.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-inkmuted">
            {isFiltered
              ? 'Nenhuma tarefa encontrada para o setor filtrado nesta folha.'
              : 'Nenhuma tarefa cadastrada nesta folha. Use o formulário acima para adicionar procedimentos.'}
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={tasks.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div>
                {tasks.map((task, index) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    sheet={sheet}
                    index={index}
                    totalCount={tasks.length}
                    disableReorder={isFiltered}
                    onToggle={(id) => onToggleTask(sheet, id)}
                    onMoveUp={(id) => onMoveTask(sheet, id, 'up')}
                    onMoveDown={(id) => onMoveTask(sheet, id, 'down')}
                    onTransfer={(id) => onTransferTask(sheet, id)}
                    onEdit={(t) => onEditTask(sheet, t)}
                    onDelete={(id) => onDeleteTask(sheet, id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Sheet Footer: 5 Ruled Lines Observations + Two Fixed Signatures */}
      <div className="px-5 sm:px-7 py-5 border-t border-sheetborder bg-paperbg/30 space-y-6">
        <div>
          <label
            htmlFor={`obs-${sheet}`}
            className="block text-[11px] font-bold uppercase tracking-wider text-inkmuted mb-2"
          >
            Observações / Ocorrências do Turno
          </label>
          <textarea
            id={`obs-${sheet}`}
            rows={5}
            value={observations}
            onChange={(e) => onObservationsChange(e.target.value)}
            placeholder="Anote ocorrências, faltas de insumos ou recados para o próximo turno (ou deixe livre para preenchimento à caneta)..."
            className="lined-paper w-full rounded-lg border border-sheetborder px-3 py-0 text-sm text-inkmain placeholder:text-inkmuted/50 focus:border-accent focus:outline-none resize-y"
          />
        </div>

        {/* Fixed Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 pb-2">
          <div className="text-center">
            <div className="border-t border-inkmain/70 pt-1.5 text-xs text-inkmuted">
              Assinatura — Responsável Bar
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-inkmain/70 pt-1.5 text-xs text-inkmuted">
              Visto — Gerência / Liderança
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
