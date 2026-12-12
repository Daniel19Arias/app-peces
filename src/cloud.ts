import AsyncStorage from '@react-native-async-storage/async-storage';
import { fusiona, esVacio, leerGuardado } from './logic';
import type { Copia, Saved, SesionNube } from './logic';
import { setSesionNube } from './sesionNube';
import { txAhora } from './i18n/strings';

const URL_BASE = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const CLAVE = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const K_SESION = 'app-peces:sesion:v1';
const K_META = 'app-peces:sync:v1';
const K_ALIAS = 'app-peces:alias:v1';

/** Alias público en la comunidad (nunca el correo). */
export async function leerAlias(): Promise<string> {
  try { return ((await AsyncStorage.getItem(K_ALIAS)) || '').slice(0, 40); } catch { return ''; }
}
export async function guardarAlias(a: string) {
  try { await AsyncStorage.setItem(K_ALIAS, a.trim().slice(0, 40)); } catch { /* sin disco */ }
}

export const nubeConfigurada = () => Boolean(URL_BASE && CLAVE);

export interface Sesion { access: string; refresh: string; expira: number; userId: string; email: string }
/** modificado: última edición local; sincronizado: valor de `modificado` de la nube la última vez que coincidimos. */
export interface Meta { modificado: number; sincronizado: number }

export async function leerMeta(): Promise<Meta> {
  try {
    const j = JSON.parse((await AsyncStorage.getItem(K_META)) || '{}');
    return { modificado: Number(j.modificado) || 0, sincronizado: Number(j.sincronizado) || 0 };
  } catch { return { modificado: 0, sincronizado: 0 }; }
}
export async function guardarMeta(m: Meta) { try { await AsyncStorage.setItem(K_META, JSON.stringify(m)); } catch { /* sin disco */ } }

export async function leerSesion(): Promise<Sesion | null> {
  try { const r = await AsyncStorage.getItem(K_SESION); return r ? JSON.parse(r) : null; } catch { return null; }
}
async function guardarSesion(s: Sesion | null) {
  try { s ? await AsyncStorage.setItem(K_SESION, JSON.stringify(s)) : await AsyncStorage.removeItem(K_SESION); } catch { /* ignorar */ }
}

class SinRed extends Error {}
async function http(path: string, init: RequestInit & { token?: string } = {}) {
  try {
    const { token, ...rest } = init;
    return await fetch(URL_BASE + path, {
      ...rest,
      headers: { apikey: CLAVE, 'content-type': 'application/json', authorization: `Bearer ${token || CLAVE}`, ...(rest.headers || {}) },
    });
  } catch { throw new SinRed(txAhora('sin conexión')); }
}

function aSesion(j: any): Sesion {
  return { access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60_000, userId: j.user?.id, email: j.user?.email };
}

function mensaje(j: any): string {
  const m = String(j?.msg || j?.error_description || j?.message || '');
  if (/invalid login/i.test(m)) return txAhora('Correo o contraseña incorrectos.');
  if (/already registered/i.test(m)) return txAhora('Ese correo ya tiene cuenta. Pulsa «Entrar».');
  if (/password/i.test(m)) return txAhora('La contraseña es demasiado corta (mínimo 6 caracteres).');
  return m || txAhora('No se pudo completar. Inténtalo de nuevo.');
}

export async function entrar(email: string, pass: string, crear: boolean): Promise<{ ok: true; sesion: Sesion } | { ok: false; error: string }> {
  if (!nubeConfigurada()) return { ok: false, error: txAhora('La nube aún no está configurada en esta versión de la app.') };
  try {
    const r = await http(crear ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email.trim(), password: pass }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: mensaje(j) };
    if (!j.access_token) return { ok: false, error: txAhora('Te he enviado un correo: confírmalo y luego pulsa «Entrar».') };
    const sesion = aSesion(j);
    await guardarSesion(sesion);
    return { ok: true, sesion };
  } catch { return { ok: false, error: txAhora('Sin conexión. Necesitas internet para entrar la primera vez.') }; }
}

/**
 * Borra la cuenta y todos sus datos en la nube (copia, acuarios compartidos, likes, denuncias y bloqueos)
 * llamando a la función SQL `delete_my_account` (supabase/cuenta_y_moderacion.sql). No toca los datos del móvil.
 */
