import type { Aquarium, Saved } from './aquariums';

/** Copia en la nube: lo guardado + cuándo se modificó por última vez (ms). */
export interface Copia { saved: Saved; modificado: number }

/**
 * Une la copia del móvil con la de la nube sin perder nada: todos los acuarios de ambas,
 * y en un acuario que está en las dos se juntan los registros del diario (por id) y el resto
 * de datos viene de la copia más reciente.
 */
export function fusiona(local: Copia, nube: Copia): Copia {
  const [nuevo, viejo] = local.modificado >= nube.modificado ? [local, nube] : [nube, local];
  const porId = new Map(viejo.saved.acuarios.map((a) => [a.id, a]));
  const acuarios: Aquarium[] = nuevo.saved.acuarios.map((a) => {
    const o = porId.get(a.id);
    porId.delete(a.id);
    if (!o) return a;
    const ids = new Set(a.registros.map((r) => r.id));
    return { ...a, registros: [...a.registros, ...o.registros.filter((r) => !ids.has(r.id))].sort((x, y) => x.fecha - y.fecha) };
  });
  acuarios.push(...porId.values());
  const activoId = acuarios.some((a) => a.id === nuevo.saved.activoId) ? nuevo.saved.activoId : acuarios[0].id;
  return { saved: { version: 1, activoId, acuarios }, modificado: Math.max(local.modificado, nube.modificado) };
}

/** true si el acuario es el de estreno (sin nada que perder). */
export const esVacio = (s: Saved): boolean =>
  s.acuarios.every((a) => !a.peces.length && !a.plantas.length && !a.registros.length && !a.recordatorios.length);
