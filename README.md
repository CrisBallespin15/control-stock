# Stock · control de stock con caja

App para manejar el stock y las ventas de un negocio chico, con talles y colores. Demo de **Crisani Software**.

## Qué hace

- **Inicio**: cuánto vendiste hoy (en $), cantidad de ventas, ticket promedio, comparación con ayer y barras de los últimos 7 días. Abajo, lo más vendido del día, lo que hay que reponer y la lista de ventas de hoy (se pueden abrir y anular; al anular, el stock vuelve).
- **Vender (modo caja)**: tocás los productos, elegís talle y color, se arma el carrito, elegís la forma de pago (efectivo, transferencia o tarjeta) y cobrás. El stock se descuenta solo y no deja vender más de lo que hay.
- **Productos**: foto de cada producto, stock por talle y color con colores de alerta, buscador y filtros. Al crear un producto escribís los talles ("S, M, L") y los colores ("Negro, Blanco") y arma todas las combinaciones. Exporta a Excel.
- **Reponer**: lo que llegó al mínimo, agrupado por proveedor, con la cantidad sugerida. "Pedir por WhatsApp" abre el chat del proveedor con el pedido ya escrito; "Ya llegó" suma todo al stock.
- Modo oscuro (por defecto) y claro, diseño tipo app en el celu con la barra de pestañas abajo.

Los datos se guardan en el `localStorage` del navegador (las fotos se achican a 400×400 antes de guardarse). La primera vez carga una tienda de ropa de ejemplo con dos semanas de ventas.

## Hecho con

React 18 + Vite, sin librerías extra. Los dibujos de los productos de ejemplo y los íconos son SVG.

## Cómo correrlo

```bash
npm install
npm run dev
```

Para generar la versión de producción: `npm run build` (queda en `dist/`).

## Estructura

```
src/
  main.jsx              punto de entrada
  App.jsx               encabezado, pestañas y rutas (#/inicio, #/vender, #/productos, #/reponer)
  store.jsx             estado global (useReducer) guardado en localStorage
  cart.jsx              carrito de la caja
  data/seed.js          datos de ejemplo
  lib/                  formatos, reglas de stock, fotos y exportación
  components/           formulario de producto, imagen del producto y piezas de UI
  pages/                Inicio, Vender, Productos y Reponer
  styles.css            estilos (tema oscuro y claro)
```

## Publicarlo

- **Vercel**: importar el repo, framework "Vite". No hace falta configurar nada más.
- **GitHub Pages**: ya está el workflow en `.github/workflows/deploy.yml`. En el repo, ir a *Settings → Pages → Source* y elegir **GitHub Actions**. Cada push a `main` publica la app.
