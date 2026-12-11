import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { SheetKey, Task } from '../types/checklist';

interface TaskRowProps {
  task: Task;
  sheet: SheetKey;
  index: number;
  totalCount: number;
  disableReorder?: boolean;
  onToggle: (taskId: string) => void;
  onMoveUp: (taskId: string) => void;
  onMoveDown: (taskId: string) => void;
  onTransfer: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export const TaskRow: React.FC<TaskRowProps> = React.memo(({
  task,
  sheet,
  index,
  totalCount,
  disableReorder = false,
  onToggle,
  onMoveUp,
  onMoveDown,
  onTransfer,
  onEdit,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, disabled: disableReorder });

  const style: React.CSSProperties | undefined =
    transform || transition
      ? {
          transform: CSS.Transform.toString(transform),
          transition,
        }
      : undefined;

  const transferTitle =
    sheet === 'open'
      ? 'Transferir para Folha 02 (Fechamento)'
      : 'Transferir para Folha 01 (Abertura)';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-start gap-2.5 sm:gap-3 px-3 sm:px-4 py-3 border-b border-sheetborder last:border-b-0 [contain:layout_style] ${
        isDragging
          ? 'bg-accent-soft/60 shadow-md z-20 relative rounded-lg border border-accent/40'
          : task.completed
            ? 'bg-paperbg/55'
            : 'bg-white hover:bg-paperbg/35'
      }`}
    >
      {/* Drag handle */}
      <button
        type="button"
        disabled={disableReorder}
        {...attributes}
        {...listeners}
        className={`mt-0.5 p-1 rounded text-inkmuted/60 hover:text-inkmain hover:bg-paperbg touch-none ${
          disableReorder ? 'opacity-30 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
        }`}
        title={
          disableReorder
            ? 'Limpe o filtro de setor para reordenar'
            : 'Arraste para reordenar'
        }
        aria-label="Arrastar para reordenar tarefa"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      {/* OK Checkbox */}
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        aria-pressed={task.completed}
        aria-label={task.completed ? 'Desmarcar tarefa' : 'Marcar tarefa como OK'}
        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
          task.completed
            ? 'bg-accent border-accent text-white'
            : 'bg-white border-inkmain/40 hover:border-accent'
        }`}
      >
        {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </button>

      {/* Main Content: Sector + Bold Title + Muted Technical Explanation */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-0.5">
          <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-paperbg border border-sheetborder text-inkmuted">
            {task.sector}
          </span>
          <span className="font-mono text-[10px] text-inkmuted/70">
            #{String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <p
          className={`text-sm font-semibold leading-snug ${
            task.completed ? 'line-through text-inkmuted' : 'text-inkmain'
          }`}
        >
          {task.text}
        </p>

        {task.note && (
          <p className="text-xs text-inkmuted leading-relaxed mt-1">
            {task.note}
          </p>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 pt-0.5">
        <button
          type="button"
          onClick={() => onMoveUp(task.id)}
          disabled={disableReorder || index === 0}
          className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Subir (↑)"
          aria-label="Mover tarefa para cima"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onMoveDown(task.id)}
          disabled={disableReorder || index === totalCount - 1}
          className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="Descer (↓)"
          aria-label="Mover tarefa para baixo"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onTransfer(task.id)}
          className="p-1.5 rounded text-inkmuted hover:text-accent hover:bg-accent-soft/70 transition-colors"
          title={transferTitle}
          aria-label={transferTitle}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onEdit(task)}
          className="p-1.5 rounded text-inkmuted hover:text-inkmain hover:bg-paperbg transition-colors"
          title="Editar tarefa"
          aria-label="Editar tarefa"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(task.id)}
          className="p-1.5 rounded text-inkmuted hover:text-red-700 hover:bg-red-50 transition-colors"
          title="Apagar tarefa"
          aria-label="Apagar tarefa"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});
