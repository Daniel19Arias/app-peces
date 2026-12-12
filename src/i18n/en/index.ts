import { REVISAR_EN } from './fichas';
import { DIAGNOSTICO_EN } from './diagnostico';
import { DIAGNOSTICO_FOTO_EN } from './diagnostico_foto';
import { AYUDA_EN } from './ayuda';
import { LOGICA_EN } from './logica';
import { PANTALLAS1_EN } from './pantallas1';
import { PANTALLAS2_EN } from './pantallas2';
import { CONSEJOS_EN } from './consejos';
import { MODERACION_EN } from './moderacion';

/** Diccionario completo español → inglés (la frase en español es la clave). */
export const EN_TEXTOS: Record<string, string> = {
  ...REVISAR_EN,
  ...DIAGNOSTICO_EN,
  ...DIAGNOSTICO_FOTO_EN,
  ...AYUDA_EN,
  ...LOGICA_EN,
  ...PANTALLAS1_EN,
  ...PANTALLAS2_EN,
  ...CONSEJOS_EN,
  ...MODERACION_EN,
};
