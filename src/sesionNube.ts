import { useEffect, useState } from 'react';
import type { SesionNube } from './logic';

/**
 * Sesión de la cuenta en la nube. La app funciona sin ella: mientras sea `null`
 * la comunidad no aparece. El inicio de sesión en la nube (PR de cuenta/Supabase)
 * llama a `setSesionNube` al entrar y con `null` al salir.
 */
let actual: SesionNube | null = null;
const oyentes = new Set<(s: SesionNube | null) => void>();

export const getSesionNube = () => actual;
export function setSesionNube(s: SesionNube | null) {
  actual = s;
  oyentes.forEach((f) => f(s));
}

export function useSesionNube(): SesionNube | null {
  const [s, setS] = useState(actual);
  useEffect(() => { oyentes.add(setS); setS(actual); return () => { oyentes.delete(setS); }; }, []);
  return s;
}
