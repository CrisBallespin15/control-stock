// productos de ejemplo para la primera vez que se abre
const ejemplo = [
  { codigo: 'CO-001', nombre: 'Sartén antiadherente 24cm', categoria: 'Cocina', stock: 14, minimo: 5, precio: 18500 },
  { codigo: 'CO-002', nombre: 'Juego de cuchillos x6', categoria: 'Cocina', stock: 3, minimo: 4, precio: 24900 },
  { codigo: 'CO-003', nombre: 'Tabla de picar bambú', categoria: 'Cocina', stock: 22, minimo: 8, precio: 7200 },
  { codigo: 'VA-001', nombre: 'Plato playo blanco', categoria: 'Vajilla', stock: 60, minimo: 24, precio: 2100 },
  { codigo: 'VA-002', nombre: 'Taza cerámica 350ml', categoria: 'Vajilla', stock: 9, minimo: 12, precio: 3400 },
  { codigo: 'VA-003', nombre: 'Vaso vidrio x6', categoria: 'Vajilla', stock: 18, minimo: 6, precio: 8900 },
  { codigo: 'LI-001', nombre: 'Balde 10L con escurridor', categoria: 'Limpieza', stock: 11, minimo: 4, precio: 9800 },
  { codigo: 'LI-002', nombre: 'Escoba cerdas suaves', categoria: 'Limpieza', stock: 2, minimo: 5, precio: 5600 },
  { codigo: 'LI-003', nombre: 'Paño microfibra x3', categoria: 'Limpieza', stock: 35, minimo: 10, precio: 3200 },
  { codigo: 'OR-001', nombre: 'Caja organizadora 20L', categoria: 'Organización', stock: 7, minimo: 6, precio: 11400 },
  { codigo: 'OR-002', nombre: 'Frascos herméticos x4', categoria: 'Organización', stock: 0, minimo: 3, precio: 13200 },
  { codigo: 'BA-001', nombre: 'Toallón algodón', categoria: 'Baño', stock: 16, minimo: 6, precio: 12700 }
];

let productos = JSON.parse(localStorage.getItem('stock-productos')) || ejemplo;
let movimientos = JSON.parse(localStorage.getItem('stock-movimientos')) || [];

const tabla = document.getElementById('tabla');
const buscar = document.getElementById('buscar');
const filtroCategoria = document.getElementById('filtro-categoria');
const soloBajos = document.getElementById('solo-bajos');

const modalProducto = document.getElementById('modal-producto');
const formProducto = document.getElementById('form-producto');
const modalMov = document.getElementById('modal-mov');
const formMov = document.getElementById('form-mov');

// guardan qué producto se está editando / moviendo
let editando = null;
let movActual = null;

const plata = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0
});

function guardar() {
  localStorage.setItem('stock-productos', JSON.stringify(productos));
  localStorage.setItem('stock-movimientos', JSON.stringify(movimientos));
}

function escapar(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function estaBajo(p) {
  return p.stock <= p.minimo;
}

function categoriasUsadas() {
  return [...new Set(productos.map(p => p.categoria))].sort();
}

function cargarCategorias() {
  const actual = filtroCategoria.value;
  const cats = categoriasUsadas();

  filtroCategoria.innerHTML = '<option value="">Todas las categorías</option>' +
    cats.map(c => `<option>${escapar(c)}</option>`).join('');
  filtroCategoria.value = cats.includes(actual) ? actual : '';

  document.getElementById('lista-categorias').innerHTML =
    cats.map(c => `<option value="${escapar(c)}">`).join('');
}

function mostrarStats() {
  const unidades = productos.reduce((total, p) => total + p.stock, 0);
  const valor = productos.reduce((total, p) => total + p.stock * p.precio, 0);
  const bajos = productos.filter(estaBajo).length;

  document.getElementById('stat-productos').textContent = productos.length;
  document.getElementById('stat-unidades').textContent = unidades;
  document.getElementById('stat-valor').textContent = plata.format(valor);
  document.getElementById('stat-bajos').textContent = bajos;
}

function mostrarTabla() {
  const texto = buscar.value.toLowerCase().trim();
  const cat = filtroCategoria.value;

  const filtrados = productos.filter(p => {
    const coincide = p.nombre.toLowerCase().includes(texto) || p.codigo.toLowerCase().includes(texto);
    const enCategoria = !cat || p.categoria === cat;
    const bajo = !soloBajos.checked || estaBajo(p);
    return coincide && enCategoria && bajo;
  });

  tabla.innerHTML = filtrados.map(p => `
    <tr>
      <td class="mono">${escapar(p.codigo)}</td>
      <td>
        ${escapar(p.nombre)}
        ${estaBajo(p) ? '<span class="etiqueta">bajo</span>' : ''}
      </td>
      <td class="cat">${escapar(p.categoria)}</td>
      <td class="num ${estaBajo(p) ? 'stock-bajo' : ''}">${p.stock}</td>
      <td class="num gris">${p.minimo}</td>
      <td class="num">${plata.format(p.precio)}</td>
      <td>
        <div class="botones-fila">
          <button class="mas" data-accion="entrada" data-codigo="${escapar(p.codigo)}" title="Entrada">+</button>
          <button class="menos" data-accion="salida" data-codigo="${escapar(p.codigo)}" title="Salida">−</button>
          <button data-accion="editar" data-codigo="${escapar(p.codigo)}" title="Editar">✎</button>
          <button data-accion="borrar" data-codigo="${escapar(p.codigo)}" title="Borrar">×</button>
        </div>
      </td>
    </tr>
  `).join('');

  document.getElementById('sin-resultados').style.display = filtrados.length ? 'none' : 'block';
}

function mostrarHistorial() {
  const ul = document.getElementById('historial');

  if (movimientos.length === 0) {
    ul.innerHTML = '<li class="gris">Todavía no hay movimientos. Usá los botones + y − de la tabla.</li>';
    return;
  }

  ul.innerHTML = movimientos.slice(0, 10).map(m => {
    const fecha = new Date(m.fecha).toLocaleString('es-AR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
    });
    const signo = m.tipo === 'entrada' ? '+' : '−';
    return `
      <li>
        <span class="fecha">${fecha}</span>
        <span class="cant ${m.tipo}">${signo}${m.cantidad}</span>
        <span>${escapar(m.nombre)}</span>
        <span class="nota">${escapar(m.nota || '')}</span>
      </li>
    `;
  }).join('');
}

