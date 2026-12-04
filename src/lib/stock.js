// Reglas del negocio: variantes (talle/color), estados y nombres de colores

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// "M · Negro", "M", "Negro" o "Único"
export function variantLabel(v) {
  return [v.size, v.color].filter(Boolean).join(' · ') || 'Único';
}

export const hasVariants = (p) => p.variants.length > 1 || Boolean(p.variants[0]?.size || p.variants[0]?.color);

export const totalStock = (p) => p.variants.reduce((s, v) => s + v.stock, 0);

export function variantStatus(v) {
  if (v.stock <= 0) return 'out';
  if (v.stock <= v.min) return 'low';
  return 'ok';
}

// Un producto está "bajo" si alguna de sus variantes llegó al mínimo
export function productStatus(p) {
  if (totalStock(p) <= 0) return 'out';
  return p.variants.some((v) => variantStatus(v) !== 'ok') ? 'low' : 'ok';
}

export const STATUS = {
  ok: { label: 'En stock', tone: 'ok' },
  low: { label: 'Stock bajo', tone: 'warn' },
  out: { label: 'Sin stock', tone: 'danger' },
};

export const PAYMENTS = ['Efectivo', 'Transferencia', 'Tarjeta'];

// Colores conocidos para dibujar el puntito al lado del nombre
const COLORS = {
  negro: '#1d1f27',
  blanco: '#f3f3f6',
  gris: '#8b8f9c',
  beige: '#d8c3a0',
  azul: '#3a5fa8',
  celeste: '#8ec5e8',
  lavanda: '#c9c1f5',
  verde: '#4f7a5a',
  rojo: '#c4314b',
  rosa: '#f0a5c0',
  amarillo: '#f7ce53',
  marron: '#7a5434',
  bordo: '#7a2335',
  naranja: '#f08a3a',
  violeta: '#6c4fd8',
};

export function colorHex(name = '') {
  const key = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(' ')[0];
  return COLORS[key] ?? null;
}

// Número de WhatsApp: deja solo dígitos
export const cleanPhone = (s = '') => s.replace(/\D/g, '');
