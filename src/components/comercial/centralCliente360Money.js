const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatCentral360Money(value, fallback = 'Valor não informado') {
  if (typeof value !== 'number' && typeof value !== 'string') return fallback;
  const raw = String(value).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return fallback;
  const amount = Number(raw);
  return Number.isFinite(amount) ? brl.format(amount) : fallback;
}
