import { jsPDF } from 'jspdf';
import type { ChecklistModel, Task } from '../types/checklist';
import { formatDateBR, formatResponsibleDisplay } from './dateUtils';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 14;
const MARGIN_TOP = 14;
const MARGIN_BOTTOM = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 182mm

// Colors matching visual identity
const COLOR_INK_MAIN: [number, number, number] = [20, 20, 19]; // #141413
const COLOR_INK_MUTED: [number, number, number] = [92, 91, 87]; // #5C5B57
const COLOR_BORDER: [number, number, number] = [210, 207, 198]; // #D2CFC6
const COLOR_ROW_DIVIDER: [number, number, number] = [226, 224, 216]; // #E2E0D8
const COLOR_ACCENT: [number, number, number] = [180, 83, 9]; // #B45309
const COLOR_ACCENT_SOFT: [number, number, number] = [254, 243, 199]; // #FEF3C7
const COLOR_HEADER_BG: [number, number, number] = [246, 245, 242]; // #F6F5F2

// Column widths summing to 182mm
const COL_OK = 13;
const COL_SECTOR = 38;
const COL_VISTO = 22;
const COL_TASK = CONTENT_WIDTH - COL_OK - COL_SECTOR - COL_VISTO; // 109mm

const FOOTER_BLOCK_HEIGHT = 64; // Observations (5 lines) + signatures block

interface SheetRenderConfig {
  badge: string;
  title: string;
  modelName: string;
  date: string;
  responsible: string;
  tasks: Task[];
  observations: string;
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned || 'Modelo';
}

function drawSheetHeader(doc: jsPDF, config: SheetRenderConfig, isContinuation: boolean): number {
  let y = MARGIN_TOP;

  // Badge pill — same 14pt bold uppercase size as the title below, with clean spacing
  const pillWidth = 34;
  const pillHeight = 9;

  doc.setFillColor(...COLOR_ACCENT_SOFT);
  doc.setDrawColor(...COLOR_ACCENT);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, pillWidth, pillHeight, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_ACCENT);
  doc.text(config.badge, MARGIN_X + pillWidth / 2, y + 6.4, { align: 'center' });

  // Model name subtle top right
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_INK_MUTED);
  const topRightLabel = isContinuation
    ? `${config.modelName} (continuação)`
    : config.modelName;
  doc.text(topRightLabel, PAGE_WIDTH - MARGIN_X, y + 6, { align: 'right' });

  // Clear gap below pill (9mm pill + 4mm gap + 5mm cap height = 18mm)
  y += 18;

  // Sheet Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_INK_MAIN);
  doc.text(config.title, MARGIN_X, y);

  y += 4;

  // Accent rule
  doc.setDrawColor(...COLOR_INK_MAIN);
  doc.setLineWidth(0.5);
  doc.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y);

  y += 6.5;

  // Only Date & Responsible metadata (strict visual cleanliness rule)
  const dateDisplay = formatDateBR(config.date);
  const respDisplay = formatResponsibleDisplay(config.responsible);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_INK_MUTED);
  doc.text('DATA:', MARGIN_X, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_INK_MAIN);
  doc.text(dateDisplay, MARGIN_X + 12, y);

  const respStartX = MARGIN_X + 66;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLOR_INK_MUTED);
  doc.text('RESPONSÁVEL:', respStartX, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLOR_INK_MAIN);
  const maxRespWidth = PAGE_WIDTH - MARGIN_X - (respStartX + 27);
  const respLines = doc.splitTextToSize(respDisplay, maxRespWidth);
  doc.text(respLines[0] ?? respDisplay, respStartX + 27, y);

  y += 5;

  return y;
}

