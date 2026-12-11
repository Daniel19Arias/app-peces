import type { Species } from '../types';
import { decode } from './compact';
import { SPECIES_EXTRA } from './speciesExtra';
import { aplicarVerificacion } from './verificacion';

/**
 * Especies de acuario (55 iniciales de agua dulce + ampliación en speciesExtra.ts).
 *
 * IMPORTANTE: valores recopilados de rangos habituales en la literatura
 * acuarística (p. ej. Seriously Fish, FishBase, guías de criadores) y
 * redondeados a rangos prudentes para acuario doméstico. NO están verificados
 * por un experto: deben revisarse antes de usarse como recomendación real.
 * Las entradas con `confianza: 'media'` indican el valor más dudoso en `revisar`.
 * La dureza (gh) está en °dGH (1 °dGH ≈ 17,9 ppm).
 */
const BASE_SPECIES: readonly Species[] = [
  // ───────── Carácidos ─────────
  {
    id: 'neon', nombreComun: 'Tetra neón', nombreCientifico: 'Paracheirodon innesi',
    temperatura: [20, 26], ph: [5.0, 7.0], gh: [1, 10], tallaAdultaCm: 3.5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 40,
    notas: 'Banco pacífico. Presa de peces grandes y de cíclidos.', confianza: 'alta',
  },
  {
    id: 'cardenal', nombreComun: 'Tetra cardenal', nombreCientifico: 'Paracheirodon axelrodi',
    temperatura: [23, 29], ph: [4.5, 6.5], gh: [1, 8], tallaAdultaCm: 4,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 60,
    notas: 'Prefiere agua blanda y ácida; más delicado que el neón.', confianza: 'media',
    revisar: 'Los ejemplares de cría toleran pH hasta ~7; los salvajes requieren agua muy ácida.',
  },
  {
    id: 'neon-verde', nombreComun: 'Tetra neón verde', nombreCientifico: 'Paracheirodon simulans',
    temperatura: [23, 28], ph: [4.0, 6.5], gh: [1, 6], tallaAdultaCm: 2.5,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 40,
    notas: 'Muy pequeño y pacífico; agua blanda y ácida.', confianza: 'media',
    revisar: 'Rango de pH y GH procede de pocas fuentes.',
  },
  {
    id: 'tetra-negro', nombreComun: 'Tetra negro (viuda negra)', nombreCientifico: 'Gymnocorymbus ternetzi',
    temperatura: [20, 26], ph: [6.0, 7.5], gh: [5, 20], tallaAdultaCm: 6,
    temperamento: 'semiagresivo', grupoMinimo: 6, litrosMinimos: 80, muerdeAletas: true,
    notas: 'Puede mordisquear aletas largas (bettas, escalares). Mejor en grupo.', confianza: 'alta',
  },
  {
    id: 'limon', nombreComun: 'Tetra limón', nombreCientifico: 'Hyphessobrycon pulchripinnis',
    temperatura: [23, 27], ph: [5.5, 7.5], gh: [4, 12], tallaAdultaCm: 4.5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Pacífico y resistente.', confianza: 'alta',
  },
  {
    id: 'serpae', nombreComun: 'Tetra serpae (rojo)', nombreCientifico: 'Hyphessobrycon eques',
    temperatura: [22, 28], ph: [5.5, 7.5], gh: [2, 15], tallaAdultaCm: 4,
    temperamento: 'semiagresivo', grupoMinimo: 8, litrosMinimos: 60, muerdeAletas: true,
    notas: 'Muerde aletas, sobre todo si el grupo es pequeño.', confianza: 'alta',
  },
  {
    id: 'rummynose', nombreComun: 'Tetra nariz roja', nombreCientifico: 'Petitella georgiae',
    temperatura: [24, 28], ph: [5.0, 7.0], gh: [1, 8], tallaAdultaCm: 5,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 80,
    notas: 'Banco muy cohesionado; sensible a la calidad del agua. A veces se vende como Hemigrammus rhodostomus.', confianza: 'media',
    revisar: 'Existe confusión taxonómica entre varias especies "nariz roja"; el rango es orientativo.',
  },
  {
    id: 'diamante', nombreComun: 'Tetra diamante', nombreCientifico: 'Moenkhausia pittieri',
    temperatura: [23, 28], ph: [6.0, 7.5], gh: [5, 15], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 100,
    notas: 'Pacífico; necesita espacio para nadar.', confianza: 'media',
    revisar: 'Rango de GH poco documentado.',
  },
  {
    id: 'congo', nombreComun: 'Tetra del Congo', nombreCientifico: 'Phenacogrammus interruptus',
    temperatura: [24, 27], ph: [6.0, 7.5], gh: [4, 18], tallaAdultaCm: 8,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 150,
    notas: 'Pacífico pero grande y activo; necesita acuario amplio.', confianza: 'alta',
  },
  {
    id: 'emperador', nombreComun: 'Tetra emperador', nombreCientifico: 'Nematobrycon palmeri',
    temperatura: [23, 27], ph: [6.0, 7.5], gh: [3, 15], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 80,
    notas: 'Pacífico; los machos pueden marcar jerarquía entre sí.', confianza: 'alta',
  },
  {
    id: 'ember', nombreComun: 'Tetra ámbar (ember)', nombreCientifico: 'Hyphessobrycon amandae',
    temperatura: [23, 28], ph: [5.5, 7.5], gh: [1, 8], tallaAdultaCm: 2,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 30,
    notas: 'Diminuto; vulnerable a casi cualquier pez mediano.', confianza: 'alta',
  },
  {
    id: 'pristella', nombreComun: 'Tetra pristella (rayos X)', nombreCientifico: 'Pristella maxillaris',
    temperatura: [23, 28], ph: [6.0, 7.5], gh: [5, 18], tallaAdultaCm: 4.5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Muy resistente; buen pez de principiante.', confianza: 'alta',
  },
  {
    id: 'hacha', nombreComun: 'Pez hacha plateado', nombreCientifico: 'Gasteropelecus sternicla',
    temperatura: [23, 28], ph: [5.5, 7.0], gh: [2, 10], tallaAdultaCm: 6.5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 100,
    notas: 'Nada en superficie y salta: acuario con tapa. Sensible a cambios bruscos.', confianza: 'media',
    revisar: 'GH poco documentado.',
  },

  // ───────── Ciprínidos (danios, rasboras, barbos) ─────────
  {
    id: 'rasbora-arlequin', nombreComun: 'Rasbora arlequín', nombreCientifico: 'Trigonostigma heteromorpha',
    temperatura: [23, 28], ph: [5.0, 7.5], gh: [1, 12], tallaAdultaCm: 4,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 60,
    notas: 'Banco pacífico; ideal en acuarios plantados.', confianza: 'alta',
  },
  {
    id: 'rasbora-galaxia', nombreComun: 'Rasbora galaxia (danio perla)', nombreCientifico: 'Danio margaritatus',
    temperatura: [20, 26], ph: [6.5, 7.5], gh: [5, 15], tallaAdultaCm: 2.5,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 40,
    notas: 'Muy pequeño y tímido; mejor con compañeros tranquilos.', confianza: 'alta',
  },
  {
    id: 'danio-cebra', nombreComun: 'Danio cebra', nombreCientifico: 'Danio rerio',
    temperatura: [18, 26], ph: [6.5, 7.5], gh: [5, 19], tallaAdultaCm: 5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60, muerdeAletas: true,
    notas: 'Muy activo; puede acosar a peces lentos o de aletas largas.', confianza: 'alta',
  },
  {
    id: 'danio-perlado', nombreComun: 'Danio perlado', nombreCientifico: 'Devario albolineatus',
    temperatura: [20, 26], ph: [6.0, 8.0], gh: [5, 19], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 80,
    notas: 'Muy activo, resistente.', confianza: 'media',
    revisar: 'Nombre científico reclasificado (antes Danio albolineatus); rango de pH amplio según fuente.',
  },
  {
    id: 'barbo-tigre', nombreComun: 'Barbo tigre (de Sumatra)', nombreCientifico: 'Puntigrus tetrazona',
    temperatura: [22, 26], ph: [6.0, 7.5], gh: [5, 19], tallaAdultaCm: 7,
    temperamento: 'semiagresivo', grupoMinimo: 8, litrosMinimos: 120, muerdeAletas: true,
    notas: 'Muerde aletas: evitar bettas, escalares y gurami de aletas largas. En grupo grande se calma.', confianza: 'alta',
  },
  {
    id: 'barbo-cereza', nombreComun: 'Barbo cereza', nombreCientifico: 'Pethia titteya',
    temperatura: [23, 27], ph: [6.0, 7.5], gh: [5, 12], tallaAdultaCm: 5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Tímido y pacífico; necesita plantas y escondites.', confianza: 'alta',
  },
  {
    id: 'barbo-rosado', nombreComun: 'Barbo rosado', nombreCientifico: 'Pethia conchonius',
    temperatura: [18, 24], ph: [6.0, 8.0], gh: [5, 19], tallaAdultaCm: 14,
    temperamento: 'semiagresivo', grupoMinimo: 6, litrosMinimos: 120, muerdeAletas: true,
    notas: 'Tolera aguas más frescas. Activo y algo mordedor.', confianza: 'media',
    revisar: 'Talla adulta citada entre 10 y 15 cm según la fuente.',
  },
  {
    id: 'barbo-rubi', nombreComun: 'Barbo rubí (negro)', nombreCientifico: 'Pethia nigrofasciata',
    temperatura: [23, 27], ph: [6.0, 7.0], gh: [5, 12], tallaAdultaCm: 6,
    temperamento: 'semiagresivo', grupoMinimo: 6, litrosMinimos: 80, muerdeAletas: true,
    notas: 'Machos con persecuciones en grupo pequeño.', confianza: 'media',
    revisar: 'Rango de GH aproximado.',
  },

  // ───────── Vivíparos ─────────
  {
    id: 'guppy', nombreComun: 'Guppy', nombreCientifico: 'Poecilia reticulata',
    temperatura: [22, 28], ph: [6.8, 8.0], gh: [8, 25], tallaAdultaCm: 5,
    temperamento: 'pacifico', grupoMinimo: 3, litrosMinimos: 40, aletasLargas: true,
    notas: 'Machos de cola larga son vulnerables a mordedores. Se reproduce muy rápido.', confianza: 'alta',
  },
  {
    id: 'platy', nombreComun: 'Platy', nombreCientifico: 'Xiphophorus maculatus',
    temperatura: [20, 26], ph: [7.0, 8.2], gh: [10, 28], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 3, litrosMinimos: 60,
    notas: 'Pacífico y resistente; prefiere agua dura.', confianza: 'alta',
  },
  {
    id: 'molly', nombreComun: 'Molly', nombreCientifico: 'Poecilia sphenops',
    temperatura: [22, 28], ph: [7.0, 8.5], gh: [12, 30], tallaAdultaCm: 10,
    temperamento: 'pacifico', grupoMinimo: 3, litrosMinimos: 80,
    notas: 'Agua dura; tolera algo de sal. Los machos acosan a las hembras.', confianza: 'alta',
  },
  {
    id: 'espada', nombreComun: 'Cola de espada', nombreCientifico: 'Xiphophorus hellerii',
    temperatura: [22, 28], ph: [7.0, 8.0], gh: [10, 25], tallaAdultaCm: 12,
    temperamento: 'semiagresivo', grupoMinimo: 3, litrosMinimos: 100,
    notas: 'Machos pueden pelear entre sí; mejor 1 macho por 2-3 hembras.', confianza: 'alta',
  },
  {
    id: 'endler', nombreComun: 'Guppy de Endler', nombreCientifico: 'Poecilia wingei',
    temperatura: [24, 28], ph: [7.0, 8.5], gh: [10, 20], tallaAdultaCm: 3.5,
    temperamento: 'pacifico', grupoMinimo: 4, litrosMinimos: 30,
    notas: 'Se cruza con guppys: no mezclar si se quiere conservar la línea.', confianza: 'alta',
  },

  // ───────── Laberíntidos ─────────
  {
    id: 'betta', nombreComun: 'Betta (luchador)', nombreCientifico: 'Betta splendens',
    temperatura: [24, 28], ph: [6.0, 7.5], gh: [2, 15], tallaAdultaCm: 6.5,
    temperamento: 'semiagresivo', grupoMinimo: 1, litrosMinimos: 20, aletasLargas: true, solitario: true,
    notas: 'Dos machos se pelean a muerte. Evitar mordedores de aletas y peces muy coloridos de aletas largas.', confianza: 'alta',
  },
  {
    id: 'gurami-enano', nombreComun: 'Gurami enano', nombreCientifico: 'Trichogaster lalius',
    temperatura: [22, 28], ph: [6.0, 7.5], gh: [4, 15], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 1, litrosMinimos: 60, territorial: true,
    notas: 'Tímido; los machos pueden disputarse territorio.', confianza: 'alta',
  },
  {
    id: 'gurami-miel', nombreComun: 'Gurami miel', nombreCientifico: 'Trichogaster chuna',
    temperatura: [22, 28], ph: [6.0, 7.5], gh: [4, 15], tallaAdultaCm: 4.5,
    temperamento: 'pacifico', grupoMinimo: 1, litrosMinimos: 40,
    notas: 'Muy pacífico y tímido.', confianza: 'media',
    revisar: 'Rangos de GH tomados por analogía con T. lalius.',
  },
  {
    id: 'gurami-perla', nombreComun: 'Gurami perla', nombreCientifico: 'Trichopodus leerii',
    temperatura: [24, 28], ph: [6.0, 8.0], gh: [2, 25], tallaAdultaCm: 12,
    temperamento: 'pacifico', grupoMinimo: 1, litrosMinimos: 150,
    notas: 'Pacífico y de aletas largas; vulnerable a mordedores.', confianza: 'alta', aletasLargas: true,
  },
  {
    id: 'gurami-azul', nombreComun: 'Gurami azul / tricogaster', nombreCientifico: 'Trichopodus trichopterus',
    temperatura: [22, 28], ph: [6.0, 8.0], gh: [5, 35], tallaAdultaCm: 12,
    temperamento: 'semiagresivo', grupoMinimo: 1, litrosMinimos: 150, territorial: true,
    notas: 'Los machos son territoriales; puede acosar a peces pequeños y de aletas largas.', confianza: 'alta',
  },

  // ───────── Siluriformes y lochas ─────────
  {
    id: 'cory-bronce', nombreComun: 'Corydora bronce', nombreCientifico: 'Corydoras aeneus',
    temperatura: [22, 26], ph: [6.0, 8.0], gh: [5, 19], tallaAdultaCm: 7,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Pez de fondo; necesita sustrato fino para proteger sus barbillas.', confianza: 'alta',
  },
  {
    id: 'cory-panda', nombreComun: 'Corydora panda', nombreCientifico: 'Corydoras panda',
    temperatura: [20, 25], ph: [6.0, 7.5], gh: [2, 12], tallaAdultaCm: 5,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Prefiere aguas algo más frescas y blandas que otras corydoras.', confianza: 'alta',
  },
  {
    id: 'cory-pigmeo', nombreComun: 'Corydora pigmea', nombreCientifico: 'Corydoras pygmaeus',
    temperatura: [22, 26], ph: [6.0, 7.5], gh: [2, 12], tallaAdultaCm: 3,
    temperamento: 'pacifico', grupoMinimo: 8, litrosMinimos: 40,
    notas: 'Nada también en la zona media; muy pequeña.', confianza: 'alta',
  },
  {
    id: 'cory-moteada', nombreComun: 'Corydora moteada', nombreCientifico: 'Corydoras paleatus',
    temperatura: [18, 24], ph: [6.0, 8.0], gh: [5, 19], tallaAdultaCm: 7,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 80,
    notas: 'Tolera agua fresca, compatible con peces de agua templada.', confianza: 'alta',
  },
  {
    id: 'ancistrus', nombreComun: 'Ancistrus (pleco antenas)', nombreCientifico: 'Ancistrus cirrhosus',
    temperatura: [22, 27], ph: [6.5, 7.5], gh: [5, 19], tallaAdultaCm: 12,
    temperamento: 'pacifico', grupoMinimo: 1, litrosMinimos: 100, territorial: true,
    notas: 'Come algas; machos territoriales entre sí. Necesita cueva y madera.', confianza: 'media',
    revisar: 'El nombre "Ancistrus" agrupa varias especies; talla y rangos varían.',
  },
  {
    id: 'otocinclus', nombreComun: 'Otocinclus', nombreCientifico: 'Otocinclus vittatus',
    temperatura: [22, 26], ph: [6.0, 7.5], gh: [1, 12], tallaAdultaCm: 4,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 60,
    notas: 'Come algas; delicado: solo en acuario maduro.', confianza: 'media',
    revisar: 'Varias especies se venden como "Otocinclus"; rangos orientativos.',
  },
  {
    id: 'kuhli', nombreComun: 'Locha kuhli', nombreCientifico: 'Pangio kuhlii',
    temperatura: [24, 30], ph: [5.5, 7.0], gh: [1, 5], tallaAdultaCm: 10,
    temperamento: 'pacifico', grupoMinimo: 5, litrosMinimos: 60,
    notas: 'Nocturna, se esconde. Sustrato blando; tapar el filtro (se cuela).', confianza: 'alta',
  },
  {
    id: 'botia-payaso', nombreComun: 'Botia payaso', nombreCientifico: 'Chromobotia macracanthus',
    temperatura: [25, 30], ph: [6.0, 7.5], gh: [5, 12], tallaAdultaCm: 25,
    temperamento: 'semiagresivo', grupoMinimo: 5, litrosMinimos: 400,
    notas: 'Crece mucho y vive décadas. Necesita acuario muy grande y grupo.', confianza: 'media',
    revisar: 'Talla: 20-30 cm en acuario; en la naturaleza más.',
  },
  {
    id: 'pez-cristal', nombreComun: 'Pez gato de cristal', nombreCientifico: 'Kryptopterus vitreolus',
    temperatura: [23, 27], ph: [6.0, 7.0], gh: [4, 12], tallaAdultaCm: 7,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 120,
    notas: 'Tímido; no mantener solo ni con peces muy activos.', confianza: 'media',
    revisar: 'Antes confundido con K. bicirrhis; rangos pueden variar.',
  },
  {
    id: 'synodontis', nombreComun: 'Synodontis invertido', nombreCientifico: 'Synodontis nigriventris',
    temperatura: [23, 27], ph: [6.0, 7.5], gh: [5, 15], tallaAdultaCm: 9,
    temperamento: 'pacifico', grupoMinimo: 1, litrosMinimos: 100,
    notas: 'Nada boca arriba; nocturno. Puede comerse alevines y peces diminutos.', confianza: 'alta',
  },

  // ───────── Cíclidos ─────────
  {
    id: 'escalar', nombreComun: 'Pez ángel (escalar)', nombreCientifico: 'Pterophyllum scalare',
    temperatura: [24, 30], ph: [6.0, 7.5], gh: [3, 15], tallaAdultaCm: 15,
    temperamento: 'semiagresivo', grupoMinimo: 1, litrosMinimos: 200, depredador: true, aletasLargas: true,
    notas: 'Se come neones y peces pequeños. Vulnerable a mordedores de aletas.', confianza: 'alta',
  },
  {
    id: 'disco', nombreComun: 'Disco', nombreCientifico: 'Symphysodon aequifasciatus',
    temperatura: [28, 31], ph: [5.0, 6.8], gh: [1, 8], tallaAdultaCm: 15,
    temperamento: 'pacifico', grupoMinimo: 5, litrosMinimos: 300,
    notas: 'Exigente: agua caliente, blanda y muy limpia.', confianza: 'media',
    revisar: 'Las líneas de cría toleran pH hasta ~7; ejemplares salvajes, más ácido.',
  },
  {
    id: 'ramirezi', nombreComun: 'Ramirezi (ciclido mariposa)', nombreCientifico: 'Mikrogeophagus ramirezi',
    temperatura: [26, 30], ph: [5.0, 7.0], gh: [2, 10], tallaAdultaCm: 7,
    temperamento: 'pacifico', grupoMinimo: 2, litrosMinimos: 60,
    notas: 'Necesita agua cálida; delicado y sensible a nitratos.', confianza: 'alta',
  },
  {
    id: 'apisto', nombreComun: 'Apistogramma cacatuoides', nombreCientifico: 'Apistogramma cacatuoides',
    temperatura: [23, 29], ph: [5.0, 7.0], gh: [2, 10], tallaAdultaCm: 8,
    temperamento: 'semiagresivo', grupoMinimo: 3, litrosMinimos: 80, territorial: true,
    notas: 'Harén: 1 macho con varias hembras. Cuevas y plantas.', confianza: 'alta',
  },
  {
    id: 'kribensis', nombreComun: 'Kribensis', nombreCientifico: 'Pelvicachromis pulcher',
    temperatura: [24, 27], ph: [5.5, 7.5], gh: [5, 15], tallaAdultaCm: 10,
    temperamento: 'semiagresivo', grupoMinimo: 2, litrosMinimos: 80, territorial: true,
    notas: 'Pareja territorial al reproducirse.', confianza: 'media',
    revisar: 'Tolera rangos más amplios (pH hasta 8) según la fuente.',
  },
  {
    id: 'severum', nombreComun: 'Cíclido severo', nombreCientifico: 'Heros severus',
    temperatura: [23, 28], ph: [5.5, 7.5], gh: [3, 18], tallaAdultaCm: 20,
    temperamento: 'semiagresivo', grupoMinimo: 1, litrosMinimos: 300, depredador: true,
    notas: 'Cíclido grande; come peces pequeños.', confianza: 'media',
    revisar: 'Talla adulta citada entre 20 y 25 cm.',
  },
  {
    id: 'oscar', nombreComun: 'Oscar', nombreCientifico: 'Astronotus ocellatus',
    temperatura: [22, 28], ph: [6.0, 8.0], gh: [5, 20], tallaAdultaCm: 35,
    temperamento: 'agresivo', grupoMinimo: 1, litrosMinimos: 400, depredador: true,
    notas: 'Muy grande; se come cualquier pez que quepa en su boca.', confianza: 'alta',
  },
  {
    id: 'convicto', nombreComun: 'Cíclido convicto', nombreCientifico: 'Amatitlania nigrofasciata',
    temperatura: [22, 28], ph: [6.5, 8.0], gh: [8, 25], tallaAdultaCm: 10,
    temperamento: 'agresivo', grupoMinimo: 2, litrosMinimos: 120, territorial: true,
    notas: 'Parejas muy territoriales al criar; evitar peces pequeños.', confianza: 'alta',
  },
  {
    id: 'jack-dempsey', nombreComun: 'Jack Dempsey', nombreCientifico: 'Rocio octofasciata',
    temperatura: [22, 28], ph: [6.5, 7.5], gh: [5, 20], tallaAdultaCm: 25,
    temperamento: 'agresivo', grupoMinimo: 1, litrosMinimos: 300, depredador: true,
    notas: 'Agresivo y territorial; solo con peces grandes.', confianza: 'alta',
  },
  {
    id: 'yellow-lab', nombreComun: 'Cíclido labidochromis amarillo', nombreCientifico: 'Labidochromis caeruleus',
    temperatura: [24, 28], ph: [7.8, 8.6], gh: [10, 25], tallaAdultaCm: 10,
    temperamento: 'semiagresivo', grupoMinimo: 5, litrosMinimos: 200, territorial: true,
    notas: 'Cíclido del lago Malawi: agua dura y alcalina; no mezclar con peces de agua blanda.', confianza: 'alta',
  },

  // ───────── Otros ─────────
  {
    id: 'arcoiris-boeseman', nombreComun: 'Pez arcoíris de Boeseman', nombreCientifico: 'Melanotaenia boesemani',
    temperatura: [24, 28], ph: [7.0, 8.0], gh: [8, 20], tallaAdultaCm: 11,
    temperamento: 'pacifico', grupoMinimo: 6, litrosMinimos: 200,
    notas: 'Activo; prefiere agua dura y algo alcalina.', confianza: 'media',
    revisar: 'Talla adulta citada entre 10 y 12 cm; macho más grande.',
  },
  {
    id: 'globo-enano', nombreComun: 'Pez globo enano', nombreCientifico: 'Carinotetraodon travancoricus',
    temperatura: [22, 28], ph: [7.0, 8.0], gh: [5, 15], tallaAdultaCm: 3,
    temperamento: 'semiagresivo', grupoMinimo: 1, litrosMinimos: 40, muerdeAletas: true,
    notas: 'Mordisquea aletas y come caracoles. Mejor en acuario propio.', confianza: 'media',
    revisar: 'Compatibilidad variable por individuo.',
  },
  {
    id: 'killi-australe', nombreComun: 'Killi del Cabo (Aphyosemion australe)', nombreCientifico: 'Aphyosemion australe',
    temperatura: [22, 26], ph: [6.0, 7.0], gh: [2, 10], tallaAdultaCm: 6,
    temperamento: 'pacifico', grupoMinimo: 3, litrosMinimos: 40,
    notas: 'Los machos se pelean entre sí; mejor 1 macho con varias hembras.', confianza: 'media',
    revisar: 'Rangos de GH poco documentados.',
  },
  {
    id: 'dorado', nombreComun: 'Pez dorado (cometa/común)', nombreCientifico: 'Carassius auratus',
    temperatura: [10, 24], ph: [6.5, 8.0], gh: [5, 19], tallaAdultaCm: 25,
    temperamento: 'pacifico', grupoMinimo: 2, litrosMinimos: 300,
    notas: 'Agua fría; no apto para acuarios tropicales. Muy contaminante.', confianza: 'media',
    revisar: 'Talla muy variable (variedades "fancy" son más pequeñas y toleran peor el frío).',
  },
] as const;

