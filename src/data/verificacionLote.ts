/**
 * Verificaciones compactas (Seriously Fish). Cada fila:
 * [id, slug, tMin, tMax, phMin, phMax, ghMin, ghMax, longitudSL_mm, litrosMin|null, grupoMin|null]
 * `null` = la fuente no da ese dato y se conserva el que había (sin contrastar).
 * Tamaño: se conserva el existente salvo que difiera >25 % de la longitud estándar (SL) de la fuente.
 */
export type FilaVerif = readonly [
  string, string, number, number, number, number, number, number, number, number | null, number | null,
];

export const FILAS_VERIF: readonly FilaVerif[] = [
  ['neon-verde', 'paracheirodon-simulans', 24, 27, 3.0, 6.5, 1, 8, 25, 41, 8],
  ['tetra-negro', 'gymnocorymbus-ternetzi', 20, 26, 6.0, 7.0, 5, 20, 60, 68, 12],
  ['rummynose', 'petitella-georgiae', 22, 26, 5.5, 7.0, 1, 12, 50, null, 10],
  ['diamante', 'moenkhausia-pittieri', 24, 28, 5.5, 7.0, 5, 12, 60, 68, 6],
  ['congo', 'phenacogrammus-interruptus', 23, 28, 6.0, 7.5, 3, 18, 80, 108, null],
  ['emperador', 'nematobrycon-palmeri', 23, 27, 5.0, 7.5, 1, 12, 42, 81, 6],
  ['pristella', 'pristella-maxillaris', 22, 28, 6.0, 7.5, 2, 20, 45, 54, 6],
  ['barbo-rosado', 'pethia-conchonius', 16, 24, 6.0, 8.0, 5, 20, 100, 90, 8],
  ['barbo-rubi', 'pethia-nigrofasciata', 20, 27, 5.5, 7.5, 2, 15, 55, 72, 6],
  ['molly', 'poecilia-sphenops', 21, 28, 7.0, 8.5, 15, 30, 80, 81, null],
  ['gurami-enano', 'trichogaster-lalius', 22, 27, 6.0, 7.5, 2, 18, 88, 56, 2],
  ['gurami-miel', 'trichogaster-chuna', 22, 27, 6.0, 7.5, 2, 15, 55, 54, 4],
  ['gurami-azul', 'trichopodus-trichopterus', 24, 30, 5.5, 8.5, 3, 35, 150, 81, null],
  ['cory-moteada', 'corydoras-paleatus', 22, 26, 6.0, 7.0, 0, 12, 70, 70, null],
];
