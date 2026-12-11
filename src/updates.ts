/**
 * Al abrir la app: busca una actualización EAS Update, la descarga y recarga sola.
 * Falla en silencio (sin red, Expo Go, desarrollo, web…): la app sigue con la versión actual.
 */
export interface UpdatesLike {
  isEnabled: boolean;
  checkForUpdateAsync: () => Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync: () => Promise<unknown>;
  reloadAsync: () => Promise<void>;
}

/** Devuelve true si se aplicó una actualización (la app se recarga). Límite de tiempo para no colgar el arranque. */
export async function autoActualizar(U: UpdatesLike | null, limiteMs = 8000): Promise<boolean> {
  if (!U || !U.isEnabled) return false;
  const trabajo = (async () => {
    const r = await U.checkForUpdateAsync();
    if (!r.isAvailable) return false;
    await U.fetchUpdateAsync();
    await U.reloadAsync();
    return true;
  })();
  let id: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<boolean>((res) => { id = setTimeout(() => res(false), limiteMs); });
  try {
    return await Promise.race([trabajo, limite]);
  } catch {
    return false;
  } finally {
    clearTimeout(id);
  }
}

export function cargarUpdates(): UpdatesLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-updates') as UpdatesLike;
  } catch {
    return null;
  }
}
