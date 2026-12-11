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
  ['cirujano-azul', 'Paracanthurus-hepatus', 31],
  ['angel-cherub', 'Centropyge-argi', 8],
  ['angel-emperador', 'Pomacanthus-imperator', 40],
  ['heniochus', 'Heniochus-acuminatus', 25],
  ['gramma', 'Gramma-loreto', 8],
  ['dottyback-orquidea', 'Pseudochromis-fridmani', 6.3],
  ['gobio-neon', 'Elacatinus-oceanops', 5],
  ['gobio-fuego', 'Nemateleotris-magnifica', 9],
  ['dartfish-purpura', 'Nemateleotris-decora', 9],
  ['cardenal-banggai', 'Pterapogon-kauderni', 8.6],
  ['cardenal-pijama', 'Sphaeramia-nematoptera', 8.5],
  ['pez-mandarin', 'Synchiropus-splendidus', 7],
  ['jawfish', 'Opistognathus-aurifrons', 10],
  ['gobio-sleeper', 'Valenciennea-strigata', 18],
  ['stonogobiops', 'Stonogobiops-nematodes', 6],
  ['blenio-bicolor', 'Ecsenius-bicolor', 11],
  ['blenio-algas', 'Salarias-fasciatus', 14],
  ['caballito-mar', 'Hippocampus-erectus', 17.8],
  ['labrido-amarillo', 'Halichoeres-chrysus', 12],
  ['labrido-seis-lineas', 'Pseudocheilinus-hexataenia', 10],
  ['labrido-hada', 'Cirrhilabrus-rubrimarginatus', 12.2],
  ['hawkfish-enano', 'Cirrhitichthys-falco', 8],
  ['hawkfish-forster', 'Paracirrhites-forsteri', 22],
  ['picasso', 'Rhinecanthus-aculeatus', 30],
  ['ballesta-payaso', 'Balistoides-conspicillum', 50],
  ['pez-cofre', 'Ostracion-cubicus', 45],
  ['globo-valentini', 'Canthigaster-valentini', 11],
  ['zorro', 'Siganus-vulpinus', 25],
  ['dottyback-real', 'Pseudochromis-paccagnellae', 7],
  ['damisela-azul', 'Chrysiptera-cyanea', 8.5],
];
