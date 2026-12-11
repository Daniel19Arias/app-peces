# Instalar la app de verdad y publicarla

Con Expo Go no funcionan la **háptica** (vibración) ni la **auto-actualización**. Hace falta una app instalable propia (un *build*). Aquí tienes los pasos, de menos a más esfuerzo.

## Parte 1 · APK de Android (gratis, sin tiendas)

Necesitas: una cuenta gratuita en https://expo.dev y Node.js instalado.

1. En una terminal, dentro de la carpeta del proyecto:
   ```
   npm install
   npm install -g eas-cli
   eas login
   eas init
   ```
   `eas init` crea el proyecto en tu cuenta de Expo y añade el `projectId` a `app.json`.
2. Prepara las actualizaciones automáticas (una sola vez):
   ```
   eas update:configure
   ```
   Esto añade `updates.url` a `app.json`. Haz commit de esos cambios.
3. Genera el APK:
   ```
   eas build --platform android --profile preview
   ```
   Tarda 10-20 min en la nube de Expo (la cola gratuita puede tardar más). Al acabar te da un enlace y un QR.
4. Abre el enlace desde el móvil Android, descarga el APK e instálalo (acepta «instalar apps de origen desconocido»).
5. Para publicar cambios después sin reinstalar:
   ```
   eas update --channel preview --message "lo que cambié"
   ```
   La app los descarga sola al abrirse. Solo hace falta un build nuevo si cambias la versión (`version` en `app.json`) o añades módulos nativos.

### Qué hace cada perfil de `eas.json`
- `development`: app de desarrollo (para programar con recarga en vivo).
- `preview`: APK interno para ti y tus pruebas. Canal `preview`.
- `production`: paquete `.aab` para Google Play / build de App Store. Canal `production`.

### Versión de runtime
`runtimeVersion` usa la política `appVersion`: una actualización solo llega a builds con la misma `version` de `app.json`. Si cambias código nativo, sube la versión (1.0.0 → 1.1.0) y genera un build nuevo; así nunca llega una actualización incompatible.

## Parte 2 · iPhone
- Instalar en tu propio iPhone fuera de la App Store exige cuenta **Apple Developer (99 USD/año)**. Sin ella no hay forma sencilla de tener la app instalable con auto-actualización.
- Con la cuenta: `eas build --platform ios --profile preview` (te pedirá registrar tu dispositivo) o `--profile production` + `eas submit -p ios` para TestFlight/App Store.

## Parte 3 · Tiendas (requiere pagos tuyos; yo no los hago)
| Tienda | Coste | Notas |
|---|---|---|
| Google Play | 25 USD, pago único | Verificación de identidad. Cuentas personales nuevas deben hacer una prueba cerrada con ~12 testers durante 14 días antes de publicar en producción. |
| App Store | 99 USD/año | Revisión de Apple (1-3 días normalmente). No necesitas Mac gracias a EAS. |

Pasos: crear la cuenta → `eas build --profile production` → `eas submit` (o subir a mano) → rellenar la ficha (ver `STORE_LISTING.md`) → cuestionarios de contenido y de privacidad → enviar a revisión.

Los identificadores `com.daniel19arias.peces` (en `app.json`) son definitivos una vez publicados: cámbialos ahora si quieres otro.
