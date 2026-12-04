import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { useToast } from '../components/Toasts.jsx';
import Icon from '../components/Icon.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { Button, Confirm, Empty, Modal } from '../components/ui.jsx';
import { variantLabel, variantStatus } from '../lib/stock.js';
import { DIA, money, num, startOfDay } from '../lib/format.js';

const hora = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const units = (s) => s.items.reduce((a, x) => a + x.qty, 0);

function saludo() {
  const h = new Date().getHours();
  if (h >= 6 && h < 13) return 'Buen día';
  if (h >= 13 && h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

function SaleDetail({ sale, onClose }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={`Venta de las ${hora(sale.date)}`}
        subtitle={sale.voided ? 'Anulada · el stock se devolvió' : sale.payment}
        width={460}
        footer={
          <>
            {!sale.voided && (
              <Button variant="ghost-danger" icon="x" className="mr-auto" onClick={() => setConfirm(true)}>
                Anular venta
              </Button>
            )}
            <Button onClick={onClose}>Cerrar</Button>
          </>
        }
      >
        <ul className="ticket">
          {sale.items.map((x) => (
            <li key={x.variantId}>
              <span>
                <b>{x.qty} ×</b> {x.name}
                {x.variant && <small> · {x.variant}</small>}
              </span>
              <span>{money(x.qty * x.price)}</span>
            </li>
          ))}
          <li className="ticket__total">
            <span>Total</span>
            <span>{money(sale.total)}</span>
          </li>
        </ul>
      </Modal>
      <Confirm
        open={confirm}
        title="¿Anular esta venta?"
        confirmLabel="Anular"
        danger
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          dispatch({ type: 'sale/void', id: sale.id });
          toast('Venta anulada: el stock volvió');
          setConfirm(false);
          onClose();
        }}
      >
        Las {num(units(sale))} unidades vuelven al stock y el monto se descuenta de las ventas de hoy.
      </Confirm>
    </>
  );
}

