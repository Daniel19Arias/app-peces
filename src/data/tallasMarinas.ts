/**
 * Talla máxima contrastada con FishBase (espejo fishbase.net.br) para peces marinos.
 * Solo la talla: litros, temperatura y pH siguen SIN verificar, así que la ficha
 * mantiene el aviso "Sin verificar". Fila: [id, Genero-especie, longitud máxima en cm].
 */
export type FilaTalla = readonly [string, string, number];

export const FUENTE_TALLA = 'https://fishbase.net.br/summary/';

export const TALLAS_MARINAS: readonly FilaTalla[] = [
  ['payaso-ocellaris', 'Amphiprion-ocellaris', 11],
  ['payaso-percula', 'Amphiprion-percula', 11],
  ['payaso-tomate', 'Amphiprion-frenatus', 14],
  ['payaso-clark', 'Amphiprion-clarkii', 15],
  ['payaso-rosado', 'Amphiprion-perideraion', 10],
  ['payaso-skunk', 'Amphiprion-akallopisos', 11],
  ['chromis-verde', 'Chromis-viridis', 10],
  ['damisela-cola-amarilla', 'Chrysiptera-parasema', 7],
  ['dascilo-aruanus', 'Dascyllus-aruanus', 10],
  ['cirujano-amarillo', 'Zebrasoma-flavescens', 20],
  ['cirujano-vela', 'Zebrasoma-veliferum', 40],
  ['cirujano-kole', 'Ctenochaetus-strigosus', 15.4],
  ['angel-bicolor', 'Centropyge-bicolor', 15],
  ['angel-llama', 'Centropyge-loricula', 15],
];
