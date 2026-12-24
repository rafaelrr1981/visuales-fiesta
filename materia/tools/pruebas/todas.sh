#!/bin/sh
# Pasa las pruebas de Materia una detrás de otra (unos minutos cada una; aquí no hay gráfica). sh todas.sh [nombres]
# Cada una deja sus capturas en /tmp/paseo: hay que MIRARLAS, que no salga error no basta.
cd "$(dirname "$0")/../../.." || exit 1
P=materia/tools/pruebas; mkdir -p /tmp/paseo; [ -d $P/datos/p ] || python3 $P/prepara.py
for n in ${@:-nucleo fija viva paseo_web app_movil guia hondo medir grabar vertical oscuro paseo_app ruta taller sala sala_app visuales lampara video_app video_directo fantasma paseo_corto rehacer}; do
  a=$(date +%s); case $n in
    nucleo) mkdir -p /tmp/paseo/bin && gcc -O3 -march=native -ffast-math -DNATIVO $P/nucleo.c -o /tmp/paseo/bin/nucleo -lm && /tmp/paseo/bin/nucleo $P/datos/a/f 140 0.85 1 /tmp/paseo/a.txt && python3 $P/error_camara.py /tmp/paseo/a.txt $P/datos/cam_a.txt ;;
    fija) python3 $P/fija.py /tmp/paseo/fija.png 480 270 'anfora|polvo|2' 'iglesia|cotas|1.5' ;;
    viva) python3 $P/viva.py /tmp/paseo/viva.png 480 270 "datos/viva/iglesia0.jpg|datos/viva/iglesia0.f32|polvo|1.5" ;;
    guia|hondo) node $P/$n.mjs ;;
    paseo_web) python3 $P/paseo_web.py a 140 '{red:1,maxK:9}' /tmp/paseo/a && cp /tmp/paseo/a.mat $P/datos/mf.mat ;;
    *) python3 $P/$n.py ;;
  esac > /tmp/paseo/$n.log 2>&1; r=$?; e=$(grep -c -E 'ERR|Traceback|Error' /tmp/paseo/$n.log)
  echo "$n: $([ $r = 0 ] && [ "$e" = 0 ] && echo bien || echo "MAL (salida $r, errores $e)") · $(($(date +%s)-a)) s"
done
