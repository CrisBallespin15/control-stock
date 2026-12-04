// Carrito de la caja. Vive acá arriba para no perderlo al cambiar de pestaña.

import { createContext, useContext, useMemo, useState } from 'react';
import { useStore } from './store.jsx';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { state } = useStore();
  const [lines, setLines] = useState([]); // [{ productId, variantId, qty }]

  const api = useMemo(() => {
    const find = (l) => {
      const p = state.products.find((x) => x.id === l.productId);
      const v = p?.variants.find((x) => x.id === l.variantId);
      return p && v ? { ...l, product: p, variant: v } : null;
    };
    // Si un producto se borró o se quedó sin stock, la línea se ajusta sola
    const items = lines.map(find).filter(Boolean).map((l) => ({ ...l, qty: Math.min(l.qty, l.variant.stock) })).filter((l) => l.qty > 0);
    const inCart = (variantId) => items.find((l) => l.variantId === variantId)?.qty ?? 0;

    return {
      items,
      count: items.reduce((s, l) => s + l.qty, 0),
      total: items.reduce((s, l) => s + l.qty * l.product.price, 0),
      inCart,
      add(productId, variantId, qty = 1) {
        setLines((ls) => {
          const i = ls.findIndex((l) => l.variantId === variantId);
          if (i === -1) return [...ls, { productId, variantId, qty }];
          return ls.map((l, j) => (j === i ? { ...l, qty: l.qty + qty } : l));
        });
      },
      setQty(variantId, qty) {
        setLines((ls) => (qty <= 0 ? ls.filter((l) => l.variantId !== variantId) : ls.map((l) => (l.variantId === variantId ? { ...l, qty } : l))));
      },
      clear: () => setLines([]),
    };
  }, [lines, state.products]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
