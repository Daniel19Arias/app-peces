import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Image, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { agrupaPorMes, crearFoto, editaFoto, fechaFoto, FILTRO_INICIAL, filtraFotos, MAX_NOTA, MAX_TITULO, parejaComparar } from '../logic';
import type { FiltroFoto, Foto, RangoFoto } from '../logic';
import { cargarFoto, guardarFoto, MAX_FOTO_CHARS } from '../storage';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { FadeIn } from '../components/Motion';
import { ImageViewer, type FotoVisor } from '../components/ImageViewer';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { T, txAhora, useI18n } from '../i18n';

const RANGOS: { value: RangoFoto; label: string }[] = [
  { value: 'todo', label: T('Todas') }, { value: '30d', label: T('30 días') }, { value: '90d', label: T('3 meses') }, { value: 'anio', label: T('Este año') },
];

function confirma(titulo: string, mensaje: string, textoOk: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || window.confirm(`${titulo}\n${mensaje}`)) onOk();
    return;
  }
  Alert.alert(titulo, mensaje, [{ text: txAhora('Cancelar'), style: 'cancel' }, { text: textoOk, style: 'destructive', onPress: onOk }]);
}

function useUri(id: string) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => { let vivo = true; cargarFoto(id).then((u) => { if (vivo) setUri(u); }); return () => { vivo = false; }; }, [id]);
  return uri;
}

