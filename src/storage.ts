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
  } catch {
    /* si falla el guardado, la app sigue funcionando en memoria */
  }
}
