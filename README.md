# Peces 🐠

App móvil (iOS y Android) asistente de acuario. React Native + Expo + TypeScript.

## Alcance de la primera versión
- Añadir peces a mano y fijar los parámetros del agua (temperatura, pH, dureza).
- Compatibilidad entre especies, rangos tolerados y avisos de problemas de agua.
- (Más adelante) identificación por foto y backend opcional con Supabase.

## Estructura
```
App.tsx                  Punto de entrada
src/data/species.ts      55 especies iniciales + ampliación (speciesExtra.ts): 181 especies dulces y marinas
src/data/plants.ts       31 plantas de agua dulce
src/theme.tsx            Paleta acuario, modo claro/oscuro
src/logic/               Compatibilidad, comprobación de agua y de acuario (lógica pura, con tests)
src/types/               Tipos compartidos
src/screens/             Pestañas: Mi acuario, Especies, Plantas
src/components/          Componentes reutilizables (tarjetas, chips, selector…)
src/__tests__/           Tests unitarios (Jest)
```

## Comandos
```
npm install
npm start        # Expo
npm test         # tests de lógica y datos
npm run typecheck
```

## Sobre los datos de especies
Los rangos (temperatura, pH, GH en °dGH, talla) son valores habituales de la literatura acuarística,
redondeados de forma prudente. **No han sido verificados por un experto.** Las especies con
`confianza: 'media'` indican en `revisar` el valor dudoso. Revisar antes de ofrecerlos como consejo real.

### Ampliación (181 especies, 31 plantas)
Las fichas nuevas se añadieron de memoria a partir de rangos habituales (FishBase, Seriously Fish, guías de
criadores) **sin consultar las fuentes en directo**, así que **todas están marcadas «Sin verificar»**
(`verificado` no está a `true` en ninguna). Cada ficha nueva incluye en `revisar` qué contrastar.
En peces marinos el GH no aplica (rango 0–30) y la salinidad aún no se modela. Agua dulce y marina no se pueden mezclar.
Para verificar una ficha: contrastarla con la fuente y poner `verificado: true` y `confianza: 'alta'`.

## Widget de pantalla de inicio (preparado, falta el build nativo)
Un widget no se puede hacer solo con JavaScript/Expo Go ni con actualizaciones OTA: necesita un build nativo nuevo (EAS)
con un módulo de widgets (p. ej. `react-native-android-widget` en Android o un target WidgetKit en iOS).
Los datos ya están listos y probados en `src/logic/widget.ts` (`datosWidget`): próxima tarea (con aviso de vencida)
y últimos valores de pH, temperatura, nitritos y nitratos. Al añadir el módulo nativo, el widget solo tiene que llamar a
`datosWidget(acuarioActivo, Date.now())` y dibujar el resultado.

## Tira reactiva, álbum y exportar
- **Tira reactiva** (Diario → «Leer tira reactiva»): `POST /api/identify` con `categoria: 'tira'` (mismo Gemini/Claude que la identificación).
  Se valida el JSON (`src/logic/strip.ts`); el usuario revisa y corrige cada valor y elige cuáles guardar. Nada se guarda sin confirmar.
- **Álbum** (Diario): cada foto se guarda aparte en AsyncStorage (`app-peces:foto:<id>`, calidad baja, máx. ~1,5 MB) y su ficha con fecha en el acuario.
- **Exportar** (Diario): resumen en texto con el menú de compartir del móvil; en web, informe imprimible («Guardar como PDF»).
  Un PDF nativo o un enlace público necesitan `expo-print` (build nativo) o la cuenta en la nube, respectivamente.

## Cuenta en la nube (opcional)

La app funciona sin internet (todo se guarda en el móvil). Para activar la copia en la nube:
1. Crea un proyecto en Supabase y ejecuta `supabase/schema.sql` en el editor SQL.
2. Define `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` (clave pública/anon) al compilar.
Sin estas variables la app oculta el inicio de sesión y sigue 100 % local.
