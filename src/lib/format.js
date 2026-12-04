// Formatos en español de Argentina

const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const pesosCompactos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const numero = new Intl.NumberFormat('es-AR');

export const money = (n) => pesos.format(Number(n) || 0);
export const moneyShort = (n) => (Math.abs(n) >= 1_000_000 ? pesosCompactos.format(n) : pesos.format(n));
export const num = (n) => numero.format(Number(n) || 0);
export const pct = (n) => `${Math.round(n)}%`;

const DIA = 24 * 60 * 60 * 1000;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

// "Hoy 14:32", "Ayer 09:10" o "12/11 18:00"
export function relative(iso) {
  const d = new Date(iso);
  const hoy = startOfDay();
  const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  if (d >= hoy) return `Hoy ${hora}`;
  if (d >= new Date(hoy - DIA)) return `Ayer ${hora}`;
  return `${d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} ${hora}`;
}

export function shortDay(d) {
  return new Date(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '');
}

export { DIA };
