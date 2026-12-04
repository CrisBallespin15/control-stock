// Datos de ejemplo: una tienda de ropa ficticia con talles y colores.
// Las ventas se generan a partir de hoy, así la demo siempre está "al día".

const TEXTIL = { supplierName: 'Textil Norte', supplierPhone: '5493815550101' };
const DENIM = { supplierName: 'Denim Factory', supplierPhone: '5493815550102' };
const CALZADO = { supplierName: 'Calzados Andes', supplierPhone: '5493815550103' };
const ACC = { supplierName: 'Accesorios del Centro', supplierPhone: '5493815550104' };

// art: dibujo que se usa cuando el producto no tiene foto
const BASE = [
  { name: 'Remera básica', category: 'Remeras', price: 14500, art: 'tee', artColor: '#4b5274', sizes: ['S', 'M', 'L', 'XL'], colors: ['Negro', 'Blanco'], ...TEXTIL, pop: 3 },
  { name: 'Remera oversize estampada', category: 'Remeras', price: 21900, art: 'tee', artColor: '#c9c1f5', sizes: ['M', 'L', 'XL'], colors: [], ...TEXTIL, pop: 1.5 },
  { name: 'Jean recto', category: 'Pantalones', price: 42000, art: 'pants', artColor: '#3a5fa8', sizes: ['38', '40', '42', '44'], colors: [], ...DENIM, pop: 1.6 },
  { name: 'Jogging frisa', category: 'Pantalones', price: 27900, art: 'pants', artColor: '#8b8f9c', sizes: ['S', 'M', 'L'], colors: [], ...TEXTIL, pop: 1.2 },
  { name: 'Buzo canguro', category: 'Abrigos', price: 36900, art: 'hoodie', artColor: '#6b7290', sizes: ['S', 'M', 'L'], colors: ['Negro', 'Gris'], ...TEXTIL, pop: 1.3 },
  { name: 'Campera rompeviento', category: 'Abrigos', price: 54900, art: 'hoodie', artColor: '#4f7a5a', sizes: ['M', 'L'], colors: [], ...TEXTIL, pop: 0.5 },
  { name: 'Zapatillas urbanas', category: 'Calzado', price: 69900, art: 'shoe', artColor: '#f3f3f6', sizes: ['38', '39', '40', '41', '42'], colors: [], ...CALZADO, pop: 1.1 },
  { name: 'Gorra trucker', category: 'Accesorios', price: 13500, art: 'cap', artColor: '#d8c3a0', sizes: [], colors: ['Negro', 'Beige'], ...ACC, pop: 1 },
  { name: 'Medias pack x3', category: 'Accesorios', price: 7900, art: 'socks', artColor: '#f7ce53', sizes: [], colors: [], ...ACC, pop: 2 },
  { name: 'Riñonera urbana', category: 'Accesorios', price: 19900, art: 'bag', artColor: '#565d80', sizes: [], colors: [], ...ACC, pop: 0.6 },
];

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIAS = 14;

export function buildSeed() {
  const rnd = mulberry32(2207);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const now = new Date();
  let n = 0;
  const id = (p) => `${p}_seed_${(n++).toString(36)}`;

  const products = BASE.map(({ sizes, colors, pop, ...data }) => {
    const combos = [];
    for (const size of sizes.length ? sizes : ['']) {
      for (const color of colors.length ? colors : ['']) combos.push({ size, color });
    }
    const unica = combos.length === 1;
    return {
      ...data,
      id: id('prd'),
      photo: '',
      _pop: pop,
      variants: combos.map((c) => ({
        id: id('var'),
        ...c,
        min: unica ? 6 : 2,
        stock: unica ? int(16, 26) : int(4, 8),
      })),
    };
  });

  const sales = [];
  const movements = [];

  function at(daysAgo, hour, minute) {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, int(0, 59), 0);
    return d;
  }

  // Elige un producto pesando por popularidad
  const peso = products.reduce((s, p) => s + p._pop, 0);
  function elegir() {
    let r = rnd() * peso;
    for (const p of products) {
      r -= p._pop;
      if (r <= 0) return p;
    }
    return products[0];
  }

  function vender(date) {
    const items = [];
    const cant = rnd() < 0.6 ? 1 : int(2, 3);
    for (let i = 0; i < cant; i++) {
      const p = elegir();
      const disponibles = p.variants.filter((v) => v.stock > 0);
      if (!disponibles.length) continue;
      const v = disponibles[int(0, disponibles.length - 1)];
      if (items.some((x) => x.variantId === v.id)) continue;
      const qty = Math.min(v.stock, rnd() < 0.8 ? 1 : 2);
      v.stock -= qty;
      items.push({ productId: p.id, variantId: v.id, name: p.name, variant: [v.size, v.color].filter(Boolean).join(' · '), qty, price: p.price });
    }
    if (!items.length) return;
    sales.push({
      id: id('sale'),
      date: date.toISOString(),
      items,
      total: items.reduce((s, x) => s + x.qty * x.price, 0),
      payment: ['Efectivo', 'Transferencia', 'Transferencia', 'Tarjeta'][int(0, 3)],
    });
  }

  function comprar(date) {
    for (const p of products) {
      for (const v of p.variants) {
        if (v.stock <= v.min) {
          const qty = v.min * 3 - v.stock;
          v.stock += qty;
          movements.push({ id: id('mov'), date: date.toISOString(), productId: p.id, variantId: v.id, type: 'in', qty, reason: 'Compra', stockAfter: v.stock });
        }
      }
    }
  }

  for (let day = DIAS; day >= 1; day--) {
    if (day === 10 || day === 4) comprar(at(day, 9, 10));
    const ventas = int(5, 9);
    for (let i = 0; i < ventas; i++) vender(at(day, int(10, 20), int(0, 59)));
  }

  // Ventas de hoy: en las últimas horas, así la demo siempre muestra algo
  for (let i = 7; i >= 1; i--) {
    const d = new Date(now.getTime() - (i * 34 + int(0, 20)) * 60000);
    vender(d);
  }

  sales.sort((a, b) => b.date.localeCompare(a.date));
  movements.sort((a, b) => b.date.localeCompare(a.date));
  products.forEach((p) => delete p._pop);

  return { version: 4, businessName: 'Tienda Demo', theme: 'dark', products, sales, movements };
}