function actualizar() {
  cargarCategorias();
  mostrarStats();
  mostrarTabla();
  mostrarHistorial();
}

/* ---------- agregar / editar ---------- */

function abrirProducto(p = null) {
  editando = p;
  formProducto.reset();
  document.getElementById('error-producto').textContent = '';
  document.getElementById('titulo-modal').textContent = p ? 'Editar producto' : 'Nuevo producto';

  if (p) {
    document.getElementById('p-codigo').value = p.codigo;
    document.getElementById('p-nombre').value = p.nombre;
    document.getElementById('p-categoria').value = p.categoria;
    document.getElementById('p-stock').value = p.stock;
    document.getElementById('p-minimo').value = p.minimo;
    document.getElementById('p-precio').value = p.precio;
  }

  modalProducto.showModal();
}

formProducto.addEventListener('submit', e => {
  const datos = {
    codigo: document.getElementById('p-codigo').value.trim().toUpperCase(),
    nombre: document.getElementById('p-nombre').value.trim(),
    categoria: document.getElementById('p-categoria').value.trim(),
    stock: Number(document.getElementById('p-stock').value),
    minimo: Number(document.getElementById('p-minimo').value),
    precio: Number(document.getElementById('p-precio').value)
  };

  // no dejar dos productos con el mismo código
  const repetido = productos.find(p => p.codigo === datos.codigo && p !== editando);
  if (repetido) {
    e.preventDefault();
    document.getElementById('error-producto').textContent = 'Ya existe un producto con ese código.';
    return;
  }

  if (editando) {
    Object.assign(editando, datos);
  } else {
    productos.push(datos);
  }

  guardar();
  actualizar();
});

/* ---------- entradas / salidas ---------- */

function abrirMovimiento(p, tipo) {
  movActual = { producto: p, tipo };
  formMov.reset();
  document.getElementById('error-mov').textContent = '';
  document.getElementById('titulo-mov').textContent = tipo === 'entrada' ? 'Entrada de stock' : 'Salida de stock';
  document.getElementById('producto-mov').textContent = `${p.nombre} · stock actual: ${p.stock}`;
  modalMov.showModal();
}

formMov.addEventListener('submit', e => {
  const cantidad = Number(document.getElementById('m-cantidad').value);
  const { producto, tipo } = movActual;

  if (tipo === 'salida' && cantidad > producto.stock) {
    e.preventDefault();
    document.getElementById('error-mov').textContent = `No alcanza: solo hay ${producto.stock}.`;
    return;
  }

  producto.stock += tipo === 'entrada' ? cantidad : -cantidad;

  movimientos.unshift({
    fecha: new Date().toISOString(),
    codigo: producto.codigo,
    nombre: producto.nombre,
    tipo,
    cantidad,
    nota: document.getElementById('m-nota').value.trim()
  });
  movimientos = movimientos.slice(0, 200);

  guardar();
  actualizar();
});

/* ---------- exportar ---------- */

function exportarCSV() {
  const filas = [['codigo', 'nombre', 'categoria', 'stock', 'minimo', 'precio']];
  productos.forEach(p => filas.push([p.codigo, p.nombre, p.categoria, p.stock, p.minimo, p.precio]));

  // comillas por si algún nombre tiene coma
  const csv = filas
    .map(f => f.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `stock-${new Date().toLocaleDateString('sv')}.csv`; // sv da el formato 2026-09-24
  link.click();
  URL.revokeObjectURL(link.href);
}

/* ---------- eventos ---------- */

tabla.addEventListener('click', e => {
  const boton = e.target.closest('button');
  if (!boton) return;

  const p = productos.find(p => p.codigo === boton.dataset.codigo);
  const accion = boton.dataset.accion;

  if (accion === 'entrada' || accion === 'salida') abrirMovimiento(p, accion);
  if (accion === 'editar') abrirProducto(p);
  if (accion === 'borrar' && confirm(`¿Borrar "${p.nombre}"?`)) {
    productos = productos.filter(x => x !== p);
    guardar();
    actualizar();
  }
});

document.querySelectorAll('[data-cerrar]').forEach(b => {
  b.addEventListener('click', () => b.closest('dialog').close());
});

document.getElementById('btn-nuevo').addEventListener('click', () => abrirProducto());
document.getElementById('btn-csv').addEventListener('click', exportarCSV);
buscar.addEventListener('input', mostrarTabla);
filtroCategoria.addEventListener('change', mostrarTabla);
soloBajos.addEventListener('change', mostrarTabla);

actualizar();
