#!/usr/bin/env bash
# Crea la clave de subida (upload key) de Google Play y la carga como secrets del repo.
# Correr UNA sola vez, en la Mac, desde la carpeta del repo:  bash scripts/crear-clave-android.sh
# Necesita: keytool (viene con Android Studio o Java) y GitHub CLI (`brew install gh`, `gh auth login`).
set -euo pipefail
REPO="Dingirfecho/marathon-muzza"
DEST="$HOME/Documents/Claves Maraton Muzza"
KS="$DEST/maraton-muzza-upload.jks"
mkdir -p "$DEST"
if [ -e "$KS" ]; then echo "Ya existe $KS. No la piso."; exit 1; fi

KEYTOOL=$(command -v keytool || true)
[ -z "$KEYTOOL" ] && [ -x "/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool" ] \
  && KEYTOOL="/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool"
[ -z "$KEYTOOL" ] && { echo "No encuentro keytool. Instalá Android Studio."; exit 1; }

PASS=$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)
"$KEYTOOL" -genkeypair -v -keystore "$KS" -alias upload -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" \
  -dname "CN=Maraton de la Muzza, O=AI-Q.FIT, C=AR" >/dev/null

# Copia de la contraseña en el Llavero de la Mac
security add-generic-password -a upload -s "Maraton Muzza Android keystore" -w "$PASS" -U || true

base64 -i "$KS" | gh secret set ANDROID_KEYSTORE -R "$REPO"
printf '%s' "$PASS" | gh secret set ANDROID_KEYSTORE_PASSWORD -R "$REPO"
printf 'upload' | gh secret set ANDROID_KEY_ALIAS -R "$REPO"

echo
echo "Listo. Clave guardada en: $KS"
echo "Contraseña guardada en el Llavero como 'Maraton Muzza Android keystore'."
echo "Hacé una copia de esa carpeta en un lugar seguro. No la subas al repo."
