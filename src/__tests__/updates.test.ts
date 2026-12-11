import { autoActualizar } from '../updates';
import type { UpdatesLike } from '../updates';

const mk = (o: Partial<UpdatesLike> = {}): UpdatesLike & { reloadAsync: jest.Mock } => ({
  isEnabled: true,
  checkForUpdateAsync: async () => ({ isAvailable: true }),
  fetchUpdateAsync: async () => ({}),
  reloadAsync: jest.fn(async () => {}),
  ...o,
}) as UpdatesLike & { reloadAsync: jest.Mock };

describe('autoActualizar', () => {
  it('descarga y recarga si hay actualización', async () => {
    const u = mk();
    expect(await autoActualizar(u)).toBe(true);
    expect(u.reloadAsync).toHaveBeenCalledTimes(1);
  });
  it('no recarga si no hay actualización', async () => {
    const u = mk({ checkForUpdateAsync: async () => ({ isAvailable: false }) });
    expect(await autoActualizar(u)).toBe(false);
    expect(u.reloadAsync).not.toHaveBeenCalled();
  });
  it('falla en silencio sin red', async () => {
    const u = mk({ checkForUpdateAsync: async () => { throw new Error('offline'); } });
    expect(await autoActualizar(u)).toBe(false);
    expect(u.reloadAsync).not.toHaveBeenCalled();
  });
  it('no hace nada si expo-updates está desactivado o no existe', async () => {
    expect(await autoActualizar(mk({ isEnabled: false }))).toBe(false);
    expect(await autoActualizar(null)).toBe(false);
  });
  it('se rinde si tarda demasiado', async () => {
    const u = mk({ checkForUpdateAsync: () => new Promise(() => {}) });
    expect(await autoActualizar(u, 20)).toBe(false);
  });
});
