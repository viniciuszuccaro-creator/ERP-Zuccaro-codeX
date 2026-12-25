const spDateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

export function safeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function isPendingStatus(status) {
  return String(status || '').trim().toLowerCase() === 'pendente';
}

/**
 * Verifica se a data de vencimento já passou, comparando data civil em America/Sao_Paulo
 * quando `dateValue` está no formato `YYYY-MM-DD`.
 */
export function isDatePast(dateValue, referenceDate = new Date()) {
  if (!dateValue) return false;
  const txt = String(dateValue).trim();
  const civilMatch = txt.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (civilMatch) {
    const refStr =
      typeof referenceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
        ? referenceDate
        : spDateFmt.format(referenceDate instanceof Date ? referenceDate : new Date(referenceDate));
    return civilMatch[1] < refStr;
  }
  const date = new Date(txt);
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  return !Number.isNaN(date.getTime()) && !Number.isNaN(ref.getTime()) && date < ref;
}

export function formatMoneyShort(value) {
  const num = safeNumber(value, 0);
  const sign = num < 0 ? '-' : '';
  const absK = Math.round(Math.abs(num) / 1000);
  return `${sign}R$ ${absK}k`;
}
