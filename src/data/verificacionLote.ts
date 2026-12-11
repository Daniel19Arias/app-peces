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
  ['kuhli', 'pangio-kuhlii', 21, 26, 3.5, 7.0, 0, 8, 100, 54, 5],
  ['botia-payaso', 'chromobotia-macracanthus', 24, 30, 5.0, 7.0, 1, 12, 400, 648, 6],
  ['pez-cristal', 'kryptopterus-vitreolus', 20, 26, 4.0, 7.0, 1, 10, 65, 81, 6],
  ['synodontis', 'synodontis-nigriventris', 24, 28, 6.0, 7.5, 5, 20, 100, 70, 3],
  ['apisto', 'apistogramma-cacatuoides', 22, 29, 5.0, 6.0, 0, 15, 75, 54, null],
  ['jack-dempsey', 'rocio-octofasciata', 20, 30, 6.5, 8.0, 5, 20, 200, 243, 2],
  ['yellow-lab', 'labidochromis-caeruleus', 24, 28, 7.7, 8.6, 10, 25, 100, 154, null],
  ['arcoiris-boeseman', 'melanotaenia-boesemani', 27, 30, 7.0, 8.0, 10, 20, 110, 108, 6],
  ['globo-enano', 'carinotetraodon-travancoricus', 22, 28, 6.8, 8.0, 5, 25, 25, 13, null],
  ['killi-australe', 'aphyosemion-australe', 21, 32, 5.5, 7.0, 1, 10, 60, 28, 2],
  ['tetra-llama', 'hyphessobrycon-flammeus', 20, 26, 5.5, 7.5, 1, 12, 25, 54, 8],
  ['danio-gigante', 'devario-aequipinnatus', 16, 26, 6.0, 8.0, 2, 15, 75, 243, 8],
  ['rasbora-brigittae', 'boraras-brigittae', 20, 28, 4.0, 7.0, 1, 10, 20, 41, 8],
  ['barbo-cinco-bandas', 'desmopuntius-pentazona', 21, 26, 4.0, 7.0, 1, 5, 55, 72, 8],
  ['barbo-dorado', 'barbodes-semifasciolatus', 16, 24, 6.0, 8.0, 2, 20, 75, 81, 8],
  ['tiburon-bala', 'balantiocheilos-melanopterus', 20, 28, 6.0, 8.0, 2, 15, 350, 864, 5],
  ['tiburon-arcoiris', 'epalzeorhynchos-frenatum', 20, 26, 6.5, 8.0, 2, 15, 150, 243, null],
  ['tiburon-bicolor', 'epalzeorhynchos-bicolor', 20, 26, 6.0, 8.0, 2, 15, 125, 243, null],
  ['locha-cebra', 'botia-striata', 21, 26, 6.0, 7.5, 1, 10, 90, 108, 5],
  ['botia-cadena', 'yasuhikotakia-sidthimunki', 20, 30, 5.5, 7.5, 1, 12, 60, 72, 5],
  ['nube-montana', 'tanichthys-albonubes', 14, 22, 6.0, 8.5, 5, 20, 40, 54, 10],
  ['platy-variatus', 'xiphophorus-variatus', 20, 26, 7.0, 8.2, 14, 30, 50, 54, null],
  ['molly-vela', 'poecilia-velifera', 22, 28, 7.0, 8.5, 15, 35, 150, 104, 3],
  ['paraiso', 'macropodus-opercularis', 10, 22, 6.0, 8.0, 5, 20, 80, 72, 3],
  ['gurami-besador', 'helostoma-temminckii', 22, 30, 6.0, 8.0, 1, 20, 250, 304, null],
];
