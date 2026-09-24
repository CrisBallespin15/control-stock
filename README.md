# Control de stock

**Demo:** https://crisballespin15.github.io/control-stock/

Sistema simple para llevar el inventario de un negocio chico: qué hay, cuánto vale y qué hay que reponer.

## Qué hace

- Lista de productos con código, categoría, stock, stock mínimo y precio
- Avisa qué productos están bajo el mínimo
- Entradas y salidas de stock con un historial de movimientos
- Agregar, editar y borrar productos (sin códigos repetidos)
- Buscar por nombre o código y filtrar por categoría
- Exportar el inventario a CSV (se abre en Excel)
- Se guarda todo en `localStorage`

La primera vez que lo abrís carga unos productos de ejemplo.

## Hecho con

HTML, CSS y JavaScript. Los modales usan el `<dialog>` nativo del navegador.

## Cómo usarlo

Abrí `index.html` en el navegador.
