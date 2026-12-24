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

## Publicar

El workflow **Publicar apps** (se lanza a mano) compila, firma y sube. Secrets que necesita:

| Secret | Cómo cargarlo |
|---|---|
| `APPLE_APP_STORE`, `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_TEAM_ID` | `bash scripts/cargar-claves-apple.sh AuthKey_XXXX.p8` |
| `GOOGLE_PLAY_STORE` | JSON de la cuenta de servicio, a mano en GitHub |
| `ANDROID_KEYSTORE`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | `bash scripts/crear-clave-android.sh` (una sola vez) |

Antes de la primera vez hay que crear la app en App Store Connect y en Play Console con el identificador de arriba, y subir a mano el primer `.aab` a *Prueba interna*. Las claves nunca van al repo.
