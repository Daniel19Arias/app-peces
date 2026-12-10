import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SPECIES, checkTank } from '..';
import type { Tank } from '../types';

/** Pantalla provisional: evalúa un acuario de ejemplo con la lógica de src/logic. */
const EJEMPLO: Tank = {
  litros: 60,
  agua: { temperatura: 25, ph: 6.8, gh: 6 },
  peces: [
    { speciesId: 'neon', cantidad: 8 },
    { speciesId: 'escalar', cantidad: 1 },
  ],
};

export default function DemoScreen() {
  const informe = checkTank(EJEMPLO);
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Peces 🐠</Text>
      <Text>{SPECIES.length} especies en la base de datos</Text>
      <Text style={styles.sub}>Acuario de ejemplo: {informe.severity}</Text>
      {informe.issues.map((i, n) => (
        <View key={n} style={styles.issue}>
          <Text>{i.severity === 'incompatible' ? '⛔' : '⚠️'} {i.message}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8 },
  sub: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  issue: { marginTop: 8 },
});
