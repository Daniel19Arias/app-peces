import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { DEMO_DIAG, enlazaDiagnostico, type RespuestaDiag } from '../logic';
import { nivelConfianza } from '../logic/identify';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { ImageViewer, type FotoVisor } from '../components/ImageViewer';
import { useI18n } from '../i18n';
import { useStyles, useTheme } from '../theme';

const URL_DIAGNOSTICO = process.env.EXPO_PUBLIC_DIAGNOSE_URL || 'https://app-peces.vercel.app/api/diagnose';
const URG_TONO = { baja: 'ok', media: 'aviso', alta: 'incompatible' } as const;

type Estado =
  | { fase: 'inicio' }
  | { fase: 'vista'; uri: string; base64: string; tipo: string }
  | { fase: 'analizando'; uri: string }
  | { fase: 'resultado'; uri?: string; demo: boolean; res: RespuestaDiag }
  | { fase: 'error'; uri?: string; mensaje: string; sinServicio?: boolean };

/** Diagnóstico orientativo por foto: vista previa antes de enviar, confianza visible y «no seguro» cuando hay duda. */
export default function PhotoDiagnosis() {
  const { t, tx, lang } = useI18n();
  const th = useTheme();
  const [st, setSt] = useState<Estado>({ fase: 'inicio' });
  const [visor, setVisor] = useState<FotoVisor | null>(null);
  const s = useStyles((p) => ({
    foto: { width: '100%', height: 220, borderRadius: 16, marginBottom: 12, backgroundColor: p.border },
    txt: { color: p.text, fontSize: 14.5, lineHeight: 21, marginBottom: 12 },
    muted: { color: p.muted, fontSize: 13, lineHeight: 19 },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
    h: { color: p.text, fontWeight: '800', fontSize: 14, marginTop: 10, marginBottom: 4 },
    li: { color: p.text, fontSize: 14, lineHeight: 20, marginBottom: 3 },
    name: { color: p.text, fontSize: 17, fontWeight: '800', marginBottom: 6 },
    vet: { backgroundColor: p.aviso.bg, borderRadius: 12, padding: 10, marginTop: 10 },
    demo: { backgroundColor: '#FEF3C7', borderRadius: 12, padding: 10, marginBottom: 12 },
  }));

  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: false, exif: false };
  function revisa(r: ImagePicker.ImagePickerResult) {
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (!a.base64) return setSt({ fase: 'error', uri: a.uri, mensaje: t('dg.foto.noLeer') });
    setSt({ fase: 'vista', uri: a.uri, base64: a.base64, tipo: a.mimeType && a.mimeType.startsWith('image/') ? a.mimeType : 'image/jpeg' });
  }
  async function camara() {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return setSt({ fase: 'error', mensaje: t('dg.foto.permiso') });
    revisa(await ImagePicker.launchCameraAsync({ ...opts, allowsEditing: true, aspect: [4, 3] }));
  }
  const galeria = async () => revisa(await ImagePicker.launchImageLibraryAsync(opts));

  async function analiza(a: { uri: string; base64: string; tipo: string }) {
    setSt({ fase: 'analizando', uri: a.uri });
    try {
      const r = await fetch(`${URL_DIAGNOSTICO}?idioma=${lang}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ imagen: a.base64, tipo: a.tipo, idioma: lang }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) return setSt({ fase: 'error', uri: a.uri, mensaje: t('dg.foto.error'), sinServicio: r.status === 503 || r.status === 404 });
      const estado = data.estado === 'sano' || data.estado === 'enfermo' ? data.estado : 'no_seguro';
      setSt({ fase: 'resultado', uri: a.uri, demo: false, res: { estado, candidatas: Array.isArray(data.candidatas) ? data.candidatas : [], observacion: typeof data.observacion === 'string' ? data.observacion : undefined } });
    } catch {
      setSt({ fase: 'error', uri: a.uri, mensaje: t('dg.foto.error'), sinServicio: true });
    }
  }

  const uri = st.fase === 'inicio' ? undefined : st.uri;
  const items = st.fase === 'resultado' ? enlazaDiagnostico(st.res.candidatas) : [];
  const mejor = items[0];
  // Si tras enlazar no queda nada, se trata como «no seguro».
  const estado = st.fase === 'resultado' ? (st.res.estado === 'enfermo' && !mejor ? 'no_seguro' : st.res.estado) : null;
  const nivelEtq = { alta: t('dg.foto.altaC'), media: t('dg.foto.mediaC'), baja: t('dg.foto.bajaC') };

  return (
    <>
      <Card tone="accent">
        <SectionTitle>{t('dg.foto.title')}</SectionTitle>
        <Text style={s.muted}>{t('dg.foto.intro')} {t('dg.aviso')}</Text>
      </Card>
      <Card>
        {uri ? (
          <Pressable onPress={() => setVisor({ url: uri, titulo: '' })} accessibilityLabel={tx('Zoom')}>
            <Image source={{ uri }} style={s.foto} resizeMode="cover" />
          </Pressable>
        ) : null}

        {st.fase === 'inicio' && (
          <>
            <Button label={t('dg.foto.camara')} onPress={camara} />
            <View style={{ height: 10 }} />
            <Button label={t('dg.foto.galeria')} kind="ghost" onPress={galeria} />
            <View style={{ height: 10 }} />
            <Button label={t('dg.foto.demo')} kind="ghost" small onPress={() => setSt({ fase: 'resultado', demo: true, res: DEMO_DIAG })} />
            <Text style={[s.muted, { marginTop: 12 }]}>{t('dg.foto.privacidad')}</Text>
          </>
        )}
        {st.fase === 'vista' && (
          <>
            <Text style={s.txt}>{t('dg.foto.revisa')}</Text>
            <Button label={t('dg.foto.analizar')} onPress={() => analiza(st)} />
            <View style={{ height: 10 }} />
            <Button label={t('dg.foto.otra')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
          </>
        )}
        {st.fase === 'analizando' && (
          <View style={{ alignItems: 'center', padding: 20 }}>
            <ActivityIndicator size="large" />
            <Text style={[s.muted, { marginTop: 10 }]}>{t('dg.foto.analizando')}</Text>
          </View>
        )}
        {st.fase === 'error' && (
          <>
            <Text style={s.txt}>⚠️ {st.sinServicio ? t('dg.foto.sinServicio') : st.mensaje}</Text>
            {st.sinServicio && <><Button label={t('dg.foto.demo')} onPress={() => setSt({ fase: 'resultado', uri: st.uri, demo: true, res: DEMO_DIAG })} /><View style={{ height: 8 }} /></>}
            <Button label={t('dg.foto.otraIntento')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
          </>
        )}
        {st.fase === 'resultado' && (
          <>
            {st.demo && <View style={s.demo}><Text style={{ color: '#92400E', fontWeight: '800', fontSize: 13 }}>{t('dg.foto.demoAviso')}</Text></View>}
            {!st.demo && st.res.observacion ? <Text style={[s.muted, { marginBottom: 8 }]}>💬 {st.res.observacion}</Text> : null}
            {estado === 'no_seguro' && <Text style={s.txt}>{t('dg.foto.noSeguro')}</Text>}
            {estado === 'sano' && <Text style={s.txt}>{t('dg.foto.sano')}</Text>}
            {estado === 'enfermo' && mejor && !st.demo && mejor.nivel !== 'alta' && (
              <View style={{ backgroundColor: mejor.nivel === 'baja' ? '#FEE2E2' : '#FEF3C7', borderRadius: 12, padding: 10, marginBottom: 12 }}>
                <Text style={{ color: mejor.nivel === 'baja' ? '#991B1B' : '#92400E', fontWeight: '800', fontSize: 13, lineHeight: 19 }}>
                  {mejor.nivel === 'baja' ? t('dg.foto.avisoBaja') : t('dg.foto.avisoMedia')}
                </Text>
              </View>
            )}
            <Button label={t('dg.foto.otraIntento')} kind="ghost" onPress={() => setSt({ fase: 'inicio' })} />
          </>
        )}
      </Card>

      {estado === 'enfermo' && items.map((r, i) => {
        const p = r.problema;
        return (
          <Card key={p.id}>
            <Text style={s.name}>{p.emoji} {tx(p.nombre)}</Text>
            <View style={s.row}>
              <Chip label={i === 0 ? t('dg.probable') : t('dg.posible')} tone={i === 0 ? 'aviso' : 'muted'} />
              <Chip label={`${t('dg.foto.confianza')}: ${r.confianza}% · ${nivelEtq[nivelConfianza(r.confianza)]}`} tone="muted" />
              <Chip label={t(`dg.urg.${p.urgencia}`)} tone={URG_TONO[p.urgencia]} />
            </View>
            <Text style={s.h}>{t('dg.causas')}</Text>
            {p.causas.map((c) => <Text key={c} style={s.li}>• {tx(c)}</Text>)}
            <Text style={s.h}>{t('dg.tratamiento')}</Text>
            {p.hacer.map((c, k) => <Text key={c} style={s.li}>{k + 1}. {tx(c)}</Text>)}
            {p.veterinario && (
              <View style={s.vet}><Text style={{ color: th.aviso.fg, fontSize: 13.5, lineHeight: 19 }}>🩺 <Text style={{ fontWeight: '800' }}>{t('dg.vet')}</Text>{tx(p.veterinario)}</Text></View>
            )}
          </Card>
        );
      })}
      {st.fase === 'resultado' && <Text style={[s.muted, { textAlign: 'center', paddingHorizontal: 10 }]}>{t('dg.aviso')}</Text>}
      <ImageViewer foto={visor} onClose={() => setVisor(null)} />
    </>
  );
}
