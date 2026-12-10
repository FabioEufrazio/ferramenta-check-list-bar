export const BLANK_DATE_PLACEHOLDER = '____/____/20____';
export const BLANK_RESPONSIBLE_PLACEHOLDER = '______________________________';

/**
 * Returns today's date in local ISO format "YYYY-MM-DD".
 */
export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO "YYYY-MM-DD" string into Brazilian "DD/MM/AAAA".
 * Returns the blank placeholder when empty or invalid.
 */
export function formatDateBR(isoDate: string | undefined | null): string {
  if (!isoDate || !isoDate.trim()) {
    return BLANK_DATE_PLACEHOLDER;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return BLANK_DATE_PLACEHOLDER;
  }
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Returns responsible name or blank underline placeholder for sheets/PDF.
 */
export function formatResponsibleDisplay(responsible: string | undefined | null): string {
  if (!responsible || !responsible.trim()) {
    return BLANK_RESPONSIBLE_PLACEHOLDER;
  }
  return responsible.trim();
}
