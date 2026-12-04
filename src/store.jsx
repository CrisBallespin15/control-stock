// Estado global: productos (con talles/colores), ventas y movimientos de stock.
// Se guarda solo en localStorage cada vez que cambia.

import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { buildSeed } from './data/seed.js';
import { uid } from './lib/stock.js';

const KEY = 'crisani-stock-v4';
const StoreContext = createContext(null);

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && Array.isArray(data.products) && Array.isArray(data.sales)) return data;
  } catch {
    /* si está roto, arrancamos con la demo */
  }
  return buildSeed();
}

const mov = (productId, variantId, type, qty, reason, stockAfter) => ({
  id: uid('mov'),
  date: new Date().toISOString(),
  productId,
  variantId,
  type,
  qty,
  reason,
  stockAfter,
});

// Suma (o resta, si qty es negativo) stock a varias variantes
function applyStock(products, lines) {
  return products.map((p) => {
    const mine = lines.filter((l) => l.productId === p.id);
    if (!mine.length) return p;
    return {
      ...p,
      variants: p.variants.map((v) => {
        const delta = mine.filter((l) => l.variantId === v.id).reduce((s, l) => s + l.qty, 0);
        return delta ? { ...v, stock: v.stock + delta } : v;
      }),
    };
  });
}

function reducer(state, action) {
  switch (action.type) {
    case 'product/save': {
      const p = action.product;
      const old = state.products.find((x) => x.id === p.id);
      const movements = [];
      for (const v of p.variants) {
        const before = old?.variants.find((x) => x.id === v.id)?.stock ?? 0;
        if (v.stock === before) continue;
        const type = v.stock > before ? 'in' : 'adjust';
        const reason = !old ? 'Stock inicial' : type === 'in' ? 'Carga de mercadería' : 'Corrección';
        movements.push(mov(p.id, v.id, type, Math.abs(v.stock - before), reason, v.stock));
      }
      const products = old ? state.products.map((x) => (x.id === p.id ? p : x)) : [p, ...state.products];
      return { ...state, products, movements: [...movements, ...state.movements] };
    }

    case 'product/delete':
      return { ...state, products: state.products.filter((p) => p.id !== action.id) };

    case 'sale/create': {
      const items = action.items;
      const sale = {
        id: uid('sale'),
        date: new Date().toISOString(),
        items,
        total: items.reduce((s, x) => s + x.qty * x.price, 0),
        payment: action.payment,
      };
      return {
        ...state,
        products: applyStock(state.products, items.map((x) => ({ ...x, qty: -x.qty }))),
        sales: [sale, ...state.sales],
      };
    }

    // Anular una venta devuelve el stock
    case 'sale/void': {
      const sale = state.sales.find((s) => s.id === action.id);
      if (!sale || sale.voided) return state;
      return {
        ...state,
        products: applyStock(state.products, sale.items),
        sales: state.sales.map((s) => (s.id === sale.id ? { ...s, voided: true } : s)),
      };
    }

    // Llegó un pedido del proveedor
    case 'stock/receive': {
      const products = applyStock(state.products, action.lines);
      const movements = action.lines.map((l) => {
        const v = products.find((p) => p.id === l.productId)?.variants.find((x) => x.id === l.variantId);
        return mov(l.productId, l.variantId, 'in', l.qty, `Pedido a ${action.supplier}`, v?.stock ?? 0);
      });
      return { ...state, products, movements: [...movements, ...state.movements] };
    }

    case 'settings/set':
      return { ...state, ...action.settings };

    case 'replace':
      return action.state;

    default:
      return state;
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const previous = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* sin espacio (muchas fotos) o modo incógnito: sigue andando en memoria */
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme ?? 'dark';
  }, [state.theme]);

  const api = useMemo(
    () => ({
      state,
      dispatch,
      snapshot: () => {
        previous.current = state;
      },
      undo: () => previous.current && dispatch({ type: 'replace', state: previous.current }),
      resetDemo: () => dispatch({ type: 'replace', state: { ...buildSeed(), theme: state.theme } }),
      findProduct: (id) => state.products.find((p) => p.id === id),
    }),
    [state],
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
