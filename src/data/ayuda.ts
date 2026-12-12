import { T } from '../i18n/marca';
import { nubeActiva } from '../config';

/** Guía rápida de cada pantalla y preguntas frecuentes. Los textos pasan por T() para exigir su traducción al inglés. */
export type PantallaAyuda = 'acuario' | 'peces' | 'plantas' | 'cuidados' | 'diario';

export interface GuiaPantalla { icono: string; titulo: string; pasos: string[] }

export const GUIAS: Record<PantallaAyuda, GuiaPantalla> = {
  acuario: {
    icono: '🫧',
    titulo: T('Mi acuario'),
    pasos: [
      T('Elige el tipo de agua (dulce o marina) y los litros de tu acuario.'),
      T('Añade tus peces y plantas desde las pestañas «Especies» y «Plantas».'),
      T('El semáforo te dice si pueden vivir juntos: verde es compatible, amarillo es un aviso y rojo es incompatible.'),
      T('Toca un aviso para ver el motivo y qué hacer.'),
      nubeActiva()
        ? T('Con varios acuarios puedes cambiar entre ellos, compartir un resumen o guardar una copia en la nube.')
        : T('Con varios acuarios puedes cambiar entre ellos, compartir un resumen o guardar una copia en un archivo.'),
    ],
  },
  peces: {
    icono: '🐠',
    titulo: T('Especies'),
    pasos: [
      T('Busca por nombre o usa los filtros de carácter, tamaño y temperatura.'),
      T('Toca una especie para ver su ficha: cuidados, tamaño, agua ideal y con quién se lleva bien.'),
      T('Pulsa «Compatibles con mi acuario» para ocultar las que no se pueden añadir.'),
      T('Con «Identificar un pez por foto» la app te ayuda a saber qué pez es.'),
    ],
  },
  plantas: {
    icono: '🌿',
    titulo: T('Plantas'),
    pasos: [
      T('Mira las plantas que encajan con la temperatura, el pH y la dureza de tu agua.'),
      T('Cada ficha indica la luz que necesita y lo fácil que es cuidarla.'),
      T('Si no sabes qué planta es, hazle una foto para identificarla.'),
    ],
  },
  cuidados: {
    icono: '🧰',
    titulo: T('Cuidados'),
    pasos: [
      T('«Avisos» programa recordatorios: cambio de agua, filtro y comida.'),
      T('«Calculadora» y «Calendario» te ayudan con cantidades y fechas.'),
      T('«Diagnóstico» orienta sobre síntomas o analiza una foto de tu pez.'),
      T('«Ciclado» te guía para preparar un acuario nuevo y «Compra» reúne lo que te falta.'),
    ],
  },
  diario: {
    icono: '📈',
    titulo: T('Diario'),
    pasos: [
      T('Apunta las mediciones del agua: temperatura, pH, amoníaco, nitritos y más.'),
      T('Las gráficas muestran la evolución y sombrean la zona ideal para tus peces.'),
      T('Sube fotos de vez en cuando para ver cómo cambia tu acuario con el tiempo.'),
    ],
  },
};

export const ORDEN_AYUDA: readonly PantallaAyuda[] = ['acuario', 'peces', 'plantas', 'cuidados', 'diario'];

export interface Pregunta { p: string; r: string }

export function construirFaq(nube: boolean): Pregunta[] {
  return [
  { p: T('¿Necesito internet para usar la app?'), r: nube
    ? T('No. La app funciona sin internet y sincroniza sola al volver la conexión. Solo hace falta para entrar en tu cuenta, identificar fotos y usar la comunidad.')
    : T('No. La app funciona sin internet y sin cuenta. Solo hace falta para identificar fotos y diagnosticar por foto.') },
  { p: T('¿Cómo cambio el idioma?'), r: T('Toca el botón ES/EN de la cabecera. La app también sigue el idioma de tu móvil la primera vez.') },
  { p: T('¿Cómo cambio entre modo claro y oscuro?'), r: T('Abre «Ajustes y ayuda» con el botón ? de la cabecera y elige Automático, Claro u Oscuro. Automático sigue el modo de tu móvil.') },
  { p: T('¿Puedo hacer la letra más grande?'), r: T('Sí. En «Ajustes y ayuda» elige el tamaño de letra: Normal, Grande o Muy grande. La app también respeta el tamaño de letra de tu móvil.') },
  { p: T('¿Qué significa el semáforo de compatibilidad?'), r: T('Verde: los peces pueden vivir juntos. Amarillo: se puede, pero con cuidado (por ejemplo, poco espacio o un grupo pequeño). Rojo: no es recomendable.') },
  { p: T('¿Por qué me aparece «Dato sin verificar»?'), r: T('Significa que no hemos podido confirmar esa información con varias fuentes. Úsala como orientación y contrasta con una tienda especializada.') },
  { p: T('¿El diagnóstico sustituye a un veterinario?'), r: T('No. Es solo orientativo. Si tu pez empeora o tienes dudas, pide ayuda a un veterinario o a una tienda especializada.') },
  { p: T('¿Cómo recibo los avisos del cambio de agua?'), r: T('Ve a Cuidados, abre «Avisos» y pulsa «Activar avisos». En la versión web no suenan avisos; en el móvil sí.') },
  { p: T('¿Se guardan mis datos si cambio de móvil?'), r: nube
    ? T('Si creas una cuenta, tus acuarios se guardan en la nube y puedes recuperarlos al entrar en otro dispositivo.')
    : T('Sí, con la copia de seguridad: en la pantalla del acuario pulsa «Exportar copia» para guardar un archivo y, en el móvil nuevo, «Importar copia».') },
  ];
}
export const FAQ: Pregunta[] = construirFaq(nubeActiva());
