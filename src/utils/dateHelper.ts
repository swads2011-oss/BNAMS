import { toBengaliDigits, toEnglishDigits } from './genformGenerator';

/**
 * Standard Bangladesh Navy Date Formatter: দিন/মাস/বছর (DD/MM/YYYY)
 * Accepts YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, ISO timestamp, or Date object
 */
export function formatDateDMY(
  dateInput?: string | Date | null,
  useBengaliDigits = false
): string {
  if (!dateInput) return '-';

  let day = '';
  let month = '';
  let year = '';

  if (dateInput instanceof Date) {
    day = String(dateInput.getDate()).padStart(2, '0');
    month = String(dateInput.getMonth() + 1).padStart(2, '0');
    year = String(dateInput.getFullYear());
  } else if (typeof dateInput === 'string') {
    const clean = toEnglishDigits(dateInput.trim());
    if (clean.includes('T')) {
      const d = new Date(clean);
      if (!isNaN(d.getTime())) {
        day = String(d.getDate()).padStart(2, '0');
        month = String(d.getMonth() + 1).padStart(2, '0');
        year = String(d.getFullYear());
      }
    } else if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          // YYYY/MM/DD
          year = parts[0];
          month = parts[1].padStart(2, '0');
          day = parts[2].padStart(2, '0');
        } else {
          // DD/MM/YYYY
          day = parts[0].padStart(2, '0');
          month = parts[1].padStart(2, '0');
          year = parts[2];
        }
      }
    } else if (clean.includes('-')) {
      const parts = clean.split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          // YYYY-MM-DD
          year = parts[0];
          month = parts[1].padStart(2, '0');
          day = parts[2].padStart(2, '0');
        } else {
          // DD-MM-YYYY
          day = parts[0].padStart(2, '0');
          month = parts[1].padStart(2, '0');
          year = parts[2];
        }
      }
    }
  }

  if (!day || !month || !year) {
    return String(dateInput);
  }

  const result = `${day}/${month}/${year}`;
  return useBengaliDigits ? toBengaliDigits(result) : result;
}
