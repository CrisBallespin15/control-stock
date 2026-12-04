import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { useCart } from '../cart.jsx';
import { useToast } from '../components/Toasts.jsx';
import Icon from '../components/Icon.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { Button, Empty, Modal, SearchInput } from '../components/ui.jsx';
import { PAYMENTS, colorHex, hasVariants, totalStock, variantLabel } from '../lib/stock.js';
import { money, num } from '../lib/format.js';

// Elegir talle/color antes de sumar al carrito
function VariantPicker({ product, onClose }) {
  const cart = useCart();
  const toast = useToast();
  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState(1);

  const libre = (v) => v.stock - cart.inCart(v.id);

  // Agrupar por color (si tiene)
  const groups = useMemo(() => {
    const map = new Map();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, []);
      map.get(v.color).push(v);
    }
    return [...map.entries()];
  }, [product]);

  const v = product.variants.find((x) => x.id === selected);
  const max = v ? libre(v) : 0;

  function add() {
    cart.add(product.id, v.id, qty);
    toast(`${product.name} (${variantLabel(v)}) al carrito`, { duration: 1800 });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={product.name}
      subtitle={money(product.price)}
      width={480}
      footer={
        <>
          <div className="qty mr-auto">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={!v || qty <= 1} aria-label="Uno menos">
              <Icon name="minus" size={18} />
            </button>
            <span>{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={!v || qty >= max} aria-label="Uno más">
              <Icon name="plus" size={18} />
            </button>
          </div>
          <Button variant="primary" icon="cart" onClick={add} disabled={!v || max <= 0}>
            Agregar {v ? money(product.price * qty) : ''}
          </Button>
        </>
      }
    >
      <div className="picker">
        {groups.map(([color, variants]) => (
          <div key={color || 'none'} className="picker__group">
            {color && (
              <h4>
                {colorHex(color) && <i className="cdot" style={{ background: colorHex(color) }} />}
                {color}
              </h4>
            )}
            <div className="picker__grid">
              {variants.map((x) => {
                const disp = libre(x);
                return (
                  <button
                    key={x.id}
                    type="button"
                    className={`vbtn ${selected === x.id ? 'is-active' : ''}`}
                    disabled={disp <= 0}
                    onClick={() => {
                      setSelected(x.id);
                      setQty(1);
                    }}
                  >
                    <b>{x.size || x.color || 'Único'}</b>
                    <small>{disp <= 0 ? 'Agotado' : `${disp} disp.`}</small>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {!v && <p className="picker__hint">Elegí {product.variants.some((x) => x.size) ? 'el talle' : 'una opción'}</p>}
      </div>
    </Modal>
  );
}

function CartPanel({ onDone }) {
  const { dispatch } = useStore();
  const cart = useCart();
  const [payment, setPayment] = useState('Efectivo');

  function cobrar() {
    const total = cart.total;
    dispatch({
      type: 'sale/create',
      payment,
      items: cart.items.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        name: l.product.name,
        variant: [l.variant.size, l.variant.color].filter(Boolean).join(' · '),
        qty: l.qty,
        price: l.product.price,
      })),
    });
    cart.clear();
    onDone({ total, payment });
  }

  if (cart.items.length === 0) {
    return (
      <div className="cart cart--empty">
        <Empty icon="cart" title="El carrito está vacío">
          Tocá un producto para sumarlo a la venta.
        </Empty>
      </div>
    );
  }

  return (
    <div className="cart">
      <div className="cart__head">
        <h2>Venta actual</h2>
        <button type="button" className="link-btn" onClick={cart.clear}>
          Vaciar
        </button>
      </div>
      <ul className="cart__list">
        {cart.items.map((l) => (
          <li key={l.variantId} className="cline">
            <ProductArt product={l.product} size="sm" />
            <div className="cline__main">
              <span className="cline__name">{l.product.name}</span>
              <span className="cline__var">
                {hasVariants(l.product) ? variantLabel(l.variant) : 'Único'} · {money(l.product.price)}
              </span>
            </div>
            <div className="cline__side">
              <b>{money(l.product.price * l.qty)}</b>
              <div className="qty qty--sm">
                <button type="button" onClick={() => cart.setQty(l.variantId, l.qty - 1)} aria-label="Uno menos">
                  <Icon name={l.qty === 1 ? 'trash' : 'minus'} size={15} />
                </button>
                <span>{l.qty}</span>
                <button type="button" onClick={() => cart.setQty(l.variantId, l.qty + 1)} disabled={l.qty >= l.variant.stock} aria-label="Uno más">
                  <Icon name="plus" size={15} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="cart__foot">
        <div className="pay" role="radiogroup" aria-label="Forma de pago">
          {PAYMENTS.map((p) => (
            <button key={p} type="button" role="radio" aria-checked={payment === p} className={payment === p ? 'is-active' : ''} onClick={() => setPayment(p)}>
              {p}
            </button>
          ))}
        </div>
        <div className="cart__total">
          <span>
            Total · {num(cart.count)} {cart.count === 1 ? 'unidad' : 'unidades'}
          </span>
          <b>{money(cart.total)}</b>
        </div>
        <button type="button" className="cobrar" onClick={cobrar}>
          <Icon name="check" size={20} stroke={2.4} />
          Cobrar {money(cart.total)}
        </button>
      </div>
    </div>
  );
}

export default function Sell() {
  const { state } = useStore();
  const cart = useCart();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [picking, setPicking] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [done, setDone] = useState(null);

  const categories = useMemo(() => [...new Set(state.products.map((p) => p.category))].sort(), [state.products]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return state.products
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !t || p.name.toLowerCase().includes(t) || p.category.toLowerCase().includes(t))
      .sort((a, b) => (totalStock(b) > 0) - (totalStock(a) > 0) || a.name.localeCompare(b.name, 'es'));
  }, [state.products, q, cat]);

  function tap(p) {
    if (hasVariants(p)) return setPicking(p);
    const v = p.variants[0];
    if (v.stock - cart.inCart(v.id) <= 0) return toast('No queda más stock de este producto', { tone: 'warn' });
    cart.add(p.id, v.id, 1);
    toast(`${p.name} al carrito`, { duration: 1800 });
  }

  const onDone = (info) => {
    setSheet(false);
    setDone(info);
  };

  return (
    <div className="pos">
      <div className="pos__catalog">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Buscar producto" />
        </div>
        <div className="chips-row">
          <button type="button" className={!cat ? 'is-active' : ''} onClick={() => setCat('')}>
            Todo
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className={cat === c ? 'is-active' : ''} onClick={() => setCat(cat === c ? '' : c)}>
              {c}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <Empty icon="search" title="No encontramos ese producto" />
        ) : (
          <div className="pgrid">
            {list.map((p) => {
              const stock = totalStock(p);
              const enCarrito = p.variants.reduce((s, v) => s + cart.inCart(v.id), 0);
              return (
                <button key={p.id} type="button" className={`pcard ${stock === 0 ? 'is-out' : ''}`} onClick={() => tap(p)} disabled={stock === 0}>
                  <ProductArt product={p} size="lg" />
                  {enCarrito > 0 && <span className="pcard__incart">{enCarrito}</span>}
                  <span className="pcard__name">{p.name}</span>
                  <span className="pcard__row">
                    <b>{money(p.price)}</b>
                    <small className={stock === 0 ? 'text-danger' : ''}>{stock === 0 ? 'Agotado' : `${num(stock)} u.`}</small>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <aside className="pos__cart">
        <CartPanel onDone={onDone} />
      </aside>

      {cart.count > 0 && (
        <button type="button" className="cartbar" onClick={() => setSheet(true)}>
          <span className="cartbar__count">{cart.count}</span>
          Ver carrito
          <b>{money(cart.total)}</b>
        </button>
      )}

      {sheet && (
        <Modal open onClose={() => setSheet(false)} title="Carrito" width={480}>
          <CartPanel onDone={onDone} />
        </Modal>
      )}

      {picking && <VariantPicker product={picking} onClose={() => setPicking(null)} />}

      {done && (
        <Modal open onClose={() => setDone(null)} title="" width={380}>
          <div className="done">
            <span className="done__icon">
              <Icon name="check" size={34} stroke={2.6} />
            </span>
            <p>Venta registrada</p>
            <b>{money(done.total)}</b>
            <small>{done.payment} · el stock ya se descontó</small>
            <Button variant="primary" onClick={() => setDone(null)}>
              Nueva venta
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
