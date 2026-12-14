import React from 'react';
import { ClipboardCheck, FileDown, LogOut, Printer, Users } from 'lucide-react';

interface HeaderProps {
  userName: string;
  userEmail: string;
  canExport: boolean;
  isConsultant?: boolean;
  isManagingClient?: boolean;
  onOpenClientSelector?: () => void;
  onPrint: () => void;
  onExportPdf: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  userName,
  userEmail,
  canExport,
  isConsultant = false,
  isManagingClient = false,
  onOpenClientSelector,
  onPrint,
  onExportPdf,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-sheetborder [transform:translateZ(0)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-inkmain text-paperbg flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5 text-accent-soft" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-inkmain leading-tight truncate">
              Ferramenta de Checklist
            </h1>
            <p className="text-[11px] sm:text-xs text-inkmuted truncate">
              Rotinas de Abertura e Fechamento de Bar · 2 Folhas A4
            </p>
          </div>
        </div>

        {/* Actions + User */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {isConsultant && onOpenClientSelector && (
            <button
              type="button"
              onClick={onOpenClientSelector}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                isManagingClient
                  ? 'border-accent bg-accent-soft text-accent-hover hover:bg-accent-soft/80'
                  : 'border-sheetborder bg-white text-inkmain hover:bg-paperbg'
              }`}
              title="Gerenciar contas de clientes remotamente"
            >
              <Users className="w-4 h-4 text-accent" />
              <span>Modo Consultor</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPrint}
            disabled={!canExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-white px-3 py-2 text-xs sm:text-sm font-medium text-inkmain hover:bg-paperbg transition-colors disabled:opacity-50"
            title="Imprimir 2 folhas A4"
          >
            <Printer className="w-4 h-4 text-inkmuted" />
            <span>Imprimir</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            disabled={!canExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-50 shadow-sm"
            title="Exportar PDF A4 (2 páginas)"
          >
            <FileDown className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>

          <div className="hidden md:block h-6 w-px bg-sheetborder mx-1" />

          <div className="flex items-center gap-2.5 pl-1">
            <div className="hidden sm:block text-right leading-tight max-w-[180px]">
              <p className="text-xs font-semibold text-inkmain truncate">
                {userName || 'Usuário'}
              </p>
              <p className="text-[11px] text-inkmuted truncate">{userEmail}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sheetborder bg-paperbg/70 px-2.5 py-2 text-xs font-medium text-inkmuted hover:text-inkmain hover:bg-paperbg transition-colors"
              title="Sair da conta"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