function drawTableHeader(doc: jsPDF, y: number): number {
  const headerH = 7.5;

  doc.setFillColor(...COLOR_HEADER_BG);
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, headerH, 'FD');

  // Vertical separators
  const xSector = MARGIN_X + COL_OK;
  const xTask = xSector + COL_SECTOR;
  const xVisto = xTask + COL_TASK;

  doc.line(xSector, y, xSector, y + headerH);
  doc.line(xTask, y, xTask, y + headerH);
  doc.line(xVisto, y, xVisto, y + headerH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_INK_MUTED);

  doc.text('OK', MARGIN_X + COL_OK / 2, y + 5, { align: 'center' });
  doc.text('SETOR', xSector + 2.5, y + 5);
  doc.text('PROCEDIMENTO & EXPLICAÇÃO', xTask + 2.5, y + 5);
  doc.text('VISTO', xVisto + COL_VISTO / 2, y + 5, { align: 'center' });

  return y + headerH;
}

function drawFooter(doc: jsPDF, observations: string, startY: number): void {
  const y = startY;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_INK_MUTED);
  doc.text('OBSERVAÇÕES / OCORRÊNCIAS DO TURNO', MARGIN_X, y);

  // 5 ruled lines for digital text or pen writing
  const lineSpacing = 7.5;
  const firstLineY = y + 7;
  const obsLines = observations.trim()
    ? doc.splitTextToSize(observations.trim(), CONTENT_WIDTH - 2)
    : [];

  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_INK_MAIN);

  for (let i = 0; i < 5; i++) {
    const lineY = firstLineY + i * lineSpacing;
    if (obsLines[i]) {
      doc.text(obsLines[i], MARGIN_X + 1, lineY - 1.5);
    }
    doc.line(MARGIN_X, lineY, PAGE_WIDTH - MARGIN_X, lineY);
  }

  // Signatures
  const sigLineY = firstLineY + 5 * lineSpacing + 14;
  const sigWidth = 76;
  const leftSigX = MARGIN_X;
  const rightSigX = PAGE_WIDTH - MARGIN_X - sigWidth;

  doc.setDrawColor(...COLOR_INK_MAIN);
  doc.setLineWidth(0.35);
  doc.line(leftSigX, sigLineY, leftSigX + sigWidth, sigLineY);
  doc.line(rightSigX, sigLineY, rightSigX + sigWidth, sigLineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_INK_MUTED);
  doc.text('Assinatura — Responsável Bar', leftSigX + sigWidth / 2, sigLineY + 4.5, {
    align: 'center',
  });
  doc.text('Visto — Gerência / Liderança', rightSigX + sigWidth / 2, sigLineY + 4.5, {
    align: 'center',
  });
}

