import type { Crecimiento, Dificultad, Luz, Plant, Posicion } from '../types';

/**
 * Plantas de acuario de agua dulce. SIN VERIFICAR: rangos orientativos habituales;
 * contrastar con fuentes especializadas (Tropica, Plantedtank wiki, Aquasabi) antes de comprar.
 */
const L: Record<string, Luz> = { b: 'baja', m: 'media', a: 'alta' };
const C: Record<string, Crecimiento> = { l: 'lento', m: 'medio', r: 'rapido' };
const P: Record<string, Posicion> = { p: 'primer plano', m: 'medio', f: 'fondo', w: 'flotante', e: 'epifita' };
const D: Record<string, Dificultad> = { f: 'facil', m: 'media', d: 'dificil' };

// [id, común, científico, tMin,tMax, phMin,phMax, ghMin,ghMax, luz, crec, posición, dificultad, alturaCm, co2(0/1), notas, revisar?]
type Row = readonly [string, string, string, number, number, number, number, number, number,
  string, string, string, string, number, 0 | 1, string, string?];

const ROWS: Row[] = [
  ['anubias', 'Anubias nana', 'Anubias barteri var. nana', 22, 28, 6.0, 7.5, 3, 15, 'b', 'l', 'e', 'f', 10, 0, 'Muy resistente; atar a roca o tronco, no enterrar el rizoma.'],
  ['helecho-java', 'Helecho de Java', 'Microsorum pteropus', 20, 28, 6.0, 7.5, 3, 15, 'b', 'l', 'e', 'f', 30, 0, 'Ideal para principiantes; los peces herbívoros no la comen.'],
  ['musgo-java', 'Musgo de Java', 'Taxiphyllum barbieri', 18, 28, 5.5, 8.0, 2, 20, 'b', 'm', 'e', 'f', 5, 0, 'Refugio para alevines y gambas.'],
  ['crypto-wendtii', 'Cryptocoryne wendtii', 'Cryptocoryne wendtii', 22, 28, 6.0, 7.5, 3, 15, 'b', 'l', 'm', 'f', 20, 0, 'Puede «derretirse» al cambiarla de acuario; paciencia.'],
  ['crypto-parva', 'Cryptocoryne parva', 'Cryptocoryne parva', 22, 28, 6.0, 7.5, 3, 12, 'm', 'l', 'p', 'm', 8, 0, 'Muy lenta, ideal para primer plano.'],
  ['vallisneria', 'Vallisneria', 'Vallisneria spiralis', 18, 28, 6.5, 8.0, 5, 20, 'm', 'r', 'f', 'f', 50, 0, 'Se propaga con estolones; perfecta para el fondo trasero.'],
  ['sagitaria', 'Sagitaria enana', 'Sagittaria subulata', 18, 28, 6.0, 8.0, 3, 20, 'm', 'm', 'p', 'f', 20, 0, 'Forma césped; tolera casi todo.'],
  ['espada-amazonas', 'Espada amazónica', 'Echinodorus bleheri', 20, 28, 6.0, 7.5, 3, 15, 'm', 'm', 'm', 'f', 45, 0, 'Planta grande de centro; necesita sustrato nutritivo.'],
  ['ceratofilo', 'Ceratófilo', 'Ceratophyllum demersum', 15, 28, 6.0, 8.0, 3, 20, 'm', 'r', 'f', 'f', 60, 0, 'Flota o se ancla; absorbe nutrientes y frena las algas.'],
  ['elodea', 'Elodea densa', 'Egeria densa', 15, 27, 6.0, 8.0, 3, 20, 'm', 'r', 'f', 'f', 60, 0, 'Crecimiento muy rápido; buena oxigenadora.'],
  ['cabomba', 'Cabomba', 'Cabomba caroliniana', 18, 26, 6.0, 7.5, 2, 12, 'a', 'r', 'f', 'm', 60, 1, 'Exigente con luz y agua limpia; delicada.', 'Es una de las plantas más difíciles de mantener a largo plazo según las fuentes.'],
  ['bacopa', 'Bacopa monnieri', 'Bacopa monnieri', 20, 28, 6.0, 8.0, 3, 20, 'm', 'm', 'm', 'f', 30, 0, 'Resistente y fácil de recortar.'],
  ['rotala-rotundifolia', 'Rotala rotundifolia', 'Rotala rotundifolia', 20, 30, 5.5, 7.5, 2, 12, 'a', 'r', 'f', 'm', 40, 1, 'Se vuelve rojiza con mucha luz.'],
  ['ludwigia', 'Ludwigia repens', 'Ludwigia repens', 18, 28, 6.0, 7.5, 2, 15, 'm', 'm', 'm', 'f', 40, 0, 'Resistente; hojas rojizas con buena luz.'],
  ['hygrophila', 'Hygrophila polysperma', 'Hygrophila polysperma', 18, 30, 6.0, 8.0, 3, 20, 'm', 'r', 'f', 'f', 50, 0, 'Muy resistente; ideal para principiantes.'],
  ['lechuga-agua', 'Lechuga de agua', 'Pistia stratiotes', 22, 30, 6.0, 7.5, 3, 15, 'a', 'r', 'w', 'f', 15, 0, 'Raíces largas, refugio para alevines; necesita aire libre sobre el agua.'],
  ['frogbit', 'Frogbit amazónico', 'Limnobium laevigatum', 18, 30, 6.0, 7.5, 3, 15, 'm', 'r', 'w', 'f', 5, 0, 'Sombrea el acuario; buena para bettas.'],
  ['salvinia', 'Salvinia', 'Salvinia minima', 18, 30, 6.0, 7.5, 3, 15, 'm', 'r', 'w', 'f', 3, 0, 'Se multiplica rápido; reduce nitratos.'],
  ['marimo', 'Bola de Marimo', 'Aegagropila linnaei', 5, 25, 6.5, 8.0, 5, 20, 'b', 'l', 'p', 'f', 8, 0, 'Alga esférica; prefiere agua fresca (no superar 25 °C).'],
  ['bucephalandra', 'Bucephalandra', 'Bucephalandra sp.', 22, 28, 6.0, 7.5, 3, 12, 'b', 'l', 'e', 'm', 10, 0, 'Muy lenta y apreciada; atar a roca.'],
  ['staurogyne', 'Staurogyne repens', 'Staurogyne repens', 20, 28, 6.0, 7.5, 3, 12, 'm', 'm', 'p', 'm', 8, 0, 'Alfombra densa de primer plano.'],
  ['hc-cuba', 'Hemianthus Cuba', 'Hemianthus callitrichoides', 20, 28, 6.0, 7.0, 2, 10, 'a', 'm', 'p', 'd', 3, 1, 'Césped muy exigente: luz fuerte, CO₂ y sustrato nutritivo.'],
  ['eleocharis', 'Eleocharis (hairgrass)', 'Eleocharis parvula', 18, 28, 6.0, 7.5, 3, 15, 'a', 'm', 'p', 'm', 10, 1, 'Césped tipo hierba fina; mejor con CO₂.'],
  ['lilaeopsis', 'Lilaeopsis brasiliensis', 'Lilaeopsis brasiliensis', 18, 28, 6.0, 7.5, 3, 15, 'a', 'm', 'p', 'm', 6, 1, 'Césped de primer plano; necesita buena luz.'],
  ['rotala-macrandra', 'Rotala macrandra', 'Rotala macrandra', 22, 28, 5.5, 7.0, 2, 10, 'a', 'm', 'f', 'd', 40, 1, 'Muy vistosa pero exigente (luz alta, CO₂, agua blanda).'],
  ['pogostemon', 'Pogostemon stellatus', 'Pogostemon stellatus', 22, 28, 5.5, 7.5, 2, 12, 'a', 'r', 'f', 'm', 30, 1, 'Exigente en luz y nutrientes.'],
  ['limnophila', 'Limnophila sessiliflora', 'Limnophila sessiliflora', 18, 30, 6.0, 8.0, 3, 20, 'm', 'r', 'f', 'f', 40, 0, 'Resistente y de crecimiento rápido.'],
  ['milhojas', 'Myriophyllum (milhojas)', 'Myriophyllum spicatum', 16, 28, 6.0, 8.0, 3, 20, 'm', 'r', 'f', 'm', 50, 0, 'Buena oxigenadora; sensible a un agua sucia.'],
  ['helecho-agua', 'Helecho de agua', 'Ceratopteris thalictroides', 20, 30, 6.0, 7.5, 3, 15, 'm', 'r', 'w', 'f', 30, 0, 'Puede flotar o anclarse; muy fácil.'],
  ['nymphaea', 'Nenúfar enano', 'Nymphaea stellata', 22, 30, 6.0, 7.5, 3, 15, 'a', 'm', 'm', 'f', 30, 0, 'Bulbo; sus hojas llegan a la superficie.'],
  ['alternanthera', 'Alternanthera reineckii', 'Alternanthera reineckii', 20, 28, 6.0, 7.5, 3, 12, 'a', 'm', 'm', 'm', 30, 1, 'Hojas rojas intensas con buena luz.'],
];

export const PLANTS: readonly Plant[] = ROWS.map((r) => ({
  id: r[0], nombreComun: r[1], nombreCientifico: r[2],
  temperatura: [r[3], r[4]] as const, ph: [r[5], r[6]] as const, gh: [r[7], r[8]] as const,
  luz: L[r[9]], crecimiento: C[r[10]], posicion: P[r[11]], dificultad: D[r[12]],
  alturaCm: r[13], co2: r[14] === 1, notas: r[15],
  confianza: 'media' as const,
  revisar: r[16] ?? 'Rangos orientativos habituales; contrastar con una guía de plantas antes de comprar.',
}));

export const getPlant = (id: string): Plant | undefined => PLANTS.find((p) => p.id === id);
