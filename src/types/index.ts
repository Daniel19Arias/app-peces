/** Rango [mínimo, máximo] (ambos inclusive). */
export type Range = readonly [min: number, max: number];

export type Temperament = 'pacifico' | 'semiagresivo' | 'agresivo';

export type Confidence = 'alta' | 'media';

export type TipoAgua = 'dulce' | 'marina';
/** Zona del acuario donde suele nadar el pez. */
export type Nivel = 'superficie' | 'medio' | 'fondo' | 'todos';
export type Dieta = 'omnivoro' | 'herbivoro' | 'carnivoro' | 'insectivoro';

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
  /** Agua dulce (por defecto) o marina. En marinas el GH no aplica (rango amplio). */
  agua?: TipoAgua;
  /** Zona del acuario en la que suele nadar. */
  nivel?: Nivel;
  dieta?: Dieta;
  /** `true` solo si alguien ha contrastado la ficha con una fuente fiable. Por defecto: sin verificar. */
  verificado?: boolean;
  /** URL de la fuente con la que se contrastó la ficha (solo si `verificado`). */
  fuente?: string;
  /** URL donde se contrastó SOLO la talla máxima (ficha aún sin verificar en el resto). */
  tallaFuente?: string;
  /** Fecha (AAAA-MM-DD) del contraste con la fuente. */
  fechaVerificacion?: string;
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

export type Luz = 'baja' | 'media' | 'alta';
export type Crecimiento = 'lento' | 'medio' | 'rapido';
export type Posicion = 'primer plano' | 'medio' | 'fondo' | 'flotante' | 'epifita';
export type Dificultad = 'facil' | 'media' | 'dificil';

export interface Plant {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  temperatura: Range;
  ph: Range;
  gh: Range;
  luz: Luz;
  crecimiento: Crecimiento;
  posicion: Posicion;
  dificultad: Dificultad;
  /** Altura adulta aproximada en cm. */
  alturaCm: number;
  /** Necesita CO₂ añadido para prosperar. */
  co2: boolean;
  notas: string;
  confianza: Confidence;
  revisar?: string;
  verificado?: boolean;
}
