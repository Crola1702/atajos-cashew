#!/usr/bin/env bash
# Crea el repo en tu GitHub, activa Pages con Actions y hace el primer push.
# Requiere: gh autenticado (gh auth login). Uso: ./publicar.sh [nombre-del-repo]
set -euo pipefail
REPO="${1:-atajos-cashew}"
cd "$(dirname "$0")"

[ -d .git ] || { git init -b main; git add -A; git commit -m "Atajos Cashew como PWA"; }

gh repo create "$REPO" --public --source . --remote origin --push
OWNER="$(gh api user --jq .login)"

# Pages con GitHub Actions como fuente
gh api -X POST "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 \
  || gh api -X PUT "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null

# El push ocurrió antes de activar Pages: relanzar el despliegue
gh workflow run pages.yml --repo "$OWNER/$REPO" --ref main

echo "Repo:  https://github.com/$OWNER/$REPO"
echo "Pages: https://$OWNER.github.io/$REPO/  (listo en 1-2 minutos)"
echo "Sigue el despliegue con: gh run watch --repo $OWNER/$REPO"
