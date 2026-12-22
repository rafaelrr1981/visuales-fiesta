#!/bin/sh
# corre dentro del Android virtual: reparte, comprueba cada vídeo, deshace desde la pantalla y guarda fotos
P=com.leafar.organiza; R=/sdcard/DCIM/videomaping; mkdir -p pantallas
foto() { adb exec-out screencap -p > "pantallas/$1.png"; }
adb install -g android/organiza/build/outputs/apk/debug/organiza-debug.apk
adb push /tmp/dcim/videomaping /sdcard/DCIM/ >/dev/null; adb logcat -c
# el escritorio de Android a veces se atasca en estas máquinas y su aviso taparía la app
adb shell settings put global hide_error_dialogs 1
adb shell am start -W -n $P/.Inicio; sleep 6; foto 1-permiso; adb shell am force-stop $P
adb shell appops set $P MANAGE_EXTERNAL_STORAGE allow; adb shell am start -W -n $P/.Inicio; sleep 8; foto 2-inicio
adb shell am start -W -n $P/.Inicio --ei organiza 100
for i in $(seq 1 200); do sleep 3; [ "$i" = 4 ] && foto 3-aprende; [ "$i" = 12 ] && foto 4-medio; N=$(adb shell "ls '$R/V_SnapTube Video' | wc -l" | tr -d '\r '); [ "$N" -le 1 ] && break; done
sleep 5; foto 5-resultado; adb shell "cd $R && ls -R" | tee pantallas/reparto.txt; adb logcat -d -s Organiza:V AndroidRuntime:E chromium:E | tail -60 | tee pantallas/registro.txt
mal=0; for e in pixel:V_Pixel lineas:V_Lineas nubes:V_Nubes fractal:V_Fractal; do c=${e%%:*}; d=${e##*:}; for n in 6 7; do adb shell "[ -f $R/$d/${c}_$n.mp4 ] && echo si" | grep -q si && echo "bien $c $n" || { echo "MAL $c $n"; mal=$((mal+1)); }; done; done
adb shell "[ -f $R/V_largos/largo_3.mp4 ] && echo si" | grep -q si && echo "bien largo 3" || { echo "MAL largo 3"; mal=$((mal+2)); }
[ "$(adb shell "ls $R/V_1crema | wc -l" | tr -d '\r ')" = 2 ] && echo "bien: nada nuevo en favoritos" || { echo "MAL: hay algo nuevo en favoritos"; mal=$((mal+2)); }
adb shell "[ -f '$R/V_SnapTube Video/roto.mp4' ] && echo 'el roto sigue en su sitio'"
# lo que se lee en la pantalla y el botón Deshacer (dos toques)
ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
for i in 1 2 3 4 5; do sleep 3; ui > pantallas/ui.xml; grep -q 'Deshacer paquete' pantallas/ui.xml && break; W=$(grep -o 'text="Wait"[^>]*bounds="[^"]*"' pantallas/ui.xml | grep -o '\[[0-9]*,[0-9]*\]' | tr -d '[]' | tr '\n' ','); [ -n "$W" ] && adb shell input tap $(echo "$W" | awk -F, '{print int(($1+$3)/2), int(($2+$4)/2)}') && sleep 1; adb shell am start -W -n $P/.Inicio >/dev/null; done; echo "PANTALLA: $(grep -o 'text="[^"]\{2,\}"' pantallas/ui.xml | sed 's/text=//' | head -24 | tr '\n' ' ')"
B=$(grep -o 'text="Deshacer paquete"[^>]*bounds="[^"]*"' pantallas/ui.xml | grep -o '\[[0-9]*,[0-9]*\]' | tr -d '[]' | tr '\n' ',' ); if [ -n "$B" ]; then X=$(echo "$B" | awk -F, '{print int(($1+$3)/2)}'); Y=$(echo "$B" | awk -F, '{print int(($2+$4)/2)}'); adb shell input tap $X $Y; sleep 1; adb shell input tap $X $Y; sleep 4; foto 6-deshecho; N=$(adb shell "ls '$R/V_SnapTube Video' | wc -l" | tr -d '\r '); echo "Tras deshacer hay $N vídeos en la carpeta de descargas (deben ser 10)"; [ "$N" = 10 ] || mal=$((mal+2)); else echo "No encuentro el botón Deshacer"; mal=$((mal+2)); fi
[ "$mal" -le 1 ] || { echo "Fallan $mal de 8"; exit 1; }
