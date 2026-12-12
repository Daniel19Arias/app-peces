import { useState } from 'react';
import { ActivityIndicator, Image, Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { DEMO_TIRA, PARAMS, PARAMS_TIRA, paramInfo, valoresAGuardar } from '../logic';
import type { LecturaTira, ParamId } from '../logic';
import { Button, Card, Chip, Stepper } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

const URL_IDENTIFICAR = process.env.EXPO_PUBLIC_IDENTIFY_URL || 'https://app-peces.vercel.app/api/identify';

type Estado =
  | { fase: 'inicio' }
  | { fase: 'previa'; uri: string; base64: string; mime: string }
  | { fase: 'analizando'; uri: string }
  | { fase: 'resultado'; uri?: string; demo: boolean }
  | { fase: 'error'; uri?: string; mensaje: string; sinServicio?: boolean };

/** Leer una tira reactiva con la cámara. Lo leído NO se guarda hasta que el usuario lo revisa y lo confirma. */
export default function StripModal({ visible, onClose, tank }: { visible: boolean; onClose: () => void; tank: TankState }) {
  const { tx, lang } = useI18n();
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const [lectura, setLectura] = useState<LecturaTira>({});
  const [incluir, setIncluir] = useState<ParamId[]>([]);
  const s = useStyles((t) => ({
    safe: { flex: 1, backgroundColor: t.bg },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
    title: { fontSize: 20, fontWeight: '900', color: t.text },
    foto: { width: '100%', height: 240, borderRadius: 16, marginBottom: 12, backgroundColor: t.border },
    txt: { color: t.text, fontSize: 14.5, lineHeight: 21, marginBottom: 12 },
    muted: { color: t.muted, fontSize: 13, lineHeight: 19 },
    demo: { backgroundColor: '#FEF3C7', borderRadius: 12, padding: 10, marginBottom: 12 },
    demoTxt: { color: '#92400E', fontWeight: '800', fontSize: 13 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  }));

  const cierra = () => { setSt({ fase: 'inicio' }); setLectura({}); setIncluir([]); onClose(); };
  const muestra = (l: LecturaTira, uri: string | undefined, demo: boolean) => {
    setLectura(l);
    setIncluir(PARAMS_TIRA.filter((id) => typeof l[id] === 'number'));
    setSt({ fase: 'resultado', uri, demo });
  };

  function previa(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (!a.base64) return setSt({ fase: 'error', uri: a.uri, mensaje: tx('No se pudo leer la foto. Prueba con otra.') });
    setSt({ fase: 'previa', uri: a.uri, base64: a.base64, mime: a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg' });
  }

  async function analiza(a: { uri: string; base64: string; mime: string }) {
    setSt({ fase: 'analizando', uri: a.uri });
    try {
      const res = await fetch(`${URL_IDENTIFICAR}?idioma=${lang}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imagen: a.base64, categoria: 'tira', tipo: a.mime, idioma: lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setSt({ fase: 'error', uri: a.uri, mensaje: data.mensaje || tx('No se pudo leer la tira.'), sinServicio: res.status === 503 || res.status === 404 });
      const v = (data.valores && typeof data.valores === 'object' ? data.valores : {}) as LecturaTira;
      if (!data.legible || !Object.keys(v).length) return setSt({ fase: 'error', uri: a.uri, mensaje: tx('No he podido leer la tira con seguridad. Prueba con buena luz, la tira junto a la tabla de colores del envase y sin sombras.') });
      muestra(v, a.uri, false);
    } catch {
      setSt({ fase: 'error', uri: a.uri, mensaje: tx('No hay conexión con el servicio de lectura.'), sinServicio: true });
    }
  }

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: false, exif: false };
  async function camara() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setSt({ fase: 'error', mensaje: tx('Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.') });
    previa(await ImagePicker.launchCameraAsync(opts));
  }
  const galeria = async () => previa(await ImagePicker.launchImageLibraryAsync(opts));

  const guardar = () => {
    const valores = valoresAGuardar(lectura, incluir);
    if (!Object.keys(valores).length) return;
    tank.anadirRegistro({ fecha: Date.now(), valores });
    cierra();
  };
  const alterna = (id: ParamId) => setIncluir((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  const uri = st.fase === 'inicio' ? undefined : st.uri;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={cierra}>
      <SafeAreaView style={s.safe}>
        <View style={s.top}>
          <Text style={s.title}>{tx('🧪 Leer tira reactiva')}</Text>
          <Button label={tx('Cerrar')} kind="ghost" small onPress={cierra} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          {uri ? <Image source={{ uri }} style={s.foto} resizeMode="contain" /> : null}

          {st.fase === 'inicio' && (
            <>
              <Text style={s.txt}>{tx('Haz una foto a la tira mojada junto a la tabla de colores del envase. Leo los valores y tú los revisas y corriges antes de guardarlos en el diario.')}</Text>
              <Button label={tx('📸 Hacer foto')} onPress={camara} />
              <View style={{ height: 10 }} />
              <Button label={tx('🖼️ Elegir de la galería')} kind="ghost" onPress={galeria} />
              <View style={{ height: 10 }} />
              <Button label={tx('Ver ejemplo (modo demo)')} kind="ghost" small onPress={() => muestra(DEMO_TIRA, undefined, true)} />
              <Text style={[s.muted, { marginTop: 14 }]}>{tx('La foto se envía de forma segura para leerla y no se guarda. Los colores en foto engañan con la luz: el resultado es orientativo, compáralo con la tabla del envase.')}</Text>
            </>
          )}

          {st.fase === 'previa' && (
            <>
              <Text style={s.txt}>{tx('Revisa la foto. Si se ve bien la tira y la tabla de colores, pulsa «Leer la tira».')}</Text>
              <Button label={tx('🔍 Leer la tira')} onPress={() => analiza(st)} />
              <View style={{ height: 10 }} />
              <Button label={tx('Elegir otra foto')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </>
          )}

          {st.fase === 'analizando' && (
            <View style={{ alignItems: 'center', padding: 20 }}>
              <ActivityIndicator size="large" />
              <Text style={[s.muted, { marginTop: 10 }]}>{tx('Leyendo la tira…')}</Text>
            </View>
          )}

          {st.fase === 'error' && (
            <Card>
              <Text style={s.txt}>⚠️ {st.mensaje}</Text>
              {st.sinServicio && (
                <>
                  <Button label={tx('Ver ejemplo (modo demo)')} onPress={() => muestra(DEMO_TIRA, st.uri, true)} />
                  <View style={{ height: 8 }} />
                </>
              )}
              <Button label={tx('Intentar otra foto')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </Card>
          )}

          {st.fase === 'resultado' && (
            <>
              {st.demo && (
                <View style={s.demo}><Text style={s.demoTxt}>{tx('🧪 MODO DEMO: estos valores son de ejemplo y NO vienen de tu foto.')}</Text></View>
              )}
              <Text style={s.txt}>{tx('Esto es lo que he leído. Corrige lo que no coincida con la tabla del envase y desmarca lo que no quieras guardar:')}</Text>
              {PARAMS_TIRA.filter((id) => typeof lectura[id] === 'number').map((id) => {
                const p = paramInfo(id);
                return (
                  <Card key={id} tone={incluir.includes(id) ? 'accent' : 'plain'}>
                    <Stepper label={`${p.emoji} ${tx(p.nombre)}`} value={lectura[id] as number} unit={p.unidad} step={p.paso} min={p.min} max={p.max} decimals={p.decimales} onChange={(v) => setLectura((o) => ({ ...o, [id]: v }))} />
                    <View style={s.wrap}><Chip label={incluir.includes(id) ? tx('✔ Se guardará') : tx('No se guardará')} selected={incluir.includes(id)} onPress={() => alterna(id)} /></View>
                  </Card>
                );
              })}
              <Button label={tx('Guardar en el diario ({incluir})', { incluir: incluir.length })} onPress={guardar} />
              <View style={{ height: 8 }} />
              <Button label={tx('Probar con otra foto')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
