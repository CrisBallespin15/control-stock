import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { useToast } from './Toasts.jsx';
import { Button, Confirm, Field, IconButton, Modal } from './ui.jsx';
import Icon from './Icon.jsx';
import ProductArt from './ProductArt.jsx';
import { resizeImage } from '../lib/image.js';
import { colorHex, hasVariants, uid, variantLabel } from '../lib/stock.js';

const newVariant = (size = '', color = '') => ({ id: uid('var'), size, color, stock: '0', min: '2' });

const list = (text) =>
  [...new Set(text.split(',').map((s) => s.trim()).filter(Boolean))];

function initialForm(p) {
  if (!p?.id) {
    return {
      name: '', category: '', price: '', supplierName: '', supplierPhone: '', photo: '',
      hasVar: false, sizesText: '', colorsText: '',
      variants: [{ ...newVariant(), min: '5' }],
    };
  }
  const multi = hasVariants(p);
  return {
    ...p,
    price: String(p.price),
    hasVar: multi,
    sizesText: [...new Set(p.variants.map((v) => v.size).filter(Boolean))].join(', '),
    colorsText: [...new Set(p.variants.map((v) => v.color).filter(Boolean))].join(', '),
    variants: p.variants.map((v) => ({ ...v, stock: String(v.stock), min: String(v.min) })),
  };
}

