import AsyncStorage from '@react-native-async-storage/async-storage';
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
