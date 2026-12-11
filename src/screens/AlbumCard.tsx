import { useEffect, useState } from 'react';
import { Alert, Image, Platform, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { agrupaPorMes, crearFoto, fechaFoto } from '../logic';
import type { Foto } from '../logic';
import { cargarFoto, guardarFoto, MAX_FOTO_CHARS } from '../storage';
import { Button, Card, SectionTitle } from '../components/ui';
import { ImageViewer, type FotoVisor } from '../components/ImageViewer';
import { useStyles } from '../theme';
import type { TankState } from './tankState';

function Miniatura({ foto, onPress }: { foto: Foto; onPress: (uri: string) => void }) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => { let vivo = true; cargarFoto(foto.id).then((u) => { if (vivo) setUri(u); }); return () => { vivo = false; }; }, [foto.id]);
  const s = useStyles((t) => ({
    box: { width: '31.5%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: t.border, marginBottom: 6, marginRight: '2%' },
    fecha: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)', paddingVertical: 2 },
    ft: { color: '#fff', fontSize: 10.5, fontWeight: '700', textAlign: 'center' },
  }));
  return (
    <Pressable style={s.box} disabled={!uri} onPress={() => uri && onPress(uri)} accessibilityLabel={`Foto del ${fechaFoto(foto.fecha)}`}>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      <View style={s.fecha}><Text style={s.ft}>{fechaFoto(foto.fecha)}</Text></View>
    </Pressable>
  );
}

/** Álbum del acuario: fotos con fecha, agrupadas por mes. Cada imagen se guarda aparte en el dispositivo. */
export function AlbumCard({ tank }: { tank: TankState }) {
  const [visor, setVisor] = useState<FotoVisor | null>(null);
  const [aviso, setAviso] = useState('');
  const s = useStyles((t) => ({
    mes: { color: t.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', marginTop: 10, marginBottom: 6 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    muted: { color: t.muted, fontSize: 13, lineHeight: 19 },
  }));

  async function anade(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]?.base64) return;
    const a = r.assets[0];
    const data = `data:${a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg'};base64,${a.base64}`;
    if (data.length > MAX_FOTO_CHARS) return setAviso('La foto es demasiado grande para guardarla. Prueba con otra.');
    const f = crearFoto(Date.now());
    if (!(await guardarFoto(f.id, data))) return setAviso('No se pudo guardar la foto en el dispositivo.');
    setAviso('');
    tank.anadirFoto(f);
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.25, base64: true, allowsEditing: true, aspect: [4, 3], exif: false };
  const camara = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setAviso('Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.');
    anade(await ImagePicker.launchCameraAsync(opts));
  };
  const galeria = async () => anade(await ImagePicker.launchImageLibraryAsync(opts));

  const abre = (f: Foto, uri: string) => setVisor({ url: uri, titulo: `${tank.nombre} · ${fechaFoto(f.fecha)}` });
  const borra = (f: Foto) => {
    if (Platform.OS === 'web') return tank.quitarFoto(f.id);
    Alert.alert('Borrar foto', `¿Borrar la foto del ${fechaFoto(f.fecha)}?`, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Borrar', style: 'destructive', onPress: () => tank.quitarFoto(f.id) }]);
  };

  return (
    <Card>
      <SectionTitle>🖼️ Álbum de «{tank.nombre}»</SectionTitle>
      <View style={{ flexDirection: 'row', columnGap: 10 }}>
        <View style={{ flex: 1 }}><Button label="📸 Hacer foto" small onPress={camara} /></View>
        <View style={{ flex: 1 }}><Button label="🖼️ Galería" small kind="ghost" onPress={galeria} /></View>
      </View>
      {aviso ? <Text style={[s.muted, { marginTop: 8 }]}>⚠️ {aviso}</Text> : null}
      {tank.fotos.length === 0 && <Text style={[s.muted, { marginTop: 10 }]}>Aún no hay fotos. Súbelas de vez en cuando para ver cómo evoluciona tu acuario.</Text>}
      {agrupaPorMes(tank.fotos).map((g) => (
        <View key={g.clave}>
          <Text style={s.mes}>{g.titulo}</Text>
          <View style={s.grid}>
            {g.fotos.map((f) => (
              <Pressable key={f.id} style={{ width: '31.5%', marginRight: '2%' }} onLongPress={() => borra(f)}>
                <Miniatura foto={f} onPress={(u) => abre(f, u)} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {tank.fotos.length > 0 && <Text style={s.muted}>Toca una foto para verla grande; mantén pulsada una foto para borrarla.</Text>}
      <ImageViewer foto={visor} onClose={() => setVisor(null)} />
    </Card>
  );
}
