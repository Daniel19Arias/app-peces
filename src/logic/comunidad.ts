import { getPlant } from '../data/plants';
import { getSpecies } from '../data/species';
import type { TankFish, TipoAgua } from '../types';
import { nuevoId } from './diary';
import { crearAcuario } from './aquariums';
import type { Aquarium } from './aquariums';
import { clamp01 } from './mapa';
import type { Colocado } from './mapa';
import { txAhora } from '../i18n/strings';

/** Lo que se publica de un acuario: solo la configuración. Nunca diario, fotos ni recordatorios. */
export interface AcuarioCompartido {
  nombre: string;
  tipo: TipoAgua;
  litros: number;
  temperatura: number;
  ph: number;
  gh: number;
  peces: TankFish[];
  plantas: string[];
  mapa: Colocado[];
}

/** Una fila de la comunidad tal como la devuelve el servidor. */
export interface PublicacionComunidad {
  id: string;
  owner: string;
  autor: string;
  acuario: AcuarioCompartido;
  likes: number;
  fecha: string;
}

/** Sesión de la cuenta en la nube. Mientras sea `null`, la comunidad no se muestra. */
export interface SesionNube {
  url: string;
  anonKey: string;
  token: string;
  userId: string;
  nombre?: string;
}

export function aCompartido(a: Aquarium): AcuarioCompartido {
  return {
    nombre: a.nombre, tipo: a.tipo, litros: a.litros, temperatura: a.temperatura, ph: a.ph, gh: a.gh,
    peces: a.peces.map((p) => ({ speciesId: p.speciesId, cantidad: p.cantidad })),
    plantas: [...a.plantas],
    mapa: a.mapa.map((c) => ({ id: c.id, tipo: c.tipo, ref: c.ref, x: c.x, y: c.y })),
  };
}

const num = (v: unknown, def: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);

/** Valida lo recibido de la red (no te fíes del servidor): descarta especies y plantas desconocidas. */
export function validaCompartido(raw: unknown): AcuarioCompartido | null {
  const x = raw as any;
  if (!x || typeof x !== 'object' || typeof x.nombre !== 'string' || !x.nombre.trim()) return null;
  const tipo: TipoAgua = x.tipo === 'marina' ? 'marina' : 'dulce';
  const peces = (Array.isArray(x.peces) ? x.peces : [])
    .filter((p: any) => p && typeof p.speciesId === 'string' && (getSpecies(p.speciesId)?.agua ?? 'dulce') === tipo && !!getSpecies(p.speciesId))
    .map((p: any) => ({ speciesId: p.speciesId as string, cantidad: Math.round(num(p.cantidad, 1, 1, 50)) }));
  const plantas = (Array.isArray(x.plantas) && tipo === 'dulce' ? x.plantas : []).filter((p: unknown): p is string => typeof p === 'string' && !!getPlant(p));
  const mapa = (Array.isArray(x.mapa) ? x.mapa : [])
    .filter((c: any) => c && (c.tipo === 'pez' || c.tipo === 'planta') && typeof c.ref === 'string'
      && (c.tipo === 'pez' ? peces.some((p: TankFish) => p.speciesId === c.ref) : plantas.includes(c.ref)))
    .map((c: any) => ({ id: `${c.tipo}:${c.ref}`, tipo: c.tipo, ref: c.ref, x: clamp01(num(c.x, 0.5, 0, 1)), y: clamp01(num(c.y, 0.5, 0, 1)) }));
  return {
    nombre: x.nombre.trim().slice(0, 60), tipo,
    litros: num(x.litros, 60, 1, 100000), temperatura: num(x.temperatura, 25, 0, 40), ph: num(x.ph, 7, 3, 10), gh: num(x.gh, 8, 0, 40),
    peces, plantas, mapa,
  };
}

/** Copia un acuario de la comunidad a los del usuario (id nuevo; sin diario ni fotos). */
export function importarCompartido(c: AcuarioCompartido, sufijo = txAhora(' (de la comunidad)')): Aquarium {
  const base = crearAcuario(`${c.nombre}${sufijo}`.slice(0, 70), c.tipo);
  return { ...base, id: nuevoId(), litros: c.litros, temperatura: c.temperatura, ph: c.ph, gh: c.gh, peces: c.peces, plantas: c.plantas, mapa: c.mapa };
}

