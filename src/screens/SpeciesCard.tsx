import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import type { Species } from '../types';
import type { TankState } from './tankState';
import { CompatTestModal } from './CompatTestModal';
import { Button, Card, Chip, Fact, UnverifiedNote } from '../components/ui';
import { FishPhoto, FotoCredito } from '../components/FishPhoto';
import { useStyles } from '../theme';
import { T, nom, notasDe, revisarDe, useI18n } from '../i18n';

export const TEMPERAMENTO = { pacifico: T('Pacífico'), semiagresivo: T('Semiagresivo'), agresivo: T('Agresivo') } as const;
export const NIVEL = { superficie: T('Superficie'), medio: T('Zona media'), fondo: T('Fondo'), todos: T('Todo el acuario') } as const;
export const DIETA = { omnivoro: T('Omnívoro'), herbivoro: T('Herbívoro'), carnivoro: T('Carnívoro'), insectivoro: T('Insectívoro') } as const;
const TONO = { pacifico: 'ok', semiagresivo: 'aviso', agresivo: 'incompatible' } as const;

export function SpeciesCard({ sp, added, onAdd, tank }: { sp: Species; added: boolean; onAdd: () => void; tank: TankState }) {
  const { tx } = useI18n();
  const [open, setOpen] = useState(false);
  const [test, setTest] = useState(false);
  const s = useStyles((t) => ({
    head: { flexDirection: 'row', alignItems: 'center' },
    icon: { width: 46, height: 46, borderRadius: 23, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    name: { fontSize: 17, fontWeight: '800', color: t.text },
    sci: { fontStyle: 'italic', color: t.muted, fontSize: 13 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
    facts: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
    notes: { color: t.text, fontSize: 14, lineHeight: 20, marginVertical: 8 },
    caret: { color: t.muted, fontSize: 18, marginLeft: 8 },
  }));
  return (
    <Card>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={tx('Detalles de {nombreComun}', { nombreComun: nom(sp) })}>
        <View style={s.head}>
          <View style={{ marginRight: 12 }}><FishPhoto sp={sp} size={56} radius={14} ampliable /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{nom(sp)}</Text>
            <Text style={s.sci}>{sp.nombreCientifico}</Text>
          </View>
          <Text style={s.caret}>{open ? '▲' : '▼'}</Text>
        </View>
        <View style={s.chips}>
          <Chip label={sp.agua === 'marina' ? '🌊 Marino' : '💧 Dulce'} tone="muted" />
          <Chip label={tx(TEMPERAMENTO[sp.temperamento])} tone={TONO[sp.temperamento]} />
          <Chip label={`${sp.tallaAdultaCm} cm`} tone="muted" />
          {sp.verificado ? <Chip label={tx('✅ Verificado')} tone="ok" /> : <Chip label={tx('Sin verificar')} tone="aviso" />}
        </View>
      </Pressable>
      {open && (
        <View>
          <View style={s.facts}>
            <Fact label={tx('Temperatura')} value={`${sp.temperatura[0]}–${sp.temperatura[1]} °C`} />
            <Fact label={tx('pH')} value={`${sp.ph[0]}–${sp.ph[1]}`} />
            {sp.agua !== 'marina' && <Fact label={tx('Dureza GH')} value={`${sp.gh[0]}–${sp.gh[1]} °dGH`} />}
            <Fact label={tx('Litros mín.')} value={`${sp.litrosMinimos} L`} />
            <Fact label={tx('Grupo mín.')} value={`${sp.grupoMinimo}`} />
            {sp.nivel && <Fact label={tx('Zona')} value={tx(NIVEL[sp.nivel])} />}
            {sp.dieta && <Fact label={tx('Dieta')} value={tx(DIETA[sp.dieta])} />}
          </View>
          <Text style={s.notes}>{notasDe(sp)}</Text>
          <FotoCredito id={sp.id} />
          {!sp.verificado && sp.tallaFuente ? (
            <Pressable onPress={() => Linking.openURL(sp.tallaFuente!)} accessibilityRole="link" style={{ marginBottom: 6 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '700' }}>{tx('📏 Talla verificada en FishBase ({fechaVerificacion})', { fechaVerificacion: sp.fechaVerificacion ?? '' })}</Text>
              <Text style={{ fontSize: 12, textDecorationLine: 'underline' }}>{sp.tallaFuente.replace('https://', '')}</Text>
            </Pressable>
          ) : null}
          {sp.verificado && sp.fuente ? (
            <Pressable onPress={() => Linking.openURL(sp.fuente!)} accessibilityRole="link">
              <Text style={{ fontSize: 12.5, color: '#2e7d32', fontWeight: '700' }}>✅ Verificado ({sp.fechaVerificacion})</Text>
              <Text style={{ fontSize: 12, textDecorationLine: 'underline' }}>Fuente: {sp.fuente.replace('https://', '')}</Text>
            </Pressable>
          ) : sp.confianza === 'media' || !sp.verificado ? (
            <UnverifiedNote revisar={sp.confianza === 'media' ? revisarDe(sp) : tx('Valores habituales de la literatura acuarística, aún no contrastados por un experto.')} />
          ) : null}
        </View>
      )}
      <View style={{ marginTop: 12 }}>
        {added ? <Chip label={tx('✔ En tu acuario')} tone="ok" /> : <Button label={tx('+ Añadir a mi acuario')} onPress={() => setTest(true)} small />}
        <View style={{ height: 8 }} />
        <Button label={tx('¿Cabe en mi acuario?')} kind="ghost" onPress={() => setTest(true)} small />
      </View>
      <CompatTestModal visible={test} sp={sp} tank={tank} added={added} onClose={() => setTest(false)} onConfirm={onAdd} />
    </Card>
  );
}