/** Zona (s/m/f/t) y dieta (o/h/c/i) de las 55 especies iniciales. */
const NIVEL_DIETA: Record<string, string> = {
  neon: 'mo', cardenal: 'mo', 'neon-verde': 'mo', 'tetra-negro': 'mo', limon: 'mo', serpae: 'mo',
  rummynose: 'mo', diamante: 'mo', congo: 'mo', emperador: 'mo', ember: 'mo', pristella: 'mo',
  hacha: 'si', 'rasbora-arlequin': 'mo', 'rasbora-galaxia': 'mo', 'danio-cebra': 'so', 'danio-perlado': 'so',
  'barbo-tigre': 'mo', 'barbo-cereza': 'mo', 'barbo-rosado': 'mo', 'barbo-rubi': 'mo',
  guppy: 'so', platy: 'mo', molly: 'mo', espada: 'mo', endler: 'so', betta: 'sc',
  'gurami-enano': 'so', 'gurami-miel': 'so', 'gurami-perla': 'so', 'gurami-azul': 'so',
  'cory-bronce': 'fo', 'cory-panda': 'fo', 'cory-pigmeo': 'fo', 'cory-moteada': 'fo',
  ancistrus: 'fh', otocinclus: 'fh', kuhli: 'fo', 'botia-payaso': 'fo', 'pez-cristal': 'mo', synodontis: 'fo',
  escalar: 'mo', disco: 'mo', ramirezi: 'fo', apisto: 'fo', kribensis: 'fo', severum: 'mo', oscar: 'mc',
  convicto: 'fo', 'jack-dempsey': 'mc', 'yellow-lab': 'fo', 'arcoiris-boeseman': 'mo', 'globo-enano': 'mc',
  'killi-australe': 'si', dorado: 'to',
};

export const SPECIES: readonly Species[] = [
  ...BASE_SPECIES.map((s) => ({ agua: 'dulce' as const, ...(NIVEL_DIETA[s.id] ? decode(NIVEL_DIETA[s.id]) : {}), ...s })),
  ...SPECIES_EXTRA,
].map(aplicarVerificacion);

export const getSpecies = (id: string): Species | undefined =>
  SPECIES.find((s) => s.id === id);
