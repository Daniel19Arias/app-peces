import { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { MOTIVOS_DENUNCIA, aCompartido, crearApiSupabase, filtraBloqueados, importarCompartido } from '../logic';
import type { ComunidadApi, MotivoDenuncia, PublicacionComunidad } from '../logic';
import { guardarAlias, leerAlias, sesionParaComunidad } from '../cloud';
import { setSesionNube, useSesionNube } from '../sesionNube';
import { useStyles } from '../theme';
import type { TankState } from '../screens/tankState';
import { Button, Card, Chip, SectionTitle } from './ui';
import { T, useI18n } from '../i18n';

const MOTIVO_TXT: Record<MotivoDenuncia, string> = {
  ofensivo: T('Ofensivo o inapropiado'), spam: T('Spam'), falso: T('Información falsa o engañosa'), otro: T('Otro motivo'),
};

/** Comunidad: comparte tu acuario y copia los de otros. Solo aparece con sesión en la nube. */
export function ComunidadCard({ tank, api: apiProp }: { tank: TankState; api?: ComunidadApi }) {
  const { tx } = useI18n();
  const sesion = useSesionNube();
  // Al abrir y cada vez que cambia el estado de la nube, se actualiza la sesión de la comunidad.
  useEffect(() => { sesionParaComunidad().then(setSesionNube).catch(() => {}); }, [tank.nubeEstado]);
  const api = useMemo(() => apiProp ?? (sesion ? crearApiSupabase(sesion) : null), [apiProp, sesion]);
  const [lista, setLista] = useState<PublicacionComunidad[]>([]);
  const [publicados, setPublicados] = useState<string[]>([]);
  const [likes, setLikes] = useState<string[]>([]);
  const [bloqueados, setBloqueados] = useState<string[]>([]);
  const [alias, setAlias] = useState('');
  useEffect(() => { leerAlias().then(setAlias); }, []);
  const [denunciando, setDenunciando] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const s = useStyles((t) => ({
    meta: { color: t.muted, fontSize: 13, lineHeight: 18, marginTop: 6 },
    item: { borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, marginTop: 10 },
    nombre: { color: t.text, fontWeight: '800', fontSize: 15 },
    in: { borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 8, color: t.text, backgroundColor: t.surfaceAlt, fontSize: 14, minWidth: 120, flexGrow: 1 },
    fila: { flexDirection: 'row', alignItems: 'center', marginTop: 8, columnGap: 8, flexWrap: 'wrap' },
  }));

  const recargar = useCallback(async () => {
    if (!api) return;
    setCargando(true);
    try {
      const [l, p, k, b] = await Promise.all([api.listar(), api.misPublicados(), api.misLikes(), api.misBloqueados()]);
      setLista(filtraBloqueados(l, b, sesion?.userId ?? '')); setPublicados(p); setLikes(k); setBloqueados(b); setMsg(null);
    } catch {
      setMsg(tx('No se pudo cargar la comunidad. Inténtalo más tarde.'));
    } finally { setCargando(false); }
  }, [api, sesion?.userId]);
  useEffect(() => { recargar(); }, [recargar]);

  if (!api) return null; // sin sesión en la nube: la app sigue igual, sin comunidad

  const compartido = publicados.includes(tank.acuarioActivo.id);
  const accion = async (f: () => Promise<void>, ok: string) => {
    try { await f(); setMsg(ok); await recargar(); } catch { setMsg(tx('No se pudo completar la acción.')); }
  };

  return (
    <Card>
      <SectionTitle>👥 Comunidad</SectionTitle>
      <Text style={s.meta}>{tx('Comparte la configuración de «{nombre}» (agua, peces, plantas y mapa). Tu diario, fotos y avisos no se comparten.', { nombre: tank.nombre })}</Text>
      <View style={s.fila}>
        {compartido ? (
          <>
            <Button small label={tx('Actualizar lo compartido')} onPress={() => accion(() => api.publicar(tank.acuarioActivo.id, aCompartido(tank.acuarioActivo)), 'Actualizado.')} />
            <Button small kind="ghost" label={tx('Dejar de compartir')} onPress={() => accion(() => api.dejarDeCompartir(tank.acuarioActivo.id), tx('Ya no está compartido.'))} />
          </>
        ) : (
          <Button small label={tx('Compartir mi acuario')} onPress={() => accion(() => api.publicar(tank.acuarioActivo.id, aCompartido(tank.acuarioActivo)), tx('Compartido con la comunidad.'))} />
        )}
      </View>
      <View style={s.fila}>
        <TextInput style={s.in} value={alias} onChangeText={setAlias} maxLength={40} placeholder={tx('Tu alias público')} autoCapitalize="none" />
        <Button small kind="ghost" label={tx('Guardar alias')} onPress={async () => { await guardarAlias(alias); setSesionNube(await sesionParaComunidad()); setMsg(tx('Alias guardado. Se usará al compartir (tu correo nunca se muestra).')); }} />
      </View>
      <Text style={s.meta}>{tx('Comparte solo contenido apropiado. No se toleran contenidos ofensivos ni abusivos: puedes denunciar o bloquear desde cada publicación y los revisamos en 24 horas.')}</Text>
      {msg && <Text style={s.meta}>{msg}</Text>}
      {cargando && lista.length === 0 && <Text style={s.meta}>{tx('Cargando…')}</Text>}
      {lista.map((p) => {
        const meGusta = likes.includes(p.id);
        const a = p.acuario;
        return (
          <View key={p.id} style={s.item}>
            <Text style={s.nombre}>{a.nombre}</Text>
            <Text style={s.meta}>
              {tx('por {autor} · {tipo} · {litros} L · {peces} especies · {plantas} plantas', { autor: p.autor, tipo: tx(a.tipo === 'marina' ? '🌊 marino' : '💧 dulce'), litros: a.litros, peces: a.peces.length, plantas: a.plantas.length })}
            </Text>
            <View style={s.fila}>
              <Chip label={`${meGusta ? '❤️' : '🤍'} ${p.likes}`} selected={meGusta} onPress={() => accion(() => (meGusta ? api.quitarLike(p.id) : api.darLike(p.id)), '')} />
              <Button small kind="ghost" label={tx('Copiar a mis acuarios')} onPress={() => { tank.importarAcuario(importarCompartido(a)); setMsg(tx('«{nombre}» copiado a tus acuarios.', { nombre: a.nombre })); }} />
              {p.owner !== sesion?.userId && (
                <>
                  <Button small kind="ghost" label={tx('🚩 Denunciar')} onPress={() => setDenunciando(denunciando === p.id ? null : p.id)} />
                  <Button small kind="ghost" label={tx('🚫 Bloquear a {autor}', { autor: p.autor })} onPress={() => accion(() => api.bloquear(p.owner), tx('Usuario bloqueado. Ya no verás sus publicaciones.'))} />
                </>
              )}
            </View>
            {denunciando === p.id && (
              <View style={s.fila}>
                <Text style={s.meta}>{tx('¿Por qué la denuncias?')}</Text>
                {MOTIVOS_DENUNCIA.map((m) => (
                  <Chip key={m} label={MOTIVO_TXT[m]} onPress={() => { setDenunciando(null); accion(() => api.denunciar(p.id, m), tx('Gracias. La hemos ocultado para ti y la revisaremos.')); }} />
                ))}
              </View>
            )}
          </View>
        );
      })}
      {!cargando && lista.length === 0 && !msg && <Text style={s.meta}>{tx('Aún no hay acuarios compartidos.')}</Text>}
    </Card>
  );
}
