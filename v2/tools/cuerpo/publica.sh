#!/bin/bash
# Deja Cuerpo 3D en la web que se va a publicar (lo llama .github/workflows/pages.yml). Uso: publica.sh <repositorio> <_site>
# GNM Body v4 (Google, Apache 2.0) de su repositorio oficial de Hugging Face. construye.py lo reduce para el móvil (no va en git: se puede volver a crear) y compara.mjs mide nuestras
# cuentas (v2/cuerpo.js) contra las de Google (gnm/shape de google/gnm) con el modelo de verdad.
# Se hace una vez: si las herramientas no han cambiado (huella), se copia el que ya está en la web. Y si Hugging Face no contesta, también: una publicación nunca se queda sin cuerpo ni colgada.
G=$1; S=$2; T=$G/v2/tools/cuerpo; WEB=https://rafaelrr1981.github.io/visuales-fiesta; D=/tmp/gnmb; mkdir -p $D/w/thumbs $D/w/opts "$S/lib/body" "$S/v2/lib/body"; cd $D
H=$(cat "$T"/*.py "$T"/*.mjs "$G/v2/cuerpo.js" "$G/v2/lib/head/gnm.bin.gz" | sha256sum | cut -c1-16)
TH=$(grep -oE "\('[a-z-]+', (dict|[{])" "$T/miniaturas.py" | cut -d"'" -f2 | sed 's/^/thumbs\/cuerpo-3d-/;s/$/.webp/'); OP="cuests-arcilla cuests-malla cuests-rayos cuests-puntos cusuelos-sin-suelo cusuelos-sombra cusuelos-espejo cuencs-automatico cuencs-cuerpo-entero cuencs-medio-cuerpo"
pon() { cp "$1" "$S/lib/body/cuerpo.bin.gz" && cp "$1" "$S/v2/lib/body/" && echo "$2" | tee "$S/lib/body/huella.txt" > "$S/v2/lib/body/huella.txt"; }
deweb() { curl -fsSL --retry 3 -o w/cuerpo.bin.gz $WEB/lib/body/cuerpo.bin.gz && gzip -t w/cuerpo.bin.gz && pon w/cuerpo.bin.gz "$1" || return 1; for f in $TH $(for o in $OP; do echo opts/$o.webp; done); do curl -fsSL --retry 2 -o w/$f $WEB/$f && cp w/$f "$S/$f" && cp w/$f "$S/v2/$f" || echo "sin $f"; done; }
if [ "$(curl -fsSL --retry 2 $WEB/lib/body/huella.txt 2>/dev/null)" = "$H" ] && deweb "$H"; then echo "Cuerpo 3D: el de la web, sin cambios ($H)"; exit 0; fi
haz() { pip install -q etils jaxtyping scipy typing_extensions pillow
  R=https://huggingface.co/google/gnm-v4/resolve/main; [ -s gnm_body.npz ] || timeout 240 curl -fsSL --retry 2 -o gnm_body.npz $R/v4_0/gnm_body.npz || timeout 60 curl -fsSL -o gnm_body.npz $R/gnm_body.npz || { rm -f gnm_body.npz; return 1; }   # cada versión menor en su carpeta (v4_0), como en gnm_data_loader.py
  echo '262c7a3ff1a3b28926b3b251324a58c465eace7a8d1950c9da28f41db3556353  gnm_body.npz' | sha256sum -c - || echo "::warning::GNM Body ha cambiado en Hugging Face (otra huella): se convierte igual y lo comprueba compara.mjs"
  timeout 120 git clone -q --depth 1 https://github.com/google/gnm repo || return 1
  python "$T/construye.py" gnm_body.npz "$G/v2/lib/head/gnm.bin.gz" cuerpo.bin.gz informe.json && python "$T/referencia.py" gnm_body.npz repo informe.json ref.json && timeout 300 node "$T/compara.mjs" cuerpo.bin.gz ref.json || return 1
  cp cuerpo.bin.gz "$G/v2/lib/body/" && timeout 120 node "$T/marioneta-prueba.mjs"   # la marioneta con el esqueleto de verdad (puntos de una postura conocida → ¿la copia?, también en espejo); solo informa
  pon cuerpo.bin.gz "$H"
  # sus miniaturas (índice y fichas de opciones), dibujadas con el modelo de verdad; si fallan, la app enseña el nombre en su lugar
  python "$T/miniaturas.py" gnm_body.npz repo "$S" && cp "$S"/thumbs/cuerpo-3d-*.webp "$S/v2/thumbs/" && cp "$S"/opts/cu*.webp "$S/v2/opts/" || echo "::warning::Cuerpo 3D: sin miniaturas"; }
haz && { echo "Cuerpo 3D: hecho de nuevo ($H)"; exit 0; }
echo "::warning::Cuerpo 3D: no se ha podido preparar; se deja el que ya estaba en la web"; deweb "de-la-web" || { echo "::error::Cuerpo 3D: tampoco está en la web"; exit 1; }
