import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { useCart } from './cart.jsx';
import { useToast } from './components/Toasts.jsx';
import Icon from './components/Icon.jsx';
import { Confirm } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Sell from './pages/Sell.jsx';
import Products from './pages/Products.jsx';
import Restock from './pages/Restock.jsx';
import { variantStatus } from './lib/stock.js';

const PAGES = {
  inicio: { label: 'Inicio', icon: 'home', Component: Home },
  vender: { label: 'Vender', icon: 'cart', Component: Sell },
  productos: { label: 'Productos', icon: 'box', Component: Products },
  reponer: { label: 'Reponer', icon: 'truck', Component: Restock },
};

const CRISANI_URL = 'https://crisani-web.vercel.app';

function useRoute() {
  const read = () => {
    const key = window.location.hash.replace(/^#\/?/, '');
    return PAGES[key] ? key : 'inicio';
  };
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

function Logo() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#f7ce53" />
      <path d="M18 24 32 17l14 7-14 7z" fill="#131a39" />
      <path d="M18 24v16l14 7V31z" fill="#5741d7" />
      <path d="M46 24v16l-14 7V31z" fill="#3661e0" />
    </svg>
  );
}

export default function App() {
  const route = useRoute();
  const { state, dispatch, resetDemo } = useStore();
  const cart = useCart();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const { Component, label } = PAGES[route];
  const dark = (state.theme ?? 'dark') === 'dark';
  const pendientes = state.products.reduce((s, p) => s + p.variants.filter((v) => variantStatus(v) !== 'ok').length, 0);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.dataset.route = route;
    document.title = `${label} · Control de stock`;
  }, [label, route]);

  // Atajo: "/" para buscar
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || document.querySelector('.overlay')) return;
      const input = document.querySelector('.page .search input');
      if (input) {
        e.preventDefault();
        input.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const badge = (key) => {
    if (key === 'vender' && cart.count > 0) return cart.count;
    if (key === 'reponer' && pendientes > 0) return pendientes;
    return null;
  };

  return (
    <div className={`app route-${route}`}>
      <header className="header">
        <div className="header__inner">
          <a className="brand" href="#/inicio">
            <Logo />
            <span>
              <strong>Stock</strong>
              <small>{state.businessName}</small>
            </span>
          </a>

          <nav className="tabs" aria-label="Secciones">
            {Object.entries(PAGES).map(([key, p]) => (
              <a key={key} href={`#/${key}`} className={route === key ? 'is-active' : ''} aria-current={route === key ? 'page' : undefined}>
                <Icon name={p.icon} size={20} />
                <span>{p.label}</span>
                {badge(key) && <span className={`tabs__badge ${key === 'reponer' ? 'is-warn' : ''}`}>{badge(key)}</span>}
              </a>
            ))}
          </nav>

          <button
            type="button"
            className="theme"
            onClick={() => dispatch({ type: 'settings/set', settings: { theme: dark ? 'light' : 'dark' } })}
            aria-label={dark ? 'Pasar a modo claro' : 'Pasar a modo oscuro'}
            title={dark ? 'Modo claro' : 'Modo oscuro'}
          >
            <Icon name={dark ? 'sun' : 'moon'} size={19} />
          </button>
        </div>
      </header>

      <main className="page" key={route}>
        <Component />
      </main>

      {route !== 'vender' && (
        <footer className="footer">
          <span>
            <b>Demo</b> · Datos de ejemplo guardados solo en tu navegador.{' '}
            <button type="button" onClick={() => setConfirmReset(true)}>
              Restablecer
            </button>
          </span>
          <a href={CRISANI_URL} target="_blank" rel="noreferrer">
            Hecho por <strong>Crisani Software</strong>
          </a>
        </footer>
      )}

      <Confirm
        open={confirmReset}
        title="¿Volver a los datos de ejemplo?"
        confirmLabel="Sí, restablecer"
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemo();
          cart.clear();
          setConfirmReset(false);
          toast('Datos de ejemplo restablecidos');
        }}
      >
        Se borra todo lo que cargaste y vendiste, y vuelve la tienda de ejemplo.
      </Confirm>
    </div>
  );
}
