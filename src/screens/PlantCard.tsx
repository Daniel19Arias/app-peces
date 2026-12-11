import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { plantFit } from '..';
import type { Plant } from '../types';
import { PlantPhoto, FotoCredito } from '../components/FishPhoto';
import { Button, Card, Chip, Fact, UnverifiedNote } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';

const CAP = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const FIT = { ideal: { l: '✔ Ideal para tu agua', t: 'ok' }, aceptable: { l: '≈ Aceptable en tu agua', t: 'aviso' }, 'no-apta': { l: '✖ No apta para tu agua', t: 'incompatible' } } as const;

export function PlantCard({ p, tank }: { p: Plant; tank: TankState }) {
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
          <Text style={s.name}>{p.nombreComun}</Text>
          <Text style={s.sci}>{p.nombreCientifico}</Text>
        </View>
        <Text style={{ fontSize: 18 }}>{open ? '▲' : '▼'}</Text>
      </Pressable>
      <View style={s.chips}>
        <Chip label={fit.l} tone={fit.t} />
        <Chip label={`Luz ${p.luz}`} tone="muted" />
        <Chip label={`Dificultad ${p.dificultad}`} tone="muted" />
        {!p.verificado && <Chip label="Sin verificar" tone="aviso" />}
      </View>
      <View style={{ marginTop: 4 }}>
        <Button
          label={tank.plantas.includes(p.id) ? '✔ En tu acuario (quitar)' : '+ Añadir a mi acuario'}
          kind={tank.plantas.includes(p.id) ? 'primary' : 'ghost'}
          small
          onPress={() => tank.alternarPlanta(p.id)}
        />
      </View>
      {open && (
        <View>
          <View style={s.facts}>
            <Fact label="Temperatura" value={`${p.temperatura[0]}–${p.temperatura[1]} °C`} />
            <Fact label="pH" value={`${p.ph[0]}–${p.ph[1]}`} />
            <Fact label="Dureza GH" value={`${p.gh[0]}–${p.gh[1]} °dGH`} />
            <Fact label="Zona" value={CAP(p.posicion)} />
            <Fact label="Crecimiento" value={CAP(p.crecimiento)} />
            <Fact label="Altura" value={`${p.alturaCm} cm`} />
            <Fact label="CO₂" value={p.co2 ? 'Recomendado' : 'No necesario'} />
          </View>
          <Text style={s.notes}>{p.notas}</Text>
          <FotoCredito id={p.id} planta />
          <UnverifiedNote revisar={p.revisar} />
        </View>
      )}
    </Card>
  );
}