function Miniatura({ foto, seleccionando, marcada, onPress, onLongPress }: { foto: Foto; seleccionando: boolean; marcada: boolean; onPress: (uri: string | null) => void; onLongPress: () => void }) {
  const { tx } = useI18n();
  const uri = useUri(foto.id);
  const t = useTheme();
  const esc = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.spring(esc, { toValue: marcada ? 0.9 : 1, useNativeDriver: true, bounciness: 10, speed: 16 }).start(); }, [marcada, esc]);
  const s = useStyles((p) => ({
    box: { width: '100%', aspectRatio: 1, borderRadius: 14, overflow: 'hidden', backgroundColor: p.border },
    fecha: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)', paddingVertical: 3, paddingHorizontal: 4 },
    ft: { color: '#fff', fontSize: 10.5, fontWeight: '700', textAlign: 'center' },
    tt: { color: '#fff', fontSize: 10, textAlign: 'center' },
    check: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  }));
  return (
    <Animated.View style={[s.box, { transform: [{ scale: esc }] }]}>
      <Pressable style={{ flex: 1 }} onPress={() => onPress(uri)} onLongPress={onLongPress} accessibilityLabel={tx(marcada ? 'Foto del {fecha}, seleccionada' : 'Foto del {fecha}', { fecha: fechaFoto(foto.fecha) })}>
        {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%', opacity: marcada ? 0.6 : 1 }} resizeMode="cover" /> : null}
        <View style={s.fecha}>
          {foto.titulo ? <Text style={s.tt} numberOfLines={1}>{foto.titulo}</Text> : null}
          <Text style={s.ft}>{fechaFoto(foto.fecha)}</Text>
        </View>
        {seleccionando && (
          <View style={[s.check, { backgroundColor: marcada ? t.primary : 'rgba(0,0,0,0.35)' }]}>
            {marcada ? <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>✓</Text> : null}
          </View>
        )}
        {!seleccionando && foto.nota ? <Text style={{ position: 'absolute', top: 5, left: 6, fontSize: 12 }}>📝</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

function Lado({ foto, etiqueta }: { foto: Foto; etiqueta: string }) {
  const uri = useUri(foto.id);
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: '#fff', fontWeight: '800', textAlign: 'center', marginBottom: 6 }}>{etiqueta}</Text>
      <View style={{ aspectRatio: 3 / 4, borderRadius: 14, overflow: 'hidden', backgroundColor: '#222' }}>
        {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      </View>
      <Text style={{ color: '#ddd', fontSize: 12, textAlign: 'center', marginTop: 6 }}>{fechaFoto(foto.fecha)}</Text>
      {foto.titulo || foto.nota ? <Text style={{ color: '#aaa', fontSize: 11, textAlign: 'center', marginTop: 2 }} numberOfLines={3}>{foto.titulo ?? foto.nota}</Text> : null}
    </View>
  );
}

function ComparaModal({ par, onClose }: { par: [Foto, Foto] | null; onClose: () => void }) {
  const { tx } = useI18n();
  if (!par) return null;
  const { antes, despues, dias } = parejaComparar(par[0], par[1]);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', justifyContent: 'center', padding: 16 }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 14 }}>
          {dias === 0 ? tx('Mismo día') : tx(dias === 1 ? '{dias} día de diferencia' : '{dias} días de diferencia', { dias })}
        </Text>
        <View style={{ flexDirection: 'row', columnGap: 10 }}>
          <Lado foto={antes} etiqueta="ANTES" />
          <Lado foto={despues} etiqueta="DESPUÉS" />
        </View>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tx('Cerrar comparación')} style={{ alignSelf: 'center', marginTop: 20, paddingVertical: 10, paddingHorizontal: 28, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>{tx('Cerrar')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function EditaModal({ foto, onClose, onGuarda }: { foto: Foto | null; onClose: () => void; onGuarda: (f: Foto) => void }) {
  const { tx } = useI18n();
  const [titulo, setTitulo] = useState('');
  const [nota, setNota] = useState('');
  const t = useTheme();
  useEffect(() => { if (foto) { setTitulo(foto.titulo ?? ''); setNota(foto.nota); } }, [foto?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!foto) return null;
  const caja = { backgroundColor: t.surfaceAlt, borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 10, color: t.text, fontSize: 15, marginTop: 4 } as const;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: t.surface, borderRadius: 20, padding: 16 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', marginBottom: 10 }}>{tx('Foto del {fecha}', { fecha: fechaFoto(foto.fecha) })}</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700' }}>{tx('Título')}</Text>
          <TextInput style={caja} value={titulo} onChangeText={setTitulo} maxLength={MAX_TITULO} placeholder={tx('Ej.: Tras el cambio de agua')} placeholderTextColor={t.muted} accessibilityLabel={tx('Título de la foto')} />
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700', marginTop: 10 }}>Nota ({nota.length}/{MAX_NOTA})</Text>
          <TextInput style={[caja, { minHeight: 70, textAlignVertical: 'top' }]} value={nota} onChangeText={setNota} maxLength={MAX_NOTA} multiline placeholder={tx('Algo que quieras recordar')} placeholderTextColor={t.muted} accessibilityLabel={tx('Nota de la foto')} />
          <View style={{ flexDirection: 'row', columnGap: 10, marginTop: 14 }}>
            <View style={{ flex: 1 }}><Button label={tx('Cancelar')} small kind="ghost" onPress={onClose} /></View>
            <View style={{ flex: 1 }}><Button label={tx('Guardar')} small onPress={() => { onGuarda(editaFoto(foto, titulo, nota)); onClose(); }} /></View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Álbum del acuario: cuadrícula por meses, filtros y orden, notas, selección para borrar/comparar y visor con papelera. */
export function AlbumCard({ tank }: { tank: TankState }) {
  const { tx, lang } = useI18n();
  const [visor, setVisor] = useState<{ foto: Foto; v: FotoVisor } | null>(null);
  const [edita, setEdita] = useState<Foto | null>(null);
  const [par, setPar] = useState<[Foto, Foto] | null>(null);
  const [aviso, setAviso] = useState('');
  const [filtro, setFiltro] = useState<FiltroFoto>(FILTRO_INICIAL);
  const [seleccion, setSeleccion] = useState<string[] | null>(null); // null = modo normal
  const s = useStyles((t) => ({
    mes: { color: t.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', marginTop: 12, marginBottom: 6 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    muted: { color: t.muted, fontSize: 13, lineHeight: 19 },
    barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
    txt: { color: t.text, fontSize: 14, fontWeight: '700' },
    busca: { backgroundColor: t.surfaceAlt, borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, color: t.text, fontSize: 14, marginTop: 8 },
  }));
  const t = useTheme();

  const visibles = useMemo(() => filtraFotos(tank.fotos, filtro, Date.now()), [tank.fotos, filtro]);
  const grupos = useMemo(() => agrupaPorMes(visibles, filtro.orden === 'antiguas'), [visibles, filtro.orden, lang]);
  const filtrando = filtro.rango !== 'todo' || filtro.texto.trim() !== '';

  async function anade(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]?.base64) return;
    const a = r.assets[0];
    const data = `data:${a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg'};base64,${a.base64}`;
    if (data.length > MAX_FOTO_CHARS) return setAviso(tx('La foto es demasiado grande para guardarla. Prueba con otra.'));
    const f = crearFoto(Date.now());
    if (!(await guardarFoto(f.id, data))) return setAviso(tx('No se pudo guardar la foto en el dispositivo.'));
    setAviso('');
    tank.anadirFoto(f);
    setEdita(f); // invita a ponerle título/nota (se puede cancelar)
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.25, base64: true, allowsEditing: true, aspect: [4, 3], exif: false };
  const camara = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setAviso(tx('Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.'));
    anade(await ImagePicker.launchCameraAsync(opts));
  };
  const galeria = async () => anade(await ImagePicker.launchImageLibraryAsync(opts));

  const marcadas = seleccion ?? [];
  const alternar = (id: string) => setSeleccion((sel) => (sel ?? []).includes(id) ? (sel ?? []).filter((x) => x !== id) : [...(sel ?? []), id]);
  const toque = (f: Foto, uri: string | null) => {
    if (seleccion) return alternar(f.id);
    if (uri) setVisor({ foto: f, v: { url: uri, titulo: f.titulo || `${tank.nombre} · ${fechaFoto(f.fecha)}` } });
  };
  const borraUna = (f: Foto) =>
    confirma('Borrar foto', tx('¿Borrar la foto del {fecha}? No se puede deshacer.', { fecha: fechaFoto(f.fecha) }), 'Borrar', () => { setVisor(null); tank.quitarFoto(f.id); });
  const borraSeleccion = () =>
    confirma(`Borrar ${marcadas.length} ${marcadas.length === 1 ? 'foto' : 'fotos'}`, tx('No se puede deshacer.'), 'Borrar', () => { tank.quitarFotos(marcadas); setSeleccion(null); });
  const comparar = () => {
    const [a, b] = marcadas.map((id) => tank.fotos.find((f) => f.id === id)).filter((f): f is Foto => !!f);
    if (a && b) setPar([a, b]);
  };

  return (
    <Card>
      <SectionTitle>{tx('🖼️ Álbum de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
      <View style={{ flexDirection: 'row', columnGap: 10 }}>
        <View style={{ flex: 1 }}><Button label={tx('📸 Hacer foto')} small onPress={camara} /></View>
        <View style={{ flex: 1 }}><Button label={tx('🖼️ Galería')} small kind="ghost" onPress={galeria} /></View>
      </View>
      {aviso ? <Text style={[s.muted, { marginTop: 8 }]}>⚠️ {aviso}</Text> : null}
      {tank.fotos.length === 0 && <Text style={[s.muted, { marginTop: 10 }]}>{tx('Aún no hay fotos. Súbelas de vez en cuando para ver cómo evoluciona tu acuario.')}</Text>}

      {tank.fotos.length > 0 && (
        <FadeIn>
          <TextInput style={s.busca} value={filtro.texto} onChangeText={(texto) => setFiltro({ ...filtro, texto })} placeholder={tx('🔍 Buscar en títulos y notas')} placeholderTextColor={t.muted} autoCorrect={false} accessibilityLabel={tx('Buscar fotos')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {RANGOS.map((r) => <Chip key={r.value} label={r.label} selected={filtro.rango === r.value} onPress={() => setFiltro({ ...filtro, rango: r.value })} />)}
          </View>
          <View style={s.barra}>
            {seleccion ? (
              <>
                <Text style={s.txt}>{marcadas.length === 0 ? tx('Toca fotos para elegirlas') : tx(marcadas.length === 1 ? '{n} seleccionada' : '{n} seleccionadas', { n: marcadas.length })}</Text>
                <Pressable onPress={() => setSeleccion(null)} accessibilityRole="button"><Text style={[s.txt, { color: t.primary }]}>{tx('Cancelar')}</Text></Pressable>
              </>
            ) : (
              <>
                <Pressable onPress={() => setFiltro({ ...filtro, orden: filtro.orden === 'recientes' ? 'antiguas' : 'recientes' })} accessibilityRole="button" accessibilityLabel={tx('Cambiar orden')}>
                  <Text style={[s.txt, { color: t.primary }]}>{filtro.orden === 'recientes' ? tx('↓ Más recientes') : tx('↑ Más antiguas')}</Text>
                </Pressable>
                <Pressable onPress={() => setSeleccion([])} accessibilityRole="button" accessibilityLabel={tx('Seleccionar fotos')}>
                  <Text style={[s.txt, { color: t.primary }]}>{tx('☑️ Seleccionar')}</Text>
                </Pressable>
              </>
            )}
          </View>
        </FadeIn>
      )}

      {tank.fotos.length > 0 && visibles.length === 0 && (
        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <Text style={s.muted}>{tx('Ninguna foto coincide con el filtro.')}</Text>
          {filtrando && <Chip label={tx('Quitar filtros')} onPress={() => setFiltro({ ...FILTRO_INICIAL, orden: filtro.orden })} />}
        </View>
      )}

      {grupos.map((g) => (
        <View key={g.clave}>
          <Text style={s.mes}>{g.titulo} · {g.fotos.length}</Text>
          <View style={s.grid}>
            {g.fotos.map((f, i) => (
              <FadeIn key={f.id} delay={Math.min(i, 8) * 30} style={{ width: '31.8%' }}>
                <Miniatura foto={f} seleccionando={!!seleccion} marcada={marcadas.includes(f.id)} onPress={(u) => toque(f, u)} onLongPress={() => { if (!seleccion) setSeleccion([f.id]); }} />
              </FadeIn>
            ))}
          </View>
        </View>
      ))}

      {seleccion && marcadas.length > 0 && (
        <FadeIn>
          <View style={{ flexDirection: 'row', columnGap: 10, marginTop: 14 }}>
            {marcadas.length === 2 && <View style={{ flex: 1 }}><Button label={tx('↔️ Comparar')} small kind="ghost" onPress={comparar} /></View>}
            <View style={{ flex: 1 }}>
              <Pressable onPress={borraSeleccion} accessibilityRole="button" accessibilityLabel={tx(marcadas.length === 1 ? 'Borrar {n} foto' : 'Borrar {n} fotos', { n: marcadas.length })} style={{ backgroundColor: t.incompatible.fg, paddingVertical: 8, borderRadius: 14, alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>🗑️ Borrar ({marcadas.length})</Text>
              </Pressable>
            </View>
          </View>
        </FadeIn>
      )}
      {tank.fotos.length > 0 && !seleccion && <Text style={[s.muted, { marginTop: 10 }]}>{tx('Toca una foto para verla, editarla o borrarla. Con «Seleccionar» puedes borrar varias o comparar dos (antes y después).')}</Text>}

      <ImageViewer
        foto={visor?.v ?? null}
        onClose={() => setVisor(null)}
        onBorrar={visor ? () => borraUna(visor.foto) : undefined}
        onEditar={visor ? () => { const f = visor.foto; setVisor(null); setEdita(f); } : undefined}
        pie={visor?.foto.nota ? <Text style={{ color: '#ddd', fontSize: 13, textAlign: 'center', marginTop: 4 }}>{visor.foto.nota}</Text> : null}
      />
      <EditaModal foto={edita} onClose={() => setEdita(null)} onGuarda={tank.editarFoto} />
      <ComparaModal par={par} onClose={() => setPar(null)} />
    </Card>
  );
}
