#!/usr/bin/env bash
# Carga como secrets del repo los datos de la clave de la App Store Connect API.
# En la Mac, desde la carpeta del repo:  bash scripts/cargar-claves-apple.sh /ruta/a/AuthKey_XXXXXXXXXX.p8
# Necesita GitHub CLI (`brew install gh`, `gh auth login`).
set -euo pipefail
REPO="Dingirfecho/marathon-muzza"
P8="${1:-}"
[ -f "$P8" ] || { echo "Uso: bash scripts/cargar-claves-apple.sh /ruta/AuthKey_XXXX.p8"; exit 1; }

# El Key ID viene en el nombre del archivo: AuthKey_<KEYID>.p8
KEY_ID=$(basename "$P8" | sed -n 's/^AuthKey_\([A-Z0-9]*\)\.p8$/\1/p')
[ -z "$KEY_ID" ] && read -rp "Key ID (App Store Connect → Usuarios y acceso → Integraciones): " KEY_ID
read -rp "Issuer ID (arriba de la lista de claves, formato xxxxxxxx-xxxx-...): " ISSUER_ID
read -rp "Team ID (developer.apple.com → Account → Membership, 10 caracteres): " TEAM_ID

gh secret set APPLE_APP_STORE -R "$REPO" < "$P8"
printf '%s' "$KEY_ID"    | gh secret set APPLE_KEY_ID -R "$REPO"
printf '%s' "$ISSUER_ID" | gh secret set APPLE_ISSUER_ID -R "$REPO"
printf '%s' "$TEAM_ID"   | gh secret set APPLE_TEAM_ID -R "$REPO"
echo "Listo: APPLE_APP_STORE, APPLE_KEY_ID, APPLE_ISSUER_ID y APPLE_TEAM_ID cargados."
