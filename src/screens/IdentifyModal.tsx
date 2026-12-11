import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SPECIES } from '..';
import { FishPhoto } from '../components/FishPhoto';
import { DEMO, enlazaTodas, limpiaCandidatas, type Resultado } from '../logic/identify';
import { Button, Card, Chip } from '../components/ui';
import { ImageViewer, type FotoVisor } from '../components/ImageViewer';
import { ConfianzaAviso, etiquetaConfianza } from '../components/ConfianzaAviso';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { SpeciesCard } from './SpeciesCard';

const URL_IDENTIFICAR = process.env.EXPO_PUBLIC_IDENTIFY_URL || 'https://app-peces.vercel.app/api/identify';

type Estado =
  | { fase: 'inicio' }
  | { fase: 'vista'; uri: string; base64: string; tipo: string }
  | { fase: 'analizando'; uri: string }
  | { fase: 'resultado'; uri?: string; demo: boolean; items: Resultado[] }
  | { fase: 'error'; uri?: string; mensaje: string; sinServicio?: boolean };

export default function IdentifyModal({ visible, onClose, tank }: { visible: boolean; onClose: () => void; tank: TankState }) {
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const [elegida, setElegida] = useState<number | null>(null);
  const [visor, setVisor] = useState<FotoVisor | null>(null);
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

  const cierra = () => { setSt({ fase: 'inicio' }); setElegida(null); onClose(); };
  const muestraDemo = (uri?: string) => { setElegida(null); setSt({ fase: 'resultado', uri, demo: true, items: enlazaTodas(DEMO, SPECIES) }); };

  // Tras hacer o elegir la foto, se muestra para que el usuario la revise antes de enviarla.
  function revisa(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (!a.base64) return setSt({ fase: 'error', uri: a.uri, mensaje: 'No se pudo leer la foto. Prueba con otra.' });
    setElegida(null);
    setSt({ fase: 'vista', uri: a.uri, base64: a.base64, tipo: a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg' });
  }

  async function analiza(a: { uri: string; base64: string; tipo: string }) {
    setElegida(null);
    setSt({ fase: 'analizando', uri: a.uri });
    try {
      const res = await fetch(URL_IDENTIFICAR, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imagen: a.base64, tipo: a.tipo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setSt({ fase: 'error', uri: a.uri, mensaje: data.mensaje || 'No se pudo identificar el pez.', sinServicio: res.status === 503 || res.status === 404 });
      setSt({ fase: 'resultado', uri: a.uri, demo: false, items: enlazaTodas(limpiaCandidatas(data.candidatas), SPECIES) });
    } catch {
      setSt({ fase: 'error', uri: a.uri, mensaje: 'No hay conexión con el servicio de identificación.', sinServicio: true });
    }
  }

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: false, exif: false };
  async function camara() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setSt({ fase: 'error', mensaje: 'Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.' });
    revisa(await ImagePicker.launchCameraAsync({ ...opts, allowsEditing: true, aspect: [4, 3] }));
  }
  const galeria = async () => revisa(await ImagePicker.launchImageLibraryAsync(opts));

  const uri = st.fase === 'inicio' ? undefined : st.uri;
  const elegido = st.fase === 'resultado' && elegida !== null ? st.items[elegida] : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={cierra}>
      <SafeAreaView style={s.safe}>
        <View style={s.top}>
          <Text style={s.title}>📷 Identificar pez por foto</Text>
          <Button label="Cerrar" kind="ghost" small onPress={cierra} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          {uri ? (
            <Pressable onPress={() => setVisor({ url: uri, titulo: 'Tu foto' })} accessibilityLabel="Abrir la foto a pantalla completa">
              <Image source={{ uri }} style={s.foto} resizeMode="cover" />
              <Text style={[s.muted, { marginTop: -6, marginBottom: 10, textAlign: 'center' }]}>🔍 Toca la foto para verla en grande</Text>
            </Pressable>
          ) : null}

          {st.fase === 'vista' && (
            <>
              <Text style={s.txt}>Revisa la foto: ¿se ve bien el pez? Si no, elige otra antes de analizarla.</Text>
              <Button label="🔎 Analizar esta foto" onPress={() => analiza(st)} />
              <View style={{ height: 10 }} />
              <Button label="Elegir otra foto" kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </>
          )}

          {st.fase === 'inicio' && (
            <>
              <Text style={s.txt}>Haz una foto a tu pez o elige una de la galería. Te diré las 2 o 3 especies más probables y tú confirmas cuál es.</Text>
              <Button label="📸 Hacer foto" onPress={camara} />
              <View style={{ height: 10 }} />
              <Button label="🖼️ Elegir de la galería" kind="ghost" onPress={galeria} />
              <View style={{ height: 10 }} />
              <Button label="Ver ejemplo (modo demo)" kind="ghost" small onPress={() => muestraDemo()} />
              <Text style={[s.muted, { marginTop: 14 }]}>La foto se envía de forma segura para analizarla y no se guarda. El resultado es orientativo: confirma siempre que sea tu pez.</Text>
            </>
          )}

          {st.fase === 'analizando' && (
            <View style={{ alignItems: 'center', padding: 20 }}>
              <ActivityIndicator size="large" />
              <Text style={[s.muted, { marginTop: 10 }]}>Analizando la foto…</Text>
            </View>
          )}

          {st.fase === 'error' && (
            <Card>
              <Text style={s.txt}>⚠️ {st.mensaje}</Text>
              {st.sinServicio && (
                <>
                  <Text style={s.muted}>Todavía no está activado el servicio real. Mientras tanto puedes ver cómo funciona con un ejemplo.</Text>
                  <View style={{ height: 10 }} />
                  <Button label="Ver ejemplo (modo demo)" onPress={() => muestraDemo(st.uri)} />
                  <View style={{ height: 8 }} />
                </>
              )}
              <Button label="Intentar otra foto" kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
            </Card>
          )}

          {st.fase === 'resultado' && (
            <>
              {st.demo && (
                <View style={s.demo}>
                  <Text style={s.demoTxt}>🧪 MODO DEMO: estos resultados son de ejemplo y NO vienen de tu foto.</Text>
                </View>
              )}
              {st.items.length === 0 ? (
                <Card><Text style={s.txt}>No identificado: no estoy lo bastante seguro de qué pez es (o no es ninguna de las de la base de datos). Prefiero no adivinar. Prueba con otra foto más cerca, enfocada y con buena luz.</Text></Card>
              ) : (
                <>
                  <ConfianzaAviso confianza={st.items[0].confianza} demo={st.demo} />
                  <Text style={s.txt}>Estas son las más probables. Toca la que sea tu pez para confirmarla:</Text>
                </>
              )}
              {st.items.map((it, i) => (
                <Card key={i} tone={elegida === i ? 'accent' : 'plain'}>
                  <View style={s.row}>
                    {it.species && <View style={{ marginRight: 10 }}><FishPhoto sp={it.species} size={52} radius={12} /></View>}
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={s.nom}>{it.nombreComun}</Text>
                      <Text style={s.sci}>{it.nombreCientifico}</Text>
                    </View>
                    <Text style={s.pct}>{etiquetaConfianza(it.confianza)}</Text>
                  </View>
                  <View style={s.wrap}>
                    {it.species ? <Chip label="✔ En la base de datos" tone="ok" /> : <Chip label="No está en la base de datos" tone="aviso" />}
                  </View>
                  <View style={{ marginTop: 10 }}>
                    <Button label={elegida === i ? '✔ Confirmado' : 'Es este'} small kind={elegida === i ? 'primary' : 'ghost'} onPress={() => setElegida(i)} />
                  </View>
                </Card>
              ))}
              {elegido && (elegido.species ? (
                <>
                  <Text style={[s.title, { marginVertical: 8 }]}>Ficha de la especie</Text>
                  <SpeciesCard sp={elegido.species} added={tank.peces.some((p) => p.speciesId === elegido.species!.id)} onAdd={() => tank.anadir(elegido.species!)} tank={tank} />
                </>
              ) : (
                <Card>
                  <Text style={s.txt}>
                    🔎 «{elegido.nombreComun}» ({elegido.nombreCientifico}) no está todavía en la base de datos de la app, así que no tengo datos de compatibilidad, temperatura ni pH para ella. No los voy a inventar: consulta una fuente fiable antes de juntarla con otros peces.
                  </Text>
                </Card>
              ))}
              <View style={{ height: 8 }} />
              <Button label="Probar con otra foto" kind="ghost" onPress={() => { setElegida(null); setSt({ fase: 'inicio' }); }} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <ImageViewer foto={visor} onClose={() => setVisor(null)} />
    </Modal>
  );
}