// Crear o editar un producto, con foto y talles/colores
export default function ProductForm({ product, onClose }) {
  const { state, dispatch, snapshot, undo } = useStore();
  const toast = useToast();
  const editing = Boolean(product?.id);
  const [form, setForm] = useState(() => initialForm(product));
  const [errors, setErrors] = useState({});
  const [askDelete, setAskDelete] = useState(false);
  const fileRef = useRef(null);

  const categories = useMemo(() => [...new Set(state.products.map((p) => p.category))].sort(), [state.products]);
  const suppliers = useMemo(() => [...new Set(state.products.map((p) => p.supplierName).filter(Boolean))].sort(), [state.products]);

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Si elige un proveedor que ya existe, completa su WhatsApp
      if (key === 'supplierName') {
        const known = state.products.find((p) => p.supplierName === value && p.supplierPhone);
        if (known && !f.supplierPhone) next.supplierPhone = known.supplierPhone;
      }
      return next;
    });
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const setVariant = (id, key, value) =>
    setForm((f) => ({ ...f, variants: f.variants.map((v) => (v.id === id ? { ...v, [key]: value } : v)) }));

  function toggleVariants(on) {
    setForm((f) => {
      if (on) return { ...f, hasVar: true, variants: f.variants.filter((v) => v.size || v.color) };
      const total = f.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0);
      return { ...f, hasVar: false, variants: [{ ...(f.variants[0] ?? newVariant()), size: '', color: '', stock: String(total) }] };
    });
    setErrors({});
  }

  // Arma todas las combinaciones talle × color, sin perder el stock ya cargado
  function generate() {
    const sizes = list(form.sizesText);
    const colors = list(form.colorsText);
    if (!sizes.length && !colors.length) {
      setErrors((e) => ({ ...e, variants: 'Escribí al menos un talle o un color.' }));
      return;
    }
    const combos = [];
    for (const size of sizes.length ? sizes : ['']) {
      for (const color of colors.length ? colors : ['']) {
        const prev = form.variants.find((v) => v.size === size && v.color === color);
        combos.push(prev ?? newVariant(size, color));
      }
    }
    setForm((f) => ({ ...f, variants: combos }));
    setErrors((e) => ({ ...e, variants: undefined }));
  }

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const photo = await resizeImage(file);
      setForm((f) => ({ ...f, photo }));
    } catch {
      toast('No se pudo cargar esa imagen', { tone: 'warn' });
    }
  }

  const entero = (v) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0;

  function submit(ev) {
    ev.preventDefault();
    const e = {};
    if (!form.name.trim()) e.name = 'Poné un nombre.';
    if (!form.category.trim()) e.category = 'Elegí o escribí una categoría.';
    if (form.price === '' || Number(form.price) < 0) e.price = 'Poné el precio.';
    if (form.hasVar && form.variants.length === 0) e.variants = 'Armá al menos un talle o color.';
    if (form.variants.some((v) => !entero(v.stock) || !entero(v.min))) e.variants = 'Revisá los números: tienen que ser enteros, 0 o más.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const p = {
      ...(editing ? product : { id: uid('prd') }),
      name: form.name.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      supplierName: form.supplierName.trim(),
      supplierPhone: form.supplierPhone.trim(),
      photo: form.photo,
      variants: form.variants.map((v) => ({
        id: v.id,
        size: form.hasVar ? v.size : '',
        color: form.hasVar ? v.color : '',
        stock: Number(v.stock),
        min: Number(v.min),
      })),
    };
    dispatch({ type: 'product/save', product: p });
    toast(editing ? 'Cambios guardados' : 'Producto agregado');
    onClose();
  }

  function remove() {
    snapshot();
    dispatch({ type: 'product/delete', id: product.id });
    toast(`Eliminaste "${product.name}"`, { action: { label: 'Deshacer', onClick: undo }, duration: 6000 });
    onClose();
  }

  const single = form.variants[0];

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        width={640}
        footer={
          <>
            {editing && (
              <Button variant="ghost-danger" icon="trash" className="mr-auto" onClick={() => setAskDelete(true)}>
                Eliminar
              </Button>
            )}
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="primary" type="submit" form="product-form">
              {editing ? 'Guardar' : 'Agregar producto'}
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={submit} noValidate>
          <div className="pform__top">
            <div className="photo">
              <button type="button" className="photo__pick" onClick={() => fileRef.current?.click()}>
                {form.photo || editing ? (
                  <ProductArt product={{ ...product, ...form }} size="xl" />
                ) : (
                  <span className="photo__empty">
                    <Icon name="camera" size={26} />
                    Agregar foto
                  </span>
                )}
                <span className="photo__badge">
                  <Icon name="camera" size={15} />
                </span>
              </button>
              {form.photo && (
                <button type="button" className="photo__remove" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>
                  Quitar foto
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
            </div>

            <div className="form-grid pform__fields">
              <Field label="Nombre" error={errors.name} full>
                <input value={form.name} onChange={set('name')} placeholder="Ej: Remera básica" />
              </Field>
              <Field label="Categoría" error={errors.category}>
                <input value={form.category} onChange={set('category')} list="cat-list" placeholder="Ej: Remeras" />
                <datalist id="cat-list">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Precio" error={errors.price}>
                <div className="input-prefix">
                  <span>$</span>
                  <input type="number" min="0" inputMode="decimal" value={form.price} onChange={set('price')} placeholder="0" />
                </div>
              </Field>
            </div>
          </div>

          <section className="pform__section">
            <div className="pform__head">
              <div>
                <h3>Stock</h3>
                <p>{form.hasVar ? 'Cargá cuántas hay de cada talle y color.' : 'Cuántas unidades tenés y cuándo avisarte.'}</p>
              </div>
              <label className="switch">
                <input type="checkbox" checked={form.hasVar} onChange={(e) => toggleVariants(e.target.checked)} />
                <span className="switch__track" />
                Talles o colores
              </label>
            </div>

            {!form.hasVar ? (
              <div className="form-grid">
                <Field label="Unidades">
                  <input type="number" min="0" step="1" inputMode="numeric" value={single.stock} onChange={(e) => setVariant(single.id, 'stock', e.target.value)} />
                </Field>
                <Field label="Avisarme cuando queden">
                  <input type="number" min="0" step="1" inputMode="numeric" value={single.min} onChange={(e) => setVariant(single.id, 'min', e.target.value)} />
                </Field>
              </div>
            ) : (
              <>
                <div className="gen">
                  <Field label="Talles" hint="Separados por coma">
                    <input value={form.sizesText} onChange={set('sizesText')} placeholder="S, M, L, XL" />
                  </Field>
                  <Field label="Colores" hint="Separados por coma">
                    <input value={form.colorsText} onChange={set('colorsText')} placeholder="Negro, Blanco" />
                  </Field>
                  <Button icon="refresh" onClick={generate} className="gen__btn">
                    Armar
                  </Button>
                </div>

                {form.variants.length > 0 && (
                  <div className="vtable">
                    <div className="vtable__head">
                      <span>Variante</span>
                      <span>Unidades</span>
                      <span>Aviso en</span>
                      <span />
                    </div>
                    {form.variants.map((v) => (
                      <div key={v.id} className="vtable__row">
                        <span className="vlabel">
                          {colorHex(v.color) && <i className="cdot" style={{ background: colorHex(v.color) }} />}
                          {variantLabel(v)}
                        </span>
                        <input type="number" min="0" inputMode="numeric" value={v.stock} onChange={(e) => setVariant(v.id, 'stock', e.target.value)} aria-label={`Unidades ${variantLabel(v)}`} />
                        <input type="number" min="0" inputMode="numeric" value={v.min} onChange={(e) => setVariant(v.id, 'min', e.target.value)} aria-label={`Mínimo ${variantLabel(v)}`} />
                        <IconButton icon="x" label="Quitar" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((x) => x.id !== v.id) }))} />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {errors.variants && <p className="field__error">{errors.variants}</p>}
          </section>

          <section className="pform__section">
            <div className="pform__head">
              <div>
                <h3>Proveedor</h3>
                <p>Para mandarle el pedido por WhatsApp cuando se termine. Es opcional.</p>
              </div>
            </div>
            <div className="form-grid">
              <Field label="Nombre">
                <input value={form.supplierName} onChange={set('supplierName')} list="sup-list" placeholder="Ej: Textil Norte" />
                <datalist id="sup-list">
                  {suppliers.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label="WhatsApp" hint="Con código de país, ej: 549381...">
                <input value={form.supplierPhone} onChange={set('supplierPhone')} inputMode="tel" placeholder="5493815550101" />
              </Field>
            </div>
          </section>
        </form>
      </Modal>

      <Confirm open={askDelete} title="¿Eliminar producto?" confirmLabel="Eliminar" danger onClose={() => setAskDelete(false)} onConfirm={remove}>
        Vas a eliminar <strong>{product?.name}</strong>. Las ventas que ya hiciste quedan registradas.
      </Confirm>
    </>
  );
}
