import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { crearCopia, leerCopia, nombreArchivoCopia, resumenCopia } from '../logic';
import type { Saved } from '../logic';
import { cargarFotos } from '../storage';
import { Button, Card, SectionTitle } from './ui';
import { useStyles } from '../theme';
import type { TankState } from '../screens/tankState';
import { useI18n } from '../i18n';

interface Pendiente { saved: Saved; fotos: Record<string, string>; descartadas: number }

const MIME = 'application/json';

/** Descarga un texto como archivo en el navegador. */
function descargarWeb(nombre: string, texto: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: MIME }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Pide un archivo .json al navegador y devuelve su texto (null si se cancela). */
function elegirWeb(): Promise<string | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      f.text().then(resolve, () => resolve(''));
    };
    inp.addEventListener('cancel', () => resolve(null));
    inp.click();
  });
}

/** Copia de seguridad en un archivo: sin nube, sin cuenta. Exporta e importa todos los acuarios y sus fotos. */
export function BackupCard({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const [msg, setMsg] = useState('');
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [pend, setPend] = useState<Pendiente | null>(null);
  const [confirma, setConfirma] = useState(false);
  const s = useStyles((t) => ({
    txt: { color: t.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 },
    ok: { color: t.text, fontSize: 13.5, lineHeight: 19, marginTop: 8, fontWeight: '700' },
    aviso: { color: t.text, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
    fila: { flexDirection: 'row', columnGap: 10 },
  }));
  const dice = (m: string, malo = false) => { setMsg(m); setError(malo); };

  async function exportar() {
    setOcupado(true); setPend(null); dice('');
    try {
      const saved: Saved = { version: 1, activoId: tank.activoId, acuarios: tank.acuarios };
      const ids = saved.acuarios.flatMap((a) => a.fotos.map((f) => f.id));
      const texto = crearCopia(saved, await cargarFotos(ids), Date.now());
      const nombre = nombreArchivoCopia(Date.now());
      if (Platform.OS === 'web') descargarWeb(nombre, texto);
      else {
        const f = new File(Paths.cache, nombre);
        f.create({ overwrite: true });
        f.write(texto);
        if (!(await Sharing.isAvailableAsync())) return dice(tx('Este dispositivo no permite compartir archivos.'), true);
        await Sharing.shareAsync(f.uri, { mimeType: MIME, dialogTitle: tx('Guardar copia de seguridad') });
      }
      dice(tx('✅ Copia creada: {nombre}', { nombre }));
    } catch {
      dice(tx('No se pudo crear la copia de seguridad.'), true);
    } finally { setOcupado(false); }
  }

  async function elegir() {
    setOcupado(true); setPend(null); setConfirma(false); dice('');
    try {
      let texto: string | null;
      if (Platform.OS === 'web') texto = await elegirWeb();
      else {
        const r = await DocumentPicker.getDocumentAsync({ type: [MIME, 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
        texto = r.canceled || !r.assets?.[0] ? null : await new File(r.assets[0].uri).text();
      }
      if (texto === null) return;
      const c = leerCopia(texto);
      if (!c.ok) return dice(tx(c.error), true);
      setPend({ saved: c.saved, fotos: c.fotos, descartadas: c.descartadas });
    } catch {
      dice(tx('No se pudo leer el archivo.'), true);
    } finally { setOcupado(false); }
  }

  async function aplicar(reemplazar: boolean) {
    if (!pend) return;
    if (reemplazar && !confirma) { setConfirma(true); return; }
    setOcupado(true);
    try {
      await tank.restaurarCopia(pend.saved, pend.fotos, reemplazar);
      dice(tx('✅ Copia restaurada.'));
      setPend(null); setConfirma(false);
    } catch {
      dice(tx('No se pudo restaurar la copia.'), true);
    } finally { setOcupado(false); }
  }

  const r = pend ? resumenCopia(pend.saved, pend.fotos) : null;
  return (
    <Card>
      <SectionTitle>{tx('💾 Copia de seguridad')}</SectionTitle>
      <Text style={s.txt}>{tx('Guarda todos tus acuarios (peces, plantas, diario, fotos, calendario y listas) en un archivo, sin necesitar cuenta ni internet. Úsalo para cambiar de móvil o por si acaso.')}</Text>
      <View style={s.fila}>
        <View style={{ flex: 1 }}><Button label={tx('Exportar copia')} small onPress={ocupado ? () => {} : exportar} /></View>
        <View style={{ flex: 1 }}><Button label={tx('Importar copia')} small kind="ghost" onPress={ocupado ? () => {} : elegir} /></View>
      </View>
      {msg ? <Text style={s.ok}>{error ? '⚠️ ' : ''}{msg}</Text> : null}
      {pend && r && (
        <View>
          <Text style={s.aviso}>{tx('Copia válida: {acuarios} acuarios, {peces} peces, {plantas} plantas, {registros} mediciones y {fotos} fotos.', r)}</Text>
          {pend.descartadas > 0 && <Text style={s.txt}>{tx('{n} fotos de la copia no estaban completas y se han omitido.', { n: pend.descartadas })}</Text>}
          <Text style={s.txt}>{tx('«Añadir» conserva lo que ya tienes. «Reemplazar» borra lo actual y deja solo lo de la copia.')}</Text>
          <View style={s.fila}>
            <View style={{ flex: 1 }}><Button label={tx('Añadir a lo mío')} small onPress={() => aplicar(false)} /></View>
            <View style={{ flex: 1 }}><Button label={confirma ? tx('Toca otra vez para borrar y reemplazar') : tx('Reemplazar todo')} small kind="ghost" onPress={() => aplicar(true)} /></View>
          </View>
          <View style={{ height: 8 }} />
          <Button label={tx('Cancelar')} small kind="ghost" onPress={() => { setPend(null); setConfirma(false); }} />
        </View>
      )}
    </Card>
  );
}
