/**
 * Marca un texto en español que se define fuera de un componente (constantes de módulo).
 * No traduce: devuelve el mismo texto; al mostrarlo hay que pasarlo por `tx(...)`.
 * Sirve para que el test de traducciones encuentre la frase y exija su versión en inglés.
 * Vive en su propio archivo (sin imports) para que los datos puedan usarla sin ciclos.
 */
export const T = (es: string): string => es;