/** Acceso al servidor de la comunidad (se puede sustituir en los tests). */
export interface ComunidadApi {
  listar(): Promise<PublicacionComunidad[]>;
  publicar(localId: string, a: AcuarioCompartido): Promise<void>;
  dejarDeCompartir(localId: string): Promise<void>;
  /** Ids de acuarios locales ya publicados por este usuario. */
  misPublicados(): Promise<string[]>;
  darLike(id: string): Promise<void>;
  quitarLike(id: string): Promise<void>;
  misLikes(): Promise<string[]>;
  /** Denuncia una publicación. El servidor la oculta para quien denuncia y, con varias denuncias, para todos. */
  denunciar(id: string, motivo: MotivoDenuncia, detalle?: string): Promise<void>;
  bloquear(userId: string): Promise<void>;
  desbloquear(userId: string): Promise<void>;
  misBloqueados(): Promise<string[]>;
}

export const MOTIVOS_DENUNCIA = ['ofensivo', 'spam', 'falso', 'otro'] as const;
export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number];

/** Quita lo de usuarios bloqueados (por si el servidor aún no lo filtra). Lo propio nunca se oculta. */
export function filtraBloqueados(lista: PublicacionComunidad[], bloqueados: string[], miId: string): PublicacionComunidad[] {
  const b = new Set(bloqueados);
  return lista.filter((p) => p.owner === miId || !b.has(p.owner));
}

type Fetch = (url: string, init?: RequestInit) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

/** Cliente de la comunidad sobre la API REST de Supabase (sin librerías extra). */
export function crearApiSupabase(s: SesionNube, f: Fetch = fetch as unknown as Fetch): ComunidadApi {
  const base = `${s.url.replace(/\/+$/, '')}/rest/v1`;
  const cab = (extra: Record<string, string> = {}) => ({ apikey: s.anonKey, Authorization: `Bearer ${s.token}`, 'Content-Type': 'application/json', ...extra });
  const llama = async (ruta: string, init: RequestInit = {}) => {
    const r = await f(`${base}/${ruta}`, { ...init, headers: cab(init.headers as Record<string, string>) });
    if (!r.ok) throw new Error(`Comunidad: error ${r.status}`);
    return r;
  };
  const uid = encodeURIComponent(s.userId);
  return {
    async listar() {
      const r = await llama('shared_tanks?select=id,owner,owner_name,data,likes_count,created_at&order=created_at.desc&limit=30');
      const filas: any[] = await r.json();
      return filas.flatMap((x) => {
        const acuario = validaCompartido(x.data);
        return acuario && typeof x.id === 'string' ? [{ id: x.id, owner: String(x.owner), autor: String(x.owner_name ?? 'Anónimo'), acuario, likes: Number(x.likes_count) || 0, fecha: String(x.created_at ?? '') }] : [];
      });
    },
    async publicar(localId, a) {
      await llama('shared_tanks?on_conflict=owner,local_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ local_id: localId, nombre: a.nombre, owner_name: (s.nombre || 'Anónimo').slice(0, 40), data: a, updated_at: new Date().toISOString() }),
      });
    },
    async dejarDeCompartir(localId) { await llama(`shared_tanks?owner=eq.${uid}&local_id=eq.${encodeURIComponent(localId)}`, { method: 'DELETE' }); },
    async misPublicados() { return ((await (await llama(`shared_tanks?select=local_id&owner=eq.${uid}`)).json()) as any[]).map((x) => String(x.local_id)); },
    async darLike(id) { await llama('tank_likes', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ tank_id: id }) }); },
    async quitarLike(id) { await llama(`tank_likes?tank_id=eq.${encodeURIComponent(id)}&user_id=eq.${uid}`, { method: 'DELETE' }); },
    async denunciar(id, motivo, detalle) {
      if (!MOTIVOS_DENUNCIA.includes(motivo)) throw new Error('motivo no válido');
      await llama('reports', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ tank_id: id, reason: motivo, details: detalle?.trim().slice(0, 500) || null }) });
    },
    async bloquear(userId) {
      if (userId === s.userId) throw new Error('no puedes bloquearte');
      await llama('blocked_users', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ blocked: userId }) });
    },
    async desbloquear(userId) { await llama(`blocked_users?blocker=eq.${uid}&blocked=eq.${encodeURIComponent(userId)}`, { method: 'DELETE' }); },
    async misBloqueados() { return ((await (await llama(`blocked_users?select=blocked&blocker=eq.${uid}`)).json()) as any[]).map((x) => String(x.blocked)); },
    async misLikes() { return ((await (await llama(`tank_likes?select=tank_id&user_id=eq.${uid}`)).json()) as any[]).map((x) => String(x.tank_id)); },
  };
}
