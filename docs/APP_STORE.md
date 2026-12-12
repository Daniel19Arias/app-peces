# Guía: de este repo a la App Store (lo que tienes que hacer tú)

El código ya incluye lo que Apple exige. Aquí están los pasos que requieren tus cuentas. Hazlos en este orden.

## 1. Supabase (tu proyecto)
1. En **SQL Editor** ejecuta, por este orden: `supabase/schema.sql`, `supabase/comunidad.sql` y **`supabase/cuenta_y_moderacion.sql`** (borrado de cuenta, denuncias, bloqueos). Ejecútalos una sola vez.
2. En **Authentication → URL/Providers** deja el correo+contraseña activado. Decide si exiges confirmar el correo (la app ya lo contempla).
3. Copia la **Project URL** y la clave **anon** (Settings → API). Nunca uses la clave `service_role` en la app.
4. **Moderación (Apple 1.2):** abre de vez en cuando **Table editor → `reports`**. Para retirar contenido: borra la fila de `shared_tanks`; para expulsar a alguien: Authentication → Users → Delete. Con 3 denuncias una publicación se oculta sola. Apple espera que actúes en 24 h; añade una alerta de correo si quieres.

## 2. Servidor de IA (Vercel) — la clave de Gemini NO está en la app
La app llama a `https://app-peces.vercel.app/api/identify` y `/api/diagnose` (carpeta `api/`). La clave vive solo en la variable de entorno `GEMINI_API_KEY` del proyecto de Vercel; en el repo no hay ninguna clave. Comprueba en Vercel → Settings → Environment Variables que existe `GEMINI_API_KEY` (o `ANTHROPIC_API_KEY`) y haz un redeploy.
⚠️ La capa **gratuita** de Gemini puede usar las imágenes para mejorar los productos de Google. Para una app pública es más prudente activar la facturación en Google AI Studio (capa de pago) o usar Claude (`ANTHROPIC_API_KEY`). La política de privacidad ya menciona a Google como proveedor.

## 3. Expo / EAS
```
npm install -g eas-cli
eas login
eas init                      # crea el projectId en app.json
eas update:configure          # añade updates.url
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://TU-PROYECTO.supabase.co --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value TU_CLAVE_ANON --visibility plaintext
```
(Sin esas dos variables el build sale sin nube y sin comunidad: la app sigue funcionando, solo con fotos como dato.)

## 4. Apple Developer (99 USD/año)
1. Inscríbete en https://developer.apple.com/programs/.
2. En **App Store Connect → Apps → +** crea la app con el bundle id `com.daniel19arias.peces` (definitivo una vez publicada; cámbialo en `app.json` ahora si quieres otro). Copia el **Apple ID numérico** de la app y pégalo en `eas.json` → `submit.production.ios.ascAppId`.
3. `eas build --platform ios --profile production` (EAS te pide iniciar sesión en Apple y crea certificados solos; no necesitas Mac).
4. `eas submit --platform ios --profile production` sube el build a TestFlight.

## 5. Ficha en App Store Connect
- Textos, palabras clave, notas del revisor y cuestionario «App Privacy»: `docs/tienda/ficha_tienda.md`.
- Política de privacidad: rellena los corchetes de `docs/tienda/privacidad.es.md` y `privacy.en.md` y publícalas en una URL pública (GitHub Pages sirve). Pega esa URL en App Store Connect y, si quieres, también en la app.
- Crea una **cuenta de prueba** en la app (con un acuario compartido) y ponla en las notas del revisor.
- Capturas: iPhone 6,9" obligatorias (y iPad 13" si mantienes `supportsTablet`; si no quieres hacerlas, pon `"supportsTablet": false` en `app.json`).
- Responde el cuestionario de clasificación por edades con sinceridad (hay contenido generado por usuarios).

## 6. Revisión de Apple: qué comprobarán
| Requisito | Dónde está |
|---|---|
| Borrar la cuenta dentro de la app (5.1.1v) | Mi acuario → Cuenta en la nube → «Borrar mi cuenta» |
| Denunciar y bloquear + aviso de contenido apropiado (1.2) | Cada acuario de la comunidad: 🚩 / 🚫 |
| Textos de permisos de cámara/fotos | `app.json` y `locales/` (ES/EN) |
| Política de privacidad y ficha de privacidad | `docs/tienda/` |
| Cifrado (exportación) | `ITSAppUsesNonExemptEncryption: false` (solo usa HTTPS estándar) |

## Limitaciones conocidas / a decidir
- **Nombre público:** es un alias que elige el usuario en la comunidad (por defecto «Anónimo»); el correo no se muestra. Las publicaciones ya existentes conservan su nombre anterior hasta que se actualicen.
- No he podido probar contra tu Supabase ni compilar un build iOS (no tengo tus cuentas). El SQL y las llamadas están cubiertos por tests de la capa de red con servidor simulado, pero conviene probar en un móvil: crear cuenta → compartir → denunciar con otra cuenta → borrar cuenta y comprobar que `auth.users`, `copias` y `shared_tanks` quedan vacíos para ese usuario.
- Borrar la cuenta conserva los acuarios del móvil (se avisa en pantalla).
- No hay `privacyManifests` personalizados: Expo SDK ya incluye los de sus módulos. Si Apple avisa de «required reason API» tras subir el build, se añaden en `app.json` → `ios.privacyManifests`.
