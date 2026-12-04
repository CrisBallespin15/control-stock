import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import ProductArt from '../components/ProductArt.jsx';
import ProductForm from '../components/ProductForm.jsx';
import { Button, Empty, SearchInput } from '../components/ui.jsx';
import { STATUS, colorHex, hasVariants, productStatus, totalStock, variantLabel, variantStatus } from '../lib/stock.js';
import { money, num } from '../lib/format.js';
import { downloadCSV, today } from '../lib/csv.js';

const ORDER = { out: 0, low: 1, ok: 2 };
const MAX_CHIPS = 8;

export default function Products() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [editing, setEditing] = useState(null);

  const categories = useMemo(() => [...new Set(state.products.map((p) => p.category))].sort(), [state.products]);
  const bajos = state.products.filter((p) => productStatus(p) !== 'ok').length;
  const unidades = state.products.reduce((s, p) => s + totalStock(p), 0);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return state.products
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !onlyLow || productStatus(p) !== 'ok')
      .filter((p) => !t || p.name.toLowerCase().includes(t) || p.category.toLowerCase().includes(t))
      .sort((a, b) => ORDER[productStatus(a)] - ORDER[productStatus(b)] || a.name.localeCompare(b.name, 'es'));
  }, [state.products, q, cat, onlyLow]);

  function exportar() {
    const rows = [];
    for (const p of list) {
      for (const v of p.variants) {
        rows.push([p.name, p.category, hasVariants(p) ? variantLabel(v) : '', v.stock, v.min, STATUS[variantStatus(v)].label, p.price, p.supplierName]);
      }
    }
    downloadCSV(`stock-${today()}.csv`, ['Producto', 'Categoría', 'Variante', 'Stock', 'Mínimo', 'Estado', 'Precio', 'Proveedor'], rows);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Productos</h1>
          <p>
            {num(state.products.length)} productos · {num(unidades)} unidades en total
          </p>
        </div>
        <div className="page-head__actions">
          <Button icon="download" onClick={exportar} className="hide-sm">
            Excel
          </Button>
          <Button variant="primary" icon="plus" onClick={() => setEditing({})}>
            Nuevo producto
          </Button>
        </div>
      </div>

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Buscar producto" />
      </div>
      <div className="chips-row">
        <button type="button" className={!cat && !onlyLow ? 'is-active' : ''} onClick={() => (setCat(''), setOnlyLow(false))}>
          Todo
        </button>
        <button type="button" className={`chip-warn ${onlyLow ? 'is-active' : ''}`} onClick={() => setOnlyLow((x) => !x)}>
          Para reponer · {bajos}
        </button>
        {categories.map((c) => (
          <button key={c} type="button" className={cat === c ? 'is-active' : ''} onClick={() => setCat(cat === c ? '' : c)}>
            {c}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card">
          {state.products.length === 0 ? (
            <Empty icon="box" title="Todavía no cargaste productos">
              <Button variant="primary" icon="plus" onClick={() => setEditing({})}>
                Agregar el primero
              </Button>
            </Empty>
          ) : (
            <Empty icon="search" title="No hay productos con ese filtro" />
          )}
        </div>
      ) : (
        <ul className="plist">
          {list.map((p) => {
            const s = productStatus(p);
            const multi = hasVariants(p);
            return (
              <li key={p.id}>
                <button type="button" className={`prow is-${s}`} onClick={() => setEditing(p)}>
                  <ProductArt product={p} size="md" />
                  <span className="prow__main">
                    <span className="prow__name">{p.name}</span>
                    <span className="prow__meta">
                      {p.category} · {money(p.price)}
                    </span>
                    {multi && (
                      <span className="vchips">
                        {p.variants.slice(0, MAX_CHIPS).map((v) => (
                          <span key={v.id} className={`vchip is-${variantStatus(v)}`} title={variantLabel(v)}>
                            {colorHex(v.color) && <i className="cdot" style={{ background: colorHex(v.color) }} />}
                            {v.size || v.color} <b>{v.stock}</b>
                          </span>
                        ))}
                        {p.variants.length > MAX_CHIPS && <span className="vchip">+{p.variants.length - MAX_CHIPS}</span>}
                      </span>
                    )}
                  </span>
                  <span className="prow__stock">
                    <span className="prow__num">{num(totalStock(p))}</span>
                    <span className={`prow__status is-${s}`}>{s === 'ok' ? 'unidades' : STATUS[s].label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {editing && <ProductForm product={editing.id ? editing : null} onClose={() => setEditing(null)} />}
    </div>
  );
}
