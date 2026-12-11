import { nuevoId } from './diary';
import { localeActual, txAhora } from '../i18n/strings';

export type ListaCompra = 'deseo' | 'compra';

export interface ItemCompra {
  id: string;
  nombre: string;
  /** Precio por unidad estimado (€). */
  precio: number;
  cantidad: number;
  lista: ListaCompra;
  comprado: boolean;
}

export const MAX_ITEMS = 200;

export function crearItem(nombre: string, precio: number, cantidad = 1, lista: ListaCompra = 'deseo'): ItemCompra {
  return {
    id: nuevoId(),
    nombre: nombre.trim().slice(0, 60) || txAhora('Sin nombre'),
    precio: Number.isFinite(precio) ? Math.min(100_000, Math.max(0, Math.round(precio * 100) / 100)) : 0,
    cantidad: Math.min(999, Math.max(1, Math.round(cantidad) || 1)),
    lista, comprado: false,
  };
}

/** Convierte «12,5», «12.50 €» o «1.234,56» en número. Devuelve 0 si no se entiende. */
export function parsePrecio(txt: string): number {
  let t = txt.replace(/[^\d.,]/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); // coma decimal (es-ES)
  else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}

export const subtotal = (i: ItemCompra) => Math.round(i.precio * i.cantidad * 100) / 100;

/** Coste total estimado de lo que falta por comprar en una lista. */
export function totalLista(items: readonly ItemCompra[], lista: ListaCompra): number {
  return Math.round(items.filter((i) => i.lista === lista && !i.comprado).reduce((a, i) => a + subtotal(i), 0) * 100) / 100;
}

/** Lo ya comprado (en cualquier lista). */
export function totalComprado(items: readonly ItemCompra[]): number {
  return Math.round(items.filter((i) => i.comprado).reduce((a, i) => a + subtotal(i), 0) * 100) / 100;
}

/** Pasa un deseo a la lista de compra (o al revés). */
export const moverItem = (i: ItemCompra): ItemCompra => ({ ...i, lista: i.lista === 'deseo' ? 'compra' : 'deseo' });

export const formatoEuro = (n: number) => `${n.toLocaleString(localeActual(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export function limpiaCompras(x: unknown): ItemCompra[] {
  if (!Array.isArray(x)) return [];
  const out: ItemCompra[] = [];
  for (const i of x as any[]) {
    if (!i || typeof i.id !== 'string') continue;
    const base = crearItem(typeof i.nombre === 'string' ? i.nombre : '', typeof i.precio === 'number' ? i.precio : 0, typeof i.cantidad === 'number' ? i.cantidad : 1, i.lista === 'compra' ? 'compra' : 'deseo');
    out.push({ ...base, id: i.id, comprado: i.comprado === true });
  }
  return out.slice(0, MAX_ITEMS);
}
