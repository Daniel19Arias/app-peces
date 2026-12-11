import { Platform } from 'react-native';
import { MAX_AVISOS, proximosAvisos, tipoInfo } from './logic';
import type { Recordatorio } from './logic';
import { txAhora } from './i18n/strings';

/**
 * Avisos locales con expo-notifications (funcionan en Expo Go, sin servidor).
 * Todo va dentro de try/catch: si algo falla (web, permisos denegados…) la app sigue y se avisa en pantalla.
 */
type Mod = typeof import('expo-notifications');
let mod: Mod | null | undefined;

function cargar(): Mod | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === 'web') { mod = null; return mod; }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-notifications') as Mod;
    mod.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
  } catch {
    mod = null;
  }
  return mod;
}

export type EstadoAvisos = 'si' | 'no-permiso' | 'no-disponible';

const CANAL = 'cuidados';
async function preparaCanal(N: Mod) {
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync(CANAL, { name: txAhora('Cuidados del acuario'), importance: N.AndroidImportance.DEFAULT });
  }
}

/** ¿Podemos avisar? Si `pedir`, pide permiso al usuario. */
export async function estadoAvisos(pedir = false): Promise<EstadoAvisos> {
  const N = cargar();
  if (!N) return 'no-disponible';
  try {
    await preparaCanal(N);
    let p = await N.getPermissionsAsync();
    if (!p.granted && pedir && p.canAskAgain) p = await N.requestPermissionsAsync();
    return p.granted ? 'si' : 'no-permiso';
  } catch {
    return 'no-disponible';
  }
}

const idAviso = (r: Recordatorio, i: number) => `rec-${r.id}-${i}`;

export async function cancelar(r: Recordatorio): Promise<void> {
  const N = cargar();
  if (!N) return;
  for (let i = 0; i < MAX_AVISOS; i++) {
    try { await N.cancelScheduledNotificationAsync(idAviso(r, i)); } catch { /* nada que cancelar */ }
  }
}

/** (Re)programa los próximos avisos de un recordatorio. Devuelve cuántos quedaron programados. */
export async function programar(r: Recordatorio, acuario: string, ahora = Date.now()): Promise<number> {
  const N = cargar();
  if (!N) return 0;
  await cancelar(r);
  if (!r.activo) return 0;
  if ((await estadoAvisos(false)) !== 'si') return 0;
  const info = tipoInfo(r.tipo);
  let n = 0;
  for (const [i, t] of proximosAvisos(r, ahora).entries()) {
    try {
      await N.scheduleNotificationAsync({
        identifier: idAviso(r, i),
        content: { title: `${info.emoji} ${txAhora(r.titulo)}`, body: `${acuario}: ${txAhora(info.texto)}`, sound: true },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(t), channelId: CANAL },
      });
      n++;
    } catch { /* se ignora un aviso que falle */ }
  }
  return n;
}

/** Aviso de prueba a los 5 segundos para comprobar que suena en este móvil. */
export async function avisoDePrueba(): Promise<boolean> {
  const N = cargar();
  if (!N || (await estadoAvisos(false)) !== 'si') return false;
  try {
    await N.scheduleNotificationAsync({
      content: { title: txAhora('🐠 ¡Funciona!'), body: txAhora('Así te avisará la app de los cuidados de tu acuario.'), sound: true },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CANAL },
    });
    return true;
  } catch {
    return false;
  }
}
