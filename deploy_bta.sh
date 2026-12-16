#!/data/data/com.termux/files/usr/bin/bash
# Déploiement BTA : zip (/sdcard/Download) -> GitHub (Tongitaka/Btacademy, main) -> APK signé + EXE (GitHub Actions)
# Usage : bash ~/deploy_bta.sh [-y] [chemin.zip] [apk] [exe]
# SÛR : ne supprime AUCUN fichier du dépôt, ne touche jamais aux clés de signature (elles sont dans les Secrets GitHub :
#       KEYSTORE_B64, KEYSTORE_PASSWORD...). Les mises à jour de l'APK restent donc signées avec la même clé.
set -e
REPO="https://github.com/Tongitaka/Btacademy.git"; DIR="$HOME/Btacademy"; DL="/sdcard/Download"
YES=0; ZIP=""; RUN_APK=0; RUN_EXE=0
for a in "$@"; do case "$a" in -y) YES=1;; apk) RUN_APK=1;; exe) RUN_EXE=1;; *.zip) ZIP="$a";; esac; done

command -v git >/dev/null || pkg install -y git
command -v unzip >/dev/null || pkg install -y unzip
[ -d "$DL" ] || { echo "Lancez d'abord : termux-setup-storage"; exit 1; }

if [ -d "$DIR/.git" ]; then git -C "$DIR" fetch origin main -q && git -C "$DIR" checkout -q main && git -C "$DIR" reset -q --hard origin/main
else git clone -q "$REPO" "$DIR"; fi
git -C "$DIR" config user.name  >/dev/null || git -C "$DIR" config user.name  "Tongitaka"
git -C "$DIR" config user.email >/dev/null || git -C "$DIR" config user.email "tongitakavolasoambola@gmail.com"

if [ -z "$ZIP" ] && [ $RUN_APK$RUN_EXE = 00 ]; then ZIP=$(ls -t $DL/Btacademy*.zip 2>/dev/null | head -1); [ -n "$ZIP" ] || { echo "Aucun Btacademy*.zip dans $DL"; exit 1; }; fi
[ -z "$ZIP" ] && [ -n "$(ls -t $DL/Btacademy*.zip 2>/dev/null | head -1)" ] && [ $RUN_APK$RUN_EXE = 00 ] && ZIP=$(ls -t $DL/Btacademy*.zip | head -1)

if [ -n "$ZIP" ]; then
  echo "Zip : $ZIP"
  T=$(mktemp -d); unzip -q -o "$ZIP" -d "$T"
  SRC="$T"; [ -d "$T/Btacademy-main" ] && SRC="$T/Btacademy-main"
  # copie PAR-DESSUS (rien n'est supprimé) ; on ignore tout ce qui concerne la signature
  cp -a "$SRC"/. "$DIR"/
  rm -f "$DIR"/*.jks "$DIR"/*.keystore "$DIR"/*.p12 2>/dev/null || true
  git -C "$DIR" add -A
  echo "---- Fichiers modifiés ----"; git -C "$DIR" status --short
  if git -C "$DIR" diff --cached --quiet; then echo "Rien de nouveau."; else
    if [ $YES = 0 ]; then printf "Commit + push sur main ? (o/N) "; read r; [ "$r" = o ] || [ "$r" = O ] || { echo Annulé; exit 0; }; fi
    git -C "$DIR" commit -q -m "Mise à jour BTA ($(basename "${ZIP:-deploy}"))"
    git -C "$DIR" push origin main
    echo "Push OK : l'APK signé (release v1.0.N) et l'EXE se construisent tout seuls."
  fi
fi

# lancement manuel facultatif (nécessite : pkg install gh ; gh auth login)
if [ $RUN_APK = 1 ] || [ $RUN_EXE = 1 ]; then
  command -v gh >/dev/null || pkg install -y gh
  [ $RUN_APK = 1 ] && gh workflow run "Build APK" -R Tongitaka/Btacademy -r main && echo "APK lancé"
  [ $RUN_EXE = 1 ] && gh workflow run "Build EXE (Windows)" -R Tongitaka/Btacademy -r main && echo "EXE lancé"
fi
echo "Avancement : https://github.com/Tongitaka/Btacademy/actions"
echo "APK : https://github.com/Tongitaka/Btacademy/releases/latest"
