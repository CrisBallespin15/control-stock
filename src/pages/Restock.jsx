import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { useToast } from '../components/Toasts.jsx';
import Icon from '../components/Icon.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { Button, Confirm, Empty } from '../components/ui.jsx';
import { cleanPhone, hasVariants, variantLabel, variantStatus } from '../lib/stock.js';
import { num } from '../lib/format.js';

// Cuánto pedir: llevarlo al triple del mínimo
const sugerido = (v) => Math.max(v.min * 3 - v.stock, 1);

function mensaje(negocio, proveedor, lines) {
  const items = lines.map((l) => `• ${l.qty} × ${l.p.name}${hasVariants(l.p) ? ` (${variantLabel(l.v)})` : ''}`).join('\n');
  return `¡Hola${proveedor ? ` ${proveedor}` : ''}! Te escribo de ${negocio}. Te quería hacer este pedido:\n\n${items}\n\n¡Gracias!`;
}

export default function Restock() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [qty, setQty] = useState({});
  const [receiving, setReceiving] = useState(null);

  const groups = useMemo(() => {
    const map = new Map();
    for (const p of state.products) {
      for (const v of p.variants) {
        if (variantStatus(v) === 'ok') continue;
        const key = p.supplierName || 'Sin proveedor';
        if (!map.has(key)) map.set(key, { name: key, phone: p.supplierPhone, items: [] });
        const g = map.get(key);
        if (!g.phone && p.supplierPhone) g.phone = p.supplierPhone;
        g.items.push({ p, v });
      }
    }
    return [...map.values()].sort((a, b) => b.items.length - a.items.length);
  }, [state.products]);

  const qtyOf = (v) => qty[v.id] ?? String(sugerido(v));
  const lines = (g) => g.items.map((x) => ({ ...x, qty: Number(qtyOf(x.v)) || 0 })).filter((l) => l.qty > 0);

  async function pedir(g) {
    const text = mensaje(state.businessName, g.name !== 'Sin proveedor' ? g.name : '', lines(g));
    const phone = cleanPhone(g.phone);
    if (phone) {
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast('Este proveedor no tiene WhatsApp cargado: copiamos el pedido para que lo pegues');
    } catch {
      toast('Cargale el WhatsApp al proveedor desde el producto', { tone: 'warn' });
    }
  }

  function recibir() {
    const g = receiving;
    dispatch({
      type: 'stock/receive',
      supplier: g.name,
      lines: lines(g).map((l) => ({ productId: l.p.id, variantId: l.v.id, qty: l.qty })),
    });
    setQty((q) => {
      const next = { ...q };
      g.items.forEach(({ v }) => delete next[v.id]);
      return next;
    });
    toast(`Llegó lo de ${g.name}: stock actualizado`);
    setReceiving(null);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Reponer</h1>
          <p>Lo que llegó al mínimo, agrupado por proveedor. Ajustá las cantidades y mandá el pedido por WhatsApp.</p>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="card">
          <Empty icon="check" title="No hay nada para reponer">
            Cuando un talle o color llegue al mínimo, aparece acá listo para pedir.
          </Empty>
        </div>
      ) : (
        groups.map((g) => {
          const ls = lines(g);
          const unidades = ls.reduce((s, l) => s + l.qty, 0);
          return (
            <section key={g.name} className="card card--flush order">
              <header className="order__head">
                <span className="avatar">{g.name.charAt(0)}</span>
                <div className="order__who">
                  <h2>{g.name}</h2>
                  <small>
                    {g.items.length} {g.items.length === 1 ? 'artículo' : 'artículos'} · {num(unidades)} unidades a pedir
                  </small>
                </div>
              </header>

              <ul className="olist">
                {g.items.map(({ p, v }) => (
                  <li key={v.id}>
                    <ProductArt product={p} size="sm" />
                    <span className="olist__name">
                      {p.name}
                      <small>{hasVariants(p) ? variantLabel(v) : 'Único'}</small>
                    </span>
                    <span className={`olist__stock is-${variantStatus(v)}`}>
                      {v.stock === 0 ? 'Agotado' : `Quedan ${v.stock}`}
                    </span>
                    <label className="olist__qty">
                      <span>Pedir</span>
                      <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={qtyOf(v)}
                        onChange={(e) => setQty((q) => ({ ...q, [v.id]: e.target.value }))}
                        onFocus={(e) => e.target.select()}
                      />
                    </label>
                  </li>
                ))}
              </ul>

              <footer className="order__foot">
                <Button icon="check" onClick={() => setReceiving(g)} disabled={!ls.length}>
                  Ya llegó
                </Button>
                <button type="button" className="wa" onClick={() => pedir(g)} disabled={!ls.length}>
                  <Icon name="chat" size={18} />
                  Pedir por WhatsApp
                </button>
              </footer>
            </section>
          );
        })
      )}

      <Confirm
        open={Boolean(receiving)}
        title={`¿Llegó el pedido de ${receiving?.name ?? ''}?`}
        confirmLabel="Sí, sumar al stock"
        onClose={() => setReceiving(null)}
        onConfirm={recibir}
      >
        {receiving && (
          <ul className="ticket">
            {lines(receiving).map((l) => (
              <li key={l.v.id}>
                <span>
                  {l.p.name}
                  {hasVariants(l.p) && <small> · {variantLabel(l.v)}</small>}
                </span>
                <b className="text-ok">+{num(l.qty)}</b>
              </li>
            ))}
          </ul>
        )}
      </Confirm>
    </div>
  );
}
