import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChecklistModel, Task } from '../types/checklist';

interface SavedPdfRecord {
  filename: string;
  pageCount: number;
  badges: string[];
}

const savedRecords: SavedPdfRecord[] = [];

vi.mock('jspdf', async (importOriginal) => {
  const actual = await importOriginal<typeof import('jspdf')>();

  class TrackedJsPDF extends actual.jsPDF {
    constructor(options?: ConstructorParameters<typeof actual.jsPDF>[0]) {
      super(options);
      const badges: string[] = [];
      const origText = this.text.bind(this);

      this.text = ((
        text: string | string[],
        x: number,
        y: number,
        opts?: Parameters<typeof origText>[3]
      ) => {
        if (typeof text === 'string' && text.startsWith('FOLHA ')) {
          badges.push(text);
        }
        return origText(text, x, y, opts);
      }) as typeof this.text;

      this.save = ((filename?: string) => {
        savedRecords.push({
          filename: filename ?? '',
          pageCount: this.getNumberOfPages(),
          badges,
        });
        return this;
      }) as unknown as typeof this.save;
    }
  }

  return {
    ...actual,
    jsPDF: TrackedJsPDF,
  };
});

import { exportChecklistPdf } from './pdfGenerator';

function makeTasks(count: number, prefix: string): Task[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}_${i + 1}`,
    sector: 'Equipamentos & Balcão',
    text: `${prefix} procedimento número ${i + 1}`,
    note: 'Explicação técnica detalhada do procedimento operacional padrão do turno.',
    completed: false,
  }));
}

function makeModel(overrides: Partial<ChecklistModel> = {}): ChecklistModel {
  return {
    id: 'model_1',
    modelName: 'Bar & Coquetelaria — Padrão Ágil!',
    date: '2026-12-10',
    responsible: 'Raul',
    openObservations: '',
    closeObservations: '',
    openTasks: makeTasks(5, 'Abertura'),
    closeTasks: makeTasks(5, 'Fechamento'),
    ...overrides,
  };
}

describe('pdfGenerator', () => {
  beforeEach(() => {
    savedRecords.length = 0;
  });

  it('generates a sanitized filename and 2 A4 pages for standard checklists', () => {
    const filename = exportChecklistPdf(makeModel());

    expect(savedRecords).toHaveLength(1);
    expect(filename).toBe('Checklist_Bar_Coquetelaria_Padrao_Agil.pdf');
    expect(savedRecords[0].filename).toBe(filename);
    expect(savedRecords[0].pageCount).toBe(2);
    expect(savedRecords[0].badges).toEqual(['FOLHA 01', 'FOLHA 01']);
  });

  it('paginates long checklists and resets FOLHA 01 independently for Abertura and Fechamento', () => {
    exportChecklistPdf(
      makeModel({
        openTasks: makeTasks(22, 'Abertura'),
        closeTasks: makeTasks(22, 'Fechamento'),
      })
    );

    expect(savedRecords).toHaveLength(1);
    const { pageCount, badges } = savedRecords[0];
    expect(pageCount).toBeGreaterThanOrEqual(4);

    // Abertura starts at FOLHA 01 -> FOLHA 02, then Fechamento resets to FOLHA 01 -> FOLHA 02
    const secondResetIndex = badges.indexOf('FOLHA 01', 1);
    expect(badges[0]).toBe('FOLHA 01');
    expect(badges[1]).toBe('FOLHA 02');
    expect(secondResetIndex).toBeGreaterThanOrEqual(2);
    expect(badges[secondResetIndex + 1]).toBe('FOLHA 02');
  });
});
