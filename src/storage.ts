import AsyncStorage from '@react-native-async-storage/async-storage';
import { leerAjustes, AJUSTES_POR_DEFECTO } from './logic/accesibilidad';
import type { AjustesAcc } from './logic/accesibilidad';
import { leerGuardado, serializar } from './logic';
import type { Saved } from './logic';

const KEY = 'app-peces:acuarios:v1';

export async function cargar(): Promise<Saved | null> {
  try {
    return leerGuardado(await AsyncStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export async function guardar(s: Saved): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, serializar(s));
    // Marca que hay cambios pendientes de subir a la nube (ver cloud.ts).
    const m = JSON.parse((await AsyncStorage.getItem('app-peces:sync:v1')) || '{}');
    await AsyncStorage.setItem('app-peces:sync:v1', JSON.stringify({ sincronizado: Number(m.sincronizado) || 0, modificado: Date.now() }));
  } catch {
    /* si falla el guardado, la app sigue funcionando en memoria */
  }
}

const KEY_ONBOARDING = 'app-peces:onboarding:v1';

/** true si ya se vio el onboarding. Si falla la lectura se da por visto, para no molestar. */
export async function onboardingVisto(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY_ONBOARDING)) === '1';
  } catch {
    return true;
  }
}

export async function marcarOnboardingVisto(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_ONBOARDING, '1');
  } catch {
    /* sin guardado, se volverá a mostrar la próxima vez */
  }
}

// Las imágenes del álbum se guardan una a una (como data URI) para no engordar el JSON de los acuarios.
const KEY_FOTO = 'app-peces:foto:';
/** Máximo de caracteres de un data URI (Android limita el tamaño de cada valor de AsyncStorage). */
export const MAX_FOTO_CHARS = 1_500_000;

export async function guardarFoto(id: string, dataUri: string): Promise<boolean> {
  if (dataUri.length > MAX_FOTO_CHARS) return false;
  try {
    await AsyncStorage.setItem(KEY_FOTO + id, dataUri);
    return true;
  } catch {
    return false;
  }
}

export async function cargarFoto(id: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY_FOTO + id);
  } catch {
    return null;
  }
}

export async function borrarFoto(id: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY_FOTO + id);
  } catch {
    /* nada que borrar */
  }
}

/** Lee varias imágenes del álbum (para la copia de seguridad). Las que falten se omiten. */
export async function cargarFotos(ids: readonly string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const pares = await AsyncStorage.multiGet(ids.map((id) => KEY_FOTO + id));
    for (const [k, v] of pares) if (v) out[k.slice(KEY_FOTO.length)] = v;
  } catch {
    /* se exporta lo que se haya podido leer */
  }
  return out;
}

const KEY_ACC = 'app-peces:accesibilidad:v1';

/** Ajustes de tema y tamaño de letra. Si falla la lectura, valores por defecto. */
export async function cargarAjustesAcc(): Promise<AjustesAcc> {
  try {
    return leerAjustes(await AsyncStorage.getItem(KEY_ACC));
  } catch {
    return AJUSTES_POR_DEFECTO;
  }
}

export async function guardarAjustesAcc(a: AjustesAcc): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_ACC, JSON.stringify(a));
  } catch {
    /* sin guardado, se usarán los de por defecto la próxima vez */
  }
}
