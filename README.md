# Peces 🐠

App móvil (iOS y Android) asistente de acuario. React Native + Expo + TypeScript.

## Alcance de la primera versión
- Añadir peces a mano y fijar los parámetros del agua (temperatura, pH, dureza).
- Compatibilidad entre especies, rangos tolerados y avisos de problemas de agua.
- (Más adelante) identificación por foto y backend opcional con Supabase.

## Estructura
```
App.tsx                  Punto de entrada
src/data/species.ts      Tabla de 55 especies de agua dulce
src/logic/               Compatibilidad, comprobación de agua y de acuario (lógica pura, con tests)
src/types/               Tipos compartidos
src/screens/             Pantallas (DemoScreen provisional)
src/components/          Componentes reutilizables (vacío por ahora)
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