export default function Home() {
  const { state } = useStore();
  const [detail, setDetail] = useState(null);
  const valid = useMemo(() => state.sales.filter((s) => !s.voided), [state.sales]);

  const hoy = startOfDay().getTime();
  const deHoy = state.sales.filter((s) => new Date(s.date).getTime() >= hoy);
  const validasHoy = deHoy.filter((s) => !s.voided);
  const totalHoy = validasHoy.reduce((a, s) => a + s.total, 0);
  const unidadesHoy = validasHoy.reduce((a, s) => a + units(s), 0);

  // Últimos 7 días para las barritas
  const semana = useMemo(() => {
    const dias = Array.from({ length: 7 }, (_, i) => ({ start: hoy - (6 - i) * DIA, total: 0 }));
    for (const s of valid) {
      const t = new Date(s.date).getTime();
      const d = dias.find((x) => t >= x.start && t < x.start + DIA);
      if (d) d.total += s.total;
    }
    return dias;
  }, [valid, hoy]);
  const maxDia = Math.max(...semana.map((d) => d.total), 1);
  const ayer = semana[5].total;

  const top = useMemo(() => {
    const map = new Map();
    for (const s of validasHoy) for (const x of s.items) map.set(x.productId, (map.get(x.productId) ?? 0) + x.qty);
    return [...map.entries()]
      .map(([id, qty]) => ({ product: state.products.find((p) => p.id === id), qty }))
      .filter((x) => x.product)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 3);
  }, [validasHoy, state.products]);

  const reponer = useMemo(
    () =>
      state.products
        .flatMap((p) => p.variants.map((v) => ({ p, v })))
        .filter(({ v }) => variantStatus(v) !== 'ok')
        .sort((a, b) => a.v.stock - b.v.stock),
    [state.products],
  );

  const fecha = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  const diaCorto = (t) => new Date(t).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '').slice(0, 2);

  return (
    <div className="stack">
      <div className="hello">
        <div>
          <h1>{saludo()}</h1>
          <p>
            {fecha.charAt(0).toUpperCase() + fecha.slice(1)} · {state.businessName}
          </p>
        </div>
        <a href="#/vender" className="btn btn--primary btn--lg">
          <Icon name="cart" size={18} />
          <span>Nueva venta</span>
        </a>
      </div>

      <section className="hero">
        <div className="hero__main">
          <span className="hero__label">Vendiste hoy</span>
          <span className="hero__total">{money(totalHoy)}</span>
          <span className="hero__sub">
            {num(validasHoy.length)} {validasHoy.length === 1 ? 'venta' : 'ventas'} · {num(unidadesHoy)} unidades
            {validasHoy.length > 0 && ` · ticket promedio ${money(totalHoy / validasHoy.length)}`}
          </span>
          <span className="hero__vs">
            Ayer vendiste <b>{money(ayer)}</b>
          </span>
        </div>
        <div className="hero__chart" aria-label="Ventas de los últimos 7 días">
          {semana.map((d, i) => (
            <div key={d.start} className={`bar ${i === 6 ? 'is-today' : ''}`} title={money(d.total)}>
              <span style={{ height: `${Math.max((d.total / maxDia) * 100, 3)}%` }} />
              <small>{i === 6 ? 'Hoy' : diaCorto(d.start)}</small>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <header className="card__head">
            <h2>Lo más vendido hoy</h2>
          </header>
          {top.length === 0 ? (
            <Empty icon="trend" title="Todavía no hay ventas hoy" />
          ) : (
            <ol className="top">
              {top.map(({ product, qty }, i) => (
                <li key={product.id}>
                  <span className="top__pos">{i + 1}</span>
                  <ProductArt product={product} size="sm" />
                  <span className="top__name">{product.name}</span>
                  <b>{num(qty)} u.</b>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card">
          <header className="card__head">
            <h2>
              Para reponer {reponer.length > 0 && <span className="pill pill--warn">{reponer.length}</span>}
            </h2>
            <a href="#/reponer" className="link">
              Armar pedido →
            </a>
          </header>
          {reponer.length === 0 ? (
            <Empty icon="check" title="Todo en orden" />
          ) : (
            <ul className="restock-mini">
              {reponer.slice(0, 4).map(({ p, v }) => (
                <li key={v.id}>
                  <ProductArt product={p} size="sm" />
                  <span className="restock-mini__name">
                    {p.name}
                    <small>{variantLabel(v)}</small>
                  </span>
                  <span className={`restock-mini__stock is-${variantStatus(v)}`}>{v.stock === 0 ? 'Agotado' : `Quedan ${v.stock}`}</span>
                </li>
              ))}
              {reponer.length > 4 && <li className="restock-mini__more">y {reponer.length - 4} más</li>}
            </ul>
          )}
        </section>
      </div>

      <section className="card card--flush">
        <header className="card__head card__head--pad">
          <h2>Ventas de hoy</h2>
        </header>
        {deHoy.length === 0 ? (
          <Empty icon="receipt" title="Todavía no vendiste nada hoy">
            <a href="#/vender" className="btn btn--primary">
              <span>Hacer la primera venta</span>
            </a>
          </Empty>
        ) : (
          <ul className="sales">
            {deHoy.map((s) => (
              <li key={s.id} className={s.voided ? 'is-voided' : ''} onClick={() => setDetail(s)}>
                <span className="sales__time">{hora(s.date)}</span>
                <span className="sales__main">
                  <span className="sales__items">
                    {s.items[0].name}
                    {s.items[0].variant && <small> ({s.items[0].variant})</small>}
                    {s.items.length > 1 && <small> + {s.items.length - 1} más</small>}
                  </span>
                  <span className="sales__meta">
                    {s.voided ? 'Anulada' : s.payment} · {num(units(s))} {units(s) === 1 ? 'unidad' : 'unidades'}
                  </span>
                </span>
                <b className="sales__total">{money(s.total)}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      {detail && <SaleDetail sale={state.sales.find((s) => s.id === detail.id)} onClose={() => setDetail(null)} />}
    </div>
  );
}
