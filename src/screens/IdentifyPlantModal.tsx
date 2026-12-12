import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { PLANTS, plantFit } from '..';
import { PlantPhoto } from '../components/FishPhoto';
import { DEMO_PLANTAS, enlazaTodasPlantas, limpiaCandidatas, type ResultadoPlanta } from '../logic/identify';
import { Button, Card, Chip } from '../components/ui';
import { ImageViewer } from '../components/ImageViewer';
import { ConfianzaAviso, etiquetaConfianza } from '../components/ConfianzaAviso';
import { useStyles } from '../theme';
import type { Plant } from '../types';
import type { TankState } from './tankState';
import { PlantCard } from './PlantCard';
import { T, nom, useI18n } from '../i18n';

const URL_IDENTIFICAR = process.env.EXPO_PUBLIC_IDENTIFY_URL || 'https://app-peces.vercel.app/api/identify';

type Estado =
  | { fase: 'inicio' }
  | { fase: 'previa'; uri: string; base64: string; mime: string }
  | { fase: 'analizando'; uri: string }
  | { fase: 'resultado'; uri?: string; demo: boolean; items: ResultadoPlanta[]; observacion?: string }
  | { fase: 'error'; uri?: string; mensaje: string; sinServicio?: boolean };

const FIT = {
  ideal: T('✔ Sí, encaja: está dentro de los rangos de tu agua.'),
  aceptable: T('≈ Aceptable: algún valor de tu agua se sale un poco de su rango; vigílala.'),
  'no-apta': T('✖ No encaja: tu agua está lejos de lo que necesita esta planta.'),
} as const;

function FitBox({ p, tank }: { p: Plant; tank: TankState }) {
  const { tx } = useI18n();
  const [ver, setVer] = useState(false);
  const f = plantFit(tank.tank.agua, p);
  return (
    <Card>
      <Button label={tx('¿Encaja en mi acuario?')} kind="ghost" small onPress={() => setVer((v) => !v)} />
      {ver && <Text style={{ marginTop: 10, fontSize: 14.5, lineHeight: 21 }}>{tx(FIT[f])}{'\n'}{tx('Se compara con tu agua ({temperatura} °C, pH {ph}, GH {gh}).', { temperatura: tank.temperatura, ph: tank.ph.toFixed(1), gh: tank.gh })}</Text>}
    </Card>
  );
}

