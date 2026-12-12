import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { borrarCuenta, entrar, leerSesion, nubeConfigurada, salir } from '../cloud';
import { Button, Card, SectionTitle } from './ui';
import { useStyles } from '../theme';
import type { TankState } from '../screens/tankState';
import { T, useI18n } from '../i18n';

const ESTADO: Record<string, string> = {
  'al-dia': T('✅ Copia al día'), subido: T('✅ Copia guardada en la nube'), actualizado: T('✅ Datos traídos de la nube'),
  'sin-red': T('📴 Sin internet: se guardará al volver la conexión'), error: T('⚠️ No se pudo sincronizar, se reintentará'), 'sin-sesion': '',
};

/** Cuenta en la nube: copia de acuarios y diario para no perderlos al cambiar de móvil. */
export function CuentaCard({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [usuario, setUsuario] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmaBorrar, setConfirmaBorrar] = useState(false);
  useEffect(() => { leerSesion().then((s) => setUsuario(s?.email ?? null)); }, []);
  const s = useStyles((t) => ({
    txt: { color: t.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 },
    in: { borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 10, color: t.text, backgroundColor: t.surfaceAlt, marginBottom: 8, fontSize: 15 },
    ok: { color: t.text, fontWeight: '700', fontSize: 13.5, marginBottom: 8 },
  }));

  async function ir(crear: boolean) {
    setOcupado(true); setMsg('');
    const r = await entrar(email, pass, crear);
    setOcupado(false);
    if (!r.ok) return setMsg(r.error);
    setUsuario(r.sesion.email); setPass('');
    tank.sincronizar();
  }

  async function borrar() {
    setOcupado(true); setMsg('');
    const r = await borrarCuenta();
    setOcupado(false);
    if (!r.ok) return setMsg(r.error);
    setConfirmaBorrar(false); setUsuario(null);
    setMsg(tx('Cuenta borrada. Tus datos en la nube se han eliminado.'));
  }

  if (!nubeConfigurada()) {
    return (
      <Card>
        <SectionTitle>{tx('☁️ Cuenta en la nube')}</SectionTitle>
        <Text style={s.txt}>{tx('Todo se guarda en tu móvil y funciona sin internet. La copia en la nube se activará en una próxima versión.')}</Text>
      </Card>
    );
  }
  return (
    <Card>
      <SectionTitle>{tx('☁️ Cuenta en la nube')}</SectionTitle>
      {usuario ? (
        <>
          <Text style={s.ok}>{tx('Sesión: {usuario}', { usuario })}</Text>
          <Text style={s.txt}>{tx(ESTADO[tank.nubeEstado] || 'Sincronizando…')}. {tx('La app funciona sin internet y sincroniza sola al volver la conexión.')}</Text>
          <Button label={tx('Sincronizar ahora')} kind="ghost" small onPress={tank.sincronizar} />
          <View style={{ height: 8 }} />
          <Button label={tx('Salir de la cuenta')} kind="ghost" small onPress={async () => { await salir(); setUsuario(null); }} />
          <View style={{ height: 8 }} />
          {confirmaBorrar ? (
            <>
              <Text style={[s.txt, { color: '#C0392B' }]}>{tx('Se borrarán tu cuenta, tu copia en la nube y lo que hayas compartido en la comunidad. No se puede deshacer. Los acuarios de este móvil se conservan.')}</Text>
              {msg ? <Text style={[s.txt, { color: '#C0392B' }]}>{msg}</Text> : null}
              <Button label={ocupado ? tx('Un momento…') : tx('Sí, borrar mi cuenta')} small onPress={borrar} />
              <View style={{ height: 8 }} />
              <Button label={tx('Cancelar')} kind="ghost" small onPress={() => { setConfirmaBorrar(false); setMsg(''); }} />
            </>
          ) : (
            <Button label={tx('🗑️ Borrar mi cuenta')} kind="ghost" small onPress={() => setConfirmaBorrar(true)} />
          )}
        </>
      ) : (
        <>
          <Text style={s.txt}>{tx('Crea una cuenta para no perder tus acuarios y tu diario si cambias de móvil. Sigue funcionando sin internet.')}</Text>
          <TextInput style={s.in} value={email} onChangeText={setEmail} placeholder={tx('Correo')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <TextInput style={s.in} value={pass} onChangeText={setPass} placeholder={tx('Contraseña (mín. 6)')} secureTextEntry autoCapitalize="none" />
          {msg ? <Text style={[s.txt, { color: '#C0392B' }]}>{msg}</Text> : null}
          <Button label={ocupado ? tx('Un momento…') : tx('Entrar')} onPress={() => ir(false)} />
          <View style={{ height: 8 }} />
          <Button label={tx('Crear cuenta')} kind="ghost" onPress={() => ir(true)} />
        </>
      )}
    </Card>
  );
}