function renderSheet(doc: jsPDF, config: SheetRenderConfig): void {
  let y = drawSheetHeader(doc, config, false);
  y = drawTableHeader(doc, y);

  const xSector = MARGIN_X + COL_OK;
  const xTask = xSector + COL_SECTOR;
  const xVisto = xTask + COL_TASK;
  const maxBodyY = PAGE_HEIGHT - MARGIN_BOTTOM;

  if (config.tasks.length === 0) {
    const emptyH = 14;
    doc.setDrawColor(...COLOR_ROW_DIVIDER);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, emptyH);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_INK_MUTED);
    doc.text(
      'Nenhum procedimento cadastrado nesta folha.',
      MARGIN_X + CONTENT_WIDTH / 2,
      y + 8.5,
      { align: 'center' }
    );
    y += emptyH;
  } else {
    for (let i = 0; i < config.tasks.length; i++) {
      const task = config.tasks[i];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      const titleLines: string[] = doc.splitTextToSize(task.text || '—', COL_TASK - 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      const noteLines: string[] = task.note?.trim()
        ? doc.splitTextToSize(task.note.trim(), COL_TASK - 5)
        : [];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      const sectorLines: string[] = doc.splitTextToSize(task.sector || 'Geral', COL_SECTOR - 5);

      const titleH = titleLines.length * 4.1;
      const noteH = noteLines.length > 0 ? noteLines.length * 3.5 + 1.2 : 0;
      const sectorH = sectorLines.length * 3.6;
      const rowH = Math.max(10.5, Math.max(titleH + noteH, sectorH) + 4.4);

      const isLast = i === config.tasks.length - 1;
      const neededBottom = isLast ? rowH + FOOTER_BLOCK_HEIGHT + 4 : rowH;

      // If this row doesn't fit on current page (leaving room for footer if last), paginate
      if (y + rowH > maxBodyY - 4 || (isLast && y + neededBottom > maxBodyY)) {
        // Only break before last row if it won't fit at all; otherwise break cleanly before footer after rendering row
        if (y + rowH > maxBodyY - 4) {
          doc.addPage();
          y = drawSheetHeader(doc, config, true);
          y = drawTableHeader(doc, y);
        }
      }

      // Row box & vertical dividers
      doc.setDrawColor(...COLOR_ROW_DIVIDER);
      doc.setLineWidth(0.25);
      doc.rect(MARGIN_X, y, CONTENT_WIDTH, rowH);
      doc.line(xSector, y, xSector, y + rowH);
      doc.line(xTask, y, xTask, y + rowH);
      doc.line(xVisto, y, xVisto, y + rowH);

      // OK empty checkbox square for pen marking
      const boxSize = 4.2;
      const boxX = MARGIN_X + (COL_OK - boxSize) / 2;
      const boxY = y + (rowH - boxSize) / 2;
      doc.setDrawColor(...COLOR_INK_MAIN);
      doc.setLineWidth(0.35);
      doc.rect(boxX, boxY, boxSize, boxSize);

      // Sector text
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_INK_MUTED);
      doc.text(sectorLines, xSector + 2.5, y + 5.2);

      // Procedure title (bold) + Technical explanation (muted smaller)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(...COLOR_INK_MAIN);
      doc.text(titleLines, xTask + 2.5, y + 5.2);

      if (noteLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.6);
        doc.setTextColor(...COLOR_INK_MUTED);
        doc.text(noteLines, xTask + 2.5, y + 5.2 + titleH + 0.8);
      }

      // Subtle signature line inside VISTO column
      doc.setDrawColor(...COLOR_ROW_DIVIDER);
      doc.setLineWidth(0.2);
      doc.line(xVisto + 3, y + rowH - 2.8, xVisto + COL_VISTO - 3, y + rowH - 2.8);

      y += rowH;
    }
  }

  // Ensure footer fits on current page; otherwise add continuation page
  if (y + FOOTER_BLOCK_HEIGHT + 4 > maxBodyY) {
    doc.addPage();
    y = drawSheetHeader(doc, config, true);
  }

  // Anchor footer nicely near bottom or right below table
  const footerStartY = Math.max(y + 8, PAGE_HEIGHT - MARGIN_BOTTOM - FOOTER_BLOCK_HEIGHT);
  drawFooter(doc, config.observations, footerStartY);
}

export function buildChecklistPdf(model: ChecklistModel): {
  doc: jsPDF;
  filename: string;
} {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Page 1: Folha 01 — Abertura
  renderSheet(doc, {
    badge: 'FOLHA 01',
    title: 'CHECKLIST DE ABERTURA DO BAR',
    modelName: model.modelName,
    date: model.date,
    responsible: model.responsible,
    tasks: model.openTasks,
    observations: model.openObservations,
  });

  // Mandatory page break for Folha 02 — Fechamento
  doc.addPage();
  renderSheet(doc, {
    badge: 'FOLHA 02',
    title: 'CHECKLIST DE FECHAMENTO DO BAR',
    modelName: model.modelName,
    date: model.date,
    responsible: model.responsible,
    tasks: model.closeTasks,
    observations: model.closeObservations,
  });

  const filename = `Checklist_${sanitizeFileName(model.modelName)}.pdf`;
  return { doc, filename };
}

export function exportChecklistPdf(model: ChecklistModel): string {
  const { doc, filename } = buildChecklistPdf(model);
  doc.save(filename);
  return filename;
}

export interface PrintPdfResult {
  opened: boolean;
  blobUrl: string;
  filename: string;
}

export function printChecklistPdf(model: ChecklistModel): PrintPdfResult {
  const { doc, filename } = buildChecklistPdf(model);
  doc.autoPrint();
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  return {
    opened: Boolean(win),
    blobUrl,
    filename,
  };
}
