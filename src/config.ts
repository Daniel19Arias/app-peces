/**
 * Interruptor único de la nube. Si no están las variables de Supabase, la app es 100 % local:
 * no se muestran cuenta, sincronización, comunidad ni borrado de cuenta.
 * Para activarla basta con definir EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY.
 */
export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
export const nubeActiva = (): boolean => Boolean(SUPABASE_URL && SUPABASE_KEY);
