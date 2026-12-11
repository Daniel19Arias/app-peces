import { useMemo, useState } from 'react';
import { checkTank } from '../logic';
import type { Species, Tank, TankFish, TipoAgua } from '../types';

/** Estado compartido del acuario del usuario (lo usan las tres pestañas). */
export function useTankState() {
  const [tipo, setTipoState] = useState<TipoAgua>('dulce');
  const [litros, setLitros] = useState(60);
  const [temperatura, setTemperatura] = useState(25);
  const [ph, setPh] = useState(7);
  const [gh, setGh] = useState(8);
  const [peces, setPeces] = useState<TankFish[]>([]);

  const tank: Tank = { litros, agua: { temperatura, ph, gh }, peces };
  const informe = useMemo(() => checkTank(tank), [litros, temperatura, ph, gh, peces]);

  /** Cambiar entre dulce y marino reinicia valores típicos y vacía los peces (no se pueden mezclar). */
  const setTipo = (t: TipoAgua) => {
    if (t === tipo) return;
    setTipoState(t);
    setPeces([]);
    setTemperatura(t === 'marina' ? 25 : 25);
    setPh(t === 'marina' ? 8.2 : 7);
    setGh(t === 'marina' ? 10 : 8);
    setLitros(t === 'marina' ? 200 : 60);
  };

  return {
    tipo, setTipo, litros, setLitros, temperatura, setTemperatura, ph, setPh, gh, setGh,
    peces, setPeces, tank, informe,
    anadir: (s: Species) => setPeces((p) => (p.some((x) => x.speciesId === s.id) ? p : [...p, { speciesId: s.id, cantidad: s.grupoMinimo }])),
  };
}

export type TankState = ReturnType<typeof useTankState>;
