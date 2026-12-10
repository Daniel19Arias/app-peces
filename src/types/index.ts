/** Rango [mínimo, máximo] (ambos inclusive). */
export type Range = readonly [min: number, max: number];

export type Temperament = 'pacifico' | 'semiagresivo' | 'agresivo';

export type Confidence = 'alta' | 'media';

export interface Species {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  /** Temperatura del agua en °C. */
  temperatura: Range;
  /** pH. */
  ph: Range;
  /** Dureza general en °dGH. */
  gh: Range;
  /** Talla adulta aproximada en cm (ejemplares comunes en acuario). */
  tallaAdultaCm: number;
  temperamento: Temperament;
  /** Número mínimo recomendado de ejemplares de la especie. */
  grupoMinimo: number;
  /** Volumen mínimo recomendado del acuario en litros (para el grupo mínimo). */
  litrosMinimos: number;
  /** Se come peces pequeños (boca grande / depredador). */
  depredador?: boolean;
  /** Muerde aletas de otros peces. */
  muerdeAletas?: boolean;
  /** Tiene aletas largas y es vulnerable a los mordedores. */
  aletasLargas?: boolean;
  /** Dos ejemplares (sobre todo machos) de la misma especie se pelean: máximo uno por acuario. */
  solitario?: boolean;
  /** Territorial: puede pelear con congéneres si no hay espacio/escondites. */
  territorial?: boolean;
  /** Notas de compatibilidad y cuidado (español). */
  notas: string;
  /** 'media' = algunos valores varían según la fuente; revisar. */
  confianza: Confidence;
  /** Qué valor concreto es dudoso (solo si confianza = 'media'). */
  revisar?: string;
}

export type Severity = 'compatible' | 'aviso' | 'incompatible';

export interface Issue {
  severity: Exclude<Severity, 'compatible'>;
  code: string;
  message: string;
}

export interface WaterParams {
  temperatura: number;
  ph: number;
  gh: number;
}

export interface TankFish {
  speciesId: string;
  cantidad: number;
}

export interface Tank {
  litros: number;
  agua: WaterParams;
  peces: TankFish[];
}