export default function IdentifyPlantModal({ visible, onClose, tank }: { visible: boolean; onClose: () => void; tank: TankState }) {
  const { tx, lang } = useI18n();
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const [elegida, setElegida] = useState<number | null>(null);
  const [grande, setGrande] = useState(false);
  const s = useStyles((t) => ({
    safe: { flex: 1, backgroundColor: t.bg },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
    title: { fontSize: 20, fontWeight: '900', color: t.text },
    foto: { width: '100%', height: 220, borderRadius: 16, marginBottom: 12, backgroundColor: t.border },
    txt: { color: t.text, fontSize: 14.5, lineHeight: 21, marginBottom: 12 },
    muted: { color: t.muted, fontSize: 13, lineHeight: 19 },
    demo: { backgroundColor: '#FEF3C7', borderRadius: 12, padding: 10, marginBottom: 12 },
    demoTxt: { color: '#92400E', fontWeight: '800', fontSize: 13 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    nom: { fontSize: 16, fontWeight: '800', color: t.text },
    sci: { fontStyle: 'italic', color: t.muted, fontSize: 13 },
    pct: { fontSize: 15, fontWeight: '900', color: t.primary },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  }));

  const cierra = () => { setGrande(false); setSt({ fase: 'inicio' }); setElegida(null); onClose(); };
  const muestraDemo = (uri?: string) => { setElegida(null); setSt({ fase: 'resultado', uri, demo: true, items: enlazaTodasPlantas(DEMO_PLANTAS, PLANTS) }); };

  /** Tras elegir/hacer la foto se muestra primero para que el usuario la revise; solo se envía al pulsar «Analizar». */
  function previa(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (!a.base64) return setSt({ fase: 'error', uri: a.uri, mensaje: tx('No se pudo leer la foto. Prueba con otra.') });
    setElegida(null);
    setSt({ fase: 'previa', uri: a.uri, base64: a.base64, mime: a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg' });
  }

  async function analiza(a: { uri: string; base64: string; mime: string }) {
    setElegida(null);
    setSt({ fase: 'analizando', uri: a.uri });
    try {
      const res = await fetch(`${URL_IDENTIFICAR}?idioma=${lang}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imagen: a.base64, categoria: 'planta', tipo: a.mime, idioma: lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setSt({ fase: 'error', uri: a.uri, mensaje: data.mensaje || tx('No se pudo identificar la planta.'), sinServicio: res.status === 503 || res.status === 404 });
      setSt({ fase: 'resultado', uri: a.uri, demo: false, items: enlazaTodasPlantas(limpiaCandidatas(data.candidatas), PLANTS), observacion: typeof data.observacion === 'string' ? data.observacion : undefined });
    } catch {
      setSt({ fase: 'error', uri: a.uri, mensaje: tx('No hay conexión con el servicio de identificación.'), sinServicio: true });
    }
  }

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: false, exif: false };
  async function camara() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setSt({ fase: 'error', mensaje: tx('Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.') });
    previa(await ImagePicker.launchCameraAsync({ ...opts, allowsEditing: true, aspect: [4, 3] }));
  }
  const galeria = async () => previa(await ImagePicker.launchImageLibraryAsync(opts));

  const uri = st.fase === 'inicio' ? undefined : st.uri;
  const elegido = st.fase === 'resultado' && elegida !== null ? st.items[elegida] : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={cierra}>
      <SafeAreaView style={s.safe}>
        <View style={s.top}>
          <Text style={s.title}>{tx('📷 Identificar pez por foto')}</Text>
          <Button label={tx('Cerrar')} kind="ghost" small onPress={cierra} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          {uri ? (
            <Pressable onPress={() => setGrande(true)} accessibilityRole="imagebutton" accessibilityLabel={tx('Abrir mi foto en grande')}>
              <Image source={{ uri }} style={s.foto} resizeMode="cover" />
            </Pressable>
          ) : null}

          {st.fase === 'inicio' && (
            <>
              <Text style={s.txt}>{tx('Haz una foto a tu planta o elige una de la galería. Te diré las 2 o 3 plantas más probables y tú confirmas cuál es.')}</Text>
              <Button label={tx('📸 Hacer foto')} onPress={camara} />
              <View style={{ height: 10 }} />
              <Button label={tx('🖼️ Elegir de la galería')} kind="ghost" onPress={galeria} />
              <View style={{ height: 10 }} />
              <Button label={tx('Ver ejemplo (modo demo)')} kind="ghost" small onPress={() => muestraDemo()} />
              <Text style={[s.muted, { marginTop: 14 }]}>{tx('La foto se envía de forma segura para analizarla y no se guarda. El resultado es orientativo: confirma siempre que sea tu planta.')}</Text>
            </>
          )}

          {st.fase === 'previa' && (
            <>
              <Text style={s.txt}>{tx('Revisa la foto. Si es la correcta, pulsa «Analizar»; si no, elige otra.')}</Text>
              <Button label={tx('🔍 Analizar esta foto')} onPress={() => analiza(st)} />
              <View style={{ height: 10 }} />
              <Button label={tx('Elegir otra foto')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </>
          )}

          {st.fase === 'analizando' && (
            <View style={{ alignItems: 'center', padding: 20 }}>
              <ActivityIndicator size="large" />
              <Text style={[s.muted, { marginTop: 10 }]}>{tx('Analizando la foto…')}</Text>
            </View>
          )}

          {st.fase === 'error' && (
            <Card>
              <Text style={s.txt}>⚠️ {st.mensaje}</Text>
              {st.sinServicio && (
                <>
                  <Text style={s.muted}>{tx('Todavía no está activado el servicio real. Mientras tanto puedes ver cómo funciona con un ejemplo.')}</Text>
                  <View style={{ height: 10 }} />
                  <Button label={tx('Ver ejemplo (modo demo)')} onPress={() => muestraDemo(st.uri)} />
                  <View style={{ height: 8 }} />
                </>
              )}
              <Button label={tx('Intentar otra foto')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </Card>
          )}

          {st.fase === 'resultado' && (
            <>
              {st.demo && (
                <View style={s.demo}>
                  <Text style={s.demoTxt}>{tx('🧪 MODO DEMO: estos resultados son de ejemplo y NO vienen de tu foto.')}</Text>
                </View>
              )}
              {!st.demo && st.observacion ? <Text style={[s.txt, { marginBottom: 8 }]}>💬 {st.observacion}</Text> : null}
              {st.items.length === 0 ? (
                <Card><Text style={s.txt}>{tx('No identificado: no estoy lo bastante seguro de qué planta es (o no es ninguna de las de la base de datos). Prefiero no adivinar. Prueba con otra foto más cerca, enfocada y con buena luz.')}</Text></Card>
              ) : (
                <>
                  <ConfianzaAviso confianza={st.items[0].confianza} demo={st.demo} />
                  <Text style={s.txt}>{tx('Estas son las más probables. Toca la que sea tu planta para confirmarla:')}</Text>
                </>
              )}
              {st.items.map((it, i) => (
                <Card key={i} tone={elegida === i ? 'accent' : 'plain'}>
                  <View style={s.row}>
                    {it.planta && <View style={{ marginRight: 10 }}><PlantPhoto plant={it.planta} size={52} radius={12} /></View>}
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={s.nom}>{it.planta ? nom(it.planta) : tx(it.nombreComun)}</Text>
                      <Text style={s.sci}>{it.nombreCientifico}</Text>
                    </View>
                    <Text style={s.pct}>{etiquetaConfianza(it.confianza)}</Text>
                  </View>
                  <View style={s.wrap}>
                    {it.planta ? <Chip label={tx('✔ En la base de datos')} tone="ok" /> : <Chip label={tx('No está en la base de datos')} tone="aviso" />}
                  </View>
                  <View style={{ marginTop: 10, flexDirection: 'row', columnGap: 8 }}>
                    {uri && !st.demo ? <Button label={tx('🔍 Ver mi foto')} small kind="ghost" onPress={() => setGrande(true)} /> : null}
                    <Button label={elegida === i ? tx('✔ Confirmado') : tx('Es este')} small kind={elegida === i ? 'primary' : 'ghost'} onPress={() => setElegida(i)} />
                  </View>
                </Card>
              ))}
              {elegido && (elegido.planta ? (
                <>
                  <Text style={[s.title, { marginVertical: 8 }]}>{tx('Ficha de la planta')}</Text>
                  <FitBox p={elegido.planta} tank={tank} />
                  <PlantCard p={elegido.planta} tank={tank} />
                </>
              ) : (
                <Card>
                  <Text style={s.txt}>
                    {tx('🔎 «{nombre}» ({sci}) no está todavía en la base de datos de la app ({n} plantas), así que no tengo datos de temperatura, pH ni luz para ella. No los voy a inventar: consulta una fuente fiable antes de comprarla.', { nombre: tx(elegido.nombreComun), sci: elegido.nombreCientifico, n: PLANTS.length })}
                  </Text>
                </Card>
              ))}
              <View style={{ height: 8 }} />
              <Button label={tx('Probar con otra foto')} kind="ghost" onPress={() => { setElegida(null); setSt({ fase: 'inicio' }); }} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <ImageViewer foto={grande && uri ? { url: uri, titulo: tx('Tu foto') } : null} onClose={() => setGrande(false)} />
    </Modal>
  );
}
