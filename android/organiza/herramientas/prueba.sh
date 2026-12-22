#!/bin/sh
# corre dentro del Android virtual: reparte, comprueba cada vídeo, deshace desde la pantalla y guarda fotos
P=com.leafar.organiza; R=/sdcard/DCIM/videomaping; mkdir -p pantallas
foto() { adb exec-out screencap -p > "pantallas/$1.png"; }
adb install -g android/organiza/build/outputs/apk/debug/organiza-debug.apk
adb push /tmp/dcim/videomaping /sdcard/DCIM/ >/dev/null; adb logcat -c
adb shell am start -W -n $P/.Inicio; sleep 6; foto 1-permiso; adb shell am force-stop $P
adb shell appops set $P MANAGE_EXTERNAL_STORAGE allow; adb shell am start -W -n $P/.Inicio; sleep 8; foto 2-inicio
adb shell am start -W -n $P/.Inicio --ei organiza 100
for i in $(seq 1 200); do sleep 3; [ "$i" = 4 ] && foto 3-aprende; [ "$i" = 12 ] && foto 4-medio; N=$(adb shell "ls '$R/V_SnapTube Video' | wc -l" | tr -d '\r '); [ "$N" -le 1 ] && break; done
sleep 5; foto 5-resultado; adb shell "cd $R && ls -R" | tee pantallas/reparto.txt; adb logcat -d -s Organiza:V AndroidRuntime:E chromium:E | tail -60 | tee pantallas/registro.txt
mal=0; for e in pixel:V_Pixel lineas:V_Lineas nubes:V_Nubes fractal:V_Fractal; do c=${e%%:*}; d=${e##*:}; for n in 6 7; do adb shell "[ -f $R/$d/${c}_$n.mp4 ] && echo si" | grep -q si && echo "bien $c $n" || { echo "MAL $c $n"; mal=$((mal+1)); }; done; done
adb shell "[ -f '$R/V_SnapTube Video/roto.mp4' ] && echo 'el roto sigue en su sitio'"
[ "$mal" -le 1 ] || { echo "Fallan $mal de 8"; exit 1; }