export async function borrarCuenta(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const s = await sesionValida();
    if (!s) return { ok: false, error: txAhora('Tu sesión ha caducado. Entra de nuevo para borrar la cuenta.') };
    const r = await http('/rest/v1/rpc/delete_my_account', { method: 'POST', token: s.access, body: '{}' });
    if (!r.ok) return { ok: false, error: txAhora('No se pudo borrar la cuenta. Inténtalo de nuevo.') };
    await guardarSesion(null);
    await guardarMeta({ modificado: 0, sincronizado: 0 });
    setSesionNube(null);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof SinRed ? txAhora('Sin conexión. Necesitas internet para borrar la cuenta.') : txAhora('No se pudo borrar la cuenta. Inténtalo de nuevo.') };
  }
}

export async function salir() { await guardarSesion(null); setSesionNube(null); }

async function sesionValida(): Promise<Sesion | null> {
  const s = await leerSesion();
  if (!s) return null;
  if (s.expira > Date.now()) return s;
  const r = await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) });
  if (!r.ok) { if (r.status >= 400 && r.status < 500) await guardarSesion(null); return null; }
  const j = await r.json().catch(() => null);
  if (!j?.access_token) return null;
  const n = aSesion(j);
  await guardarSesion(n);
  return n;
}

async function bajar(s: Sesion): Promise<Copia | null> {
  const r = await http(`/rest/v1/copias?user_id=eq.${s.userId}&select=datos,modificado`, { token: s.access });
  if (!r.ok) throw new Error('lectura');
  const [fila] = await r.json();
  if (!fila) return null;
  const saved = leerGuardado(JSON.stringify(fila.datos));
  return saved ? { saved, modificado: Number(fila.modificado) } : null;
}

async function subir(s: Sesion, c: Copia) {
  const r = await http('/rest/v1/copias?on_conflict=user_id', {
    method: 'POST', token: s.access,
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: s.userId, datos: c.saved, modificado: c.modificado, actualizado: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error('escritura');
}

export type ResultadoSync =
  | { estado: 'sin-sesion' | 'sin-red' | 'error' | 'al-dia' | 'subido' }
  | { estado: 'actualizado'; saved: Saved; modificado: number };

/**
 * Sincroniza con la nube. Offline-first: la app siempre usa lo local; esto solo se llama
 * cuando hay algo que subir o al volver a abrir la app. Si falla por red, no pasa nada: se reintenta luego.
 */
export async function sincroniza(local: Saved): Promise<ResultadoSync> {
  if (!nubeConfigurada()) return { estado: 'sin-sesion' };
  try {
    const s = await sesionValida();
    if (!s) return { estado: 'sin-sesion' };
    const meta = await leerMeta();
    const remota = await bajar(s);
    const miCopia: Copia = { saved: local, modificado: meta.modificado || Date.now() };
    const sucioLocal = meta.modificado > meta.sincronizado;
    if (!remota) {
      if (esVacio(local)) return { estado: 'al-dia' };
      await subir(s, miCopia);
      await guardarMeta({ modificado: miCopia.modificado, sincronizado: miCopia.modificado });
      return { estado: 'subido' };
    }
    const nubeCambio = remota.modificado > meta.sincronizado;
    if (!nubeCambio && !sucioLocal) return { estado: 'al-dia' };
    if (!nubeCambio) {
      await subir(s, miCopia);
      await guardarMeta({ modificado: miCopia.modificado, sincronizado: miCopia.modificado });
      return { estado: 'subido' };
    }
    // Hay cambios en la nube. Si el móvil está sin tocar (o vacío) se coge la nube; si no, se fusiona.
    const final = !sucioLocal || esVacio(local) ? remota : fusiona(miCopia, remota);
    const mod = Math.max(final.modificado, remota.modificado);
    if (sucioLocal && !esVacio(local)) await subir(s, { saved: final.saved, modificado: mod });
    await guardarMeta({ modificado: mod, sincronizado: mod });
    return { estado: 'actualizado', saved: final.saved, modificado: mod };
  } catch (e) {
    return { estado: e instanceof SinRed ? 'sin-red' : 'error' };
  }
}

/** Sesión para la comunidad (renueva el token si hace falta). `null` sin nube o sin sesión. */
export async function sesionParaComunidad(): Promise<SesionNube | null> {
  if (!nubeConfigurada()) return null;
  try {
    const s = await sesionValida();
    return s ? { url: URL_BASE, anonKey: CLAVE, token: s.access, userId: s.userId, nombre: (await leerAlias()) || txAhora('Anónimo') } : null;
  } catch { return null; } // sin red o respuesta rara: se trata como «sin sesión»
}
