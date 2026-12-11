import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { plantFit } from '..';
import type { Plant } from '../types';
import { PlantPhoto, FotoCredito } from '../components/FishPhoto';
import { Button, Card, Chip, Fact, UnverifiedNote } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { T, nom, notasDe, revisarDe, useI18n } from '../i18n';

const FIT = { ideal: { l: T('✔ Ideal para tu agua'), t: 'ok' }, aceptable: { l: T('≈ Aceptable en tu agua'), t: 'aviso' }, 'no-apta': { l: T('✖ No apta para tu agua'), t: 'incompatible' } } as const;
const POSICION = { 'primer plano': T('Primer plano'), medio: T('Zona media'), fondo: T('Fondo'), flotante: T('Flotante'), epifita: T('Epífita') } as const;
const CRECIMIENTO = { lento: T('Lento'), medio: T('Medio'), rapido: T('Rápido') } as const;
const LUZ = { baja: T('Luz baja'), media: T('Luz media'), alta: T('Luz alta') } as const;
const DIFICULTAD = { facil: T('Dificultad fácil'), media: T('Dificultad media'), dificil: T('Dificultad difícil') } as const;

export function PlantCard({ p, tank }: { p: Plant; tank: TankState }) {
  const { tx } = useI18n();
  const [open, setOpen] = useState(false);
  const fit = FIT[plantFit(tank.tank.agua, p)];
  const s = useStyles((t) => ({
    head: { flexDirection: 'row', alignItems: 'center' },
    icon: { width: 46, height: 46, borderRadius: 23, backgroundColor: t.ok.bg, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    name: { fontSize: 17, fontWeight: '800', color: t.text },
    sci: { fontStyle: 'italic', color: t.muted, fontSize: 13 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
    facts: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
    notes: { color: t.text, fontSize: 14, lineHeight: 20, marginVertical: 8 },
  }));
  return (
    <Card>
      <Pressable style={s.head} onPress={() => setOpen((o) => !o)} accessibilityRole="button">
        <View style={{ marginRight: 12 }}><PlantPhoto plant={p} size={56} radius={14} ampliable /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{nom(p)}</Text>
          <Text style={s.sci}>{p.nombreCientifico}</Text>
        </View>
        <Text style={{ fontSize: 18 }}>{open ? '▲' : '▼'}</Text>
      </Pressable>
      <View style={s.chips}>
        <Chip label={tx(fit.l)} tone={fit.t} />
        <Chip label={tx(LUZ[p.luz])} tone="muted" />
        <Chip label={tx(DIFICULTAD[p.dificultad])} tone="muted" />
        {!p.verificado && <Chip label={tx('Sin verificar')} tone="aviso" />}
      </View>
      <View style={{ marginTop: 4 }}>
        <Button
          label={tank.plantas.includes(p.id) ? tx('✔ En tu acuario (quitar)') : tx('+ Añadir a mi acuario')}
          kind={tank.plantas.includes(p.id) ? 'primary' : 'ghost'}
          small
          onPress={() => tank.alternarPlanta(p.id)}
        />
      </View>
      {open && (
        <View>
          <View style={s.facts}>
            <Fact label={tx('Temperatura')} value={`${p.temperatura[0]}–${p.temperatura[1]} °C`} />
            <Fact label={tx('pH')} value={`${p.ph[0]}–${p.ph[1]}`} />
            <Fact label={tx('Dureza GH')} value={`${p.gh[0]}–${p.gh[1]} °dGH`} />
            <Fact label={tx('Zona')} value={tx(POSICION[p.posicion])} />
            <Fact label={tx('Crecimiento')} value={tx(CRECIMIENTO[p.crecimiento])} />
            <Fact label={tx('Altura')} value={`${p.alturaCm} cm`} />
            <Fact label={tx('CO₂')} value={p.co2 ? tx('Recomendado') : tx('No necesario')} />
          </View>
          <Text style={s.notes}>{notasDe(p)}</Text>
          <FotoCredito id={p.id} planta />
          <UnverifiedNote revisar={revisarDe(p)} />
        </View>
      )}
    </Card>
  );
}

