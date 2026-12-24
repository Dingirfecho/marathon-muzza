# Apps de iPhone y Android

Las apps envuelven la web (`apps/web`) con [Capacitor](https://capacitorjs.com). Todo va **dentro** de la app y funciona sin conexión, salvo anotarse en la lista y los enlaces.

- iOS: `apps/ios` · Android: `apps/android`
- Identificador: `fit.aiq.maratonmuzza` · Nombre en las tiendas: `Maratón de la Muzza` · Bajo el ícono: `Maratón Muzza`
- `src/native.js`: lo que en el teléfono hace la app y no el navegador (ubicación, compartir archivos y enlaces, botón atrás). La web lo usa si existe `self.muzzaNative`.
- `store/`: textos, capturas y declaraciones para las tiendas. `assets/`: originales del ícono y de la pantalla de inicio.

## Cada vez que cambia la web

Hace falta Node.js 24.

```bash
cd apps/app
npm install        # solo la primera vez
npm run sync       # copia apps/web a las dos apps
npm run ios        # abre Xcode
npm run android    # abre Android Studio
```

## Comprobación

El workflow **Compilar apps** compila las dos sin firmar cada vez que cambian. El run deja `maraton-muzza-prueba-apk`, que se puede instalar en un Android.

## Publicar desde GitHub, solo con el navegador

No hace falta ninguna Mac. Los secrets se cargan en [Settings → Secrets and variables → Actions](https://github.com/Dingirfecho/marathon-muzza/settings/secrets/actions). Nunca se pegan en un chat ni se suben al repo.

**1. Claves de Apple.** En App Store Connect: *Users and Access → Integrations → App Store Connect API*, botón +, rol **Admin** (con App Manager falla la firma). El `.p8` se descarga una sola vez y la misma clave sirve para todas las apps. Da acceso completo a la cuenta: guardarla bien.

| Secret | Qué es |
|---|---|
| `APPLE_APP_STORE` | todo el texto del `.p8` |
| `APPLE_KEY_ID`, `APPLE_ISSUER_ID` | están en esa misma página |
| `APPLE_TEAM_ID` | en developer.apple.com, *Membership* |

**2. Clave de Android.**

1. Cargar `ANDROID_KEYSTORE_PASSWORD`: una contraseña nueva de 20 caracteres o más, hecha y guardada en un gestor de contraseñas.
2. Correr **Crear clave de Android** en *Actions*.
3. Al pie de la ejecución, descargar `clave-android`. Cargar todo el texto de `ANDROID_KEYSTORE.txt` como `ANDROID_KEYSTORE` y guardar el `.jks`.
4. Borrar el archivo `clave-android` de la ejecución. El repo es público: el archivo está cifrado con la contraseña, pero no hace falta dejarlo.

**3. Crear la app en las tiendas** con el identificador `fit.aiq.maratonmuzza`: en developer.apple.com (*Identifiers*) y App Store Connect, y en Play Console.

**4. Correr Publicar apps** en *Actions*.

- iPhone: llega a TestFlight.
- Android, la primera vez: desmarcar *Subir a Google Play*, descargar `android-aab` y subirlo a mano en *Prueba interna*. Para que después suba solo, cargar `GOOGLE_PLAY_STORE` (el JSON de la cuenta de servicio) y darle permiso a esa cuenta sobre esta app.

Los scripts `scripts/cargar-claves-apple.sh` y `scripts/crear-clave-android.sh` hacen los pasos 1 y 2 desde una Mac.
