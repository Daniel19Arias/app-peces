import { Platform } from 'react-native';

/** Háptica con expo-haptics. Nunca lanza: en web o sin vibrador simplemente no hace nada. */
type Mod = typeof import('expo-haptics');
let mod: Mod | null | undefined;

function cargar(): Mod | null {
  if (mod !== undefined) return mod;
  if (Platform.OS === 'web') { mod = null; return mod; }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-haptics') as Mod;
  } catch {
    mod = null;
  }
  return mod;
}

const seguro = (f: (H: Mod) => Promise<void>) => {
  const H = cargar();
  if (H) f(H).catch(() => {});
};

/** Toque suave: pulsaciones de botones importantes. */
export const toque = () => seguro((H) => H.impactAsync(H.ImpactFeedbackStyle.Light));
/** Tarea hecha / medición guardada. */
export const exito = () => seguro((H) => H.notificationAsync(H.NotificationFeedbackType.Success));
/** Aviso o incompatibilidad. */
export const aviso = () => seguro((H) => H.notificationAsync(H.NotificationFeedbackType.Warning));
