import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { IDIOMAS, getIdiomaActual, idiomaDesdeLocale, setIdiomaActual, traduce, tx as txLang, type Clave, type Idioma } from './strings';

export type { Clave, Idioma } from './strings';
export { nombreEn, nom, notasDe, revisarDe } from './datos';
export { tx, T } from './strings';

const KEY_IDIOMA = 'peces.idioma.v1';

/** Idioma del sistema (Hermes, web e iOS/Android exponen Intl). Si falla, español. */
export function idiomaDelSistema(): Idioma {
  try {
    return idiomaDesdeLocale(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return 'es';
  }
}

type Vars = Record<string, string | number>;
interface Ctx { lang: Idioma; tx: (es: string, vars?: Vars) => string; t: (c: Clave, vars?: Record<string, string | number>) => string; setLang: (l: Idioma) => void }
const I18nCtx = createContext<Ctx>({ lang: 'es', tx: (e, v) => txLang('es', e, v), t: (c, v) => traduce('es', c, v), setLang: () => {} });

/** Detecta el idioma del sistema; la elección manual del usuario (botón ES/EN) se recuerda y gana. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Idioma>(idiomaDelSistema);
  useEffect(() => {
    AsyncStorage.getItem(KEY_IDIOMA).then((v) => { if (v && (IDIOMAS as readonly string[]).includes(v)) setLangState(v as Idioma); }).catch(() => {});
  }, []);
  const setLang = useCallback((l: Idioma) => { setLangState(l); AsyncStorage.setItem(KEY_IDIOMA, l).catch(() => {}); }, []);
  setIdiomaActual(lang); // antes de pintar a los hijos, para que también lo vea la lógica fuera de React
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (c, v) => traduce(lang, c, v), tx: (e, v) => txLang(lang, e, v) }), [lang, setLang]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);

export { txAhora, getIdiomaActual, localeActual } from './strings';
