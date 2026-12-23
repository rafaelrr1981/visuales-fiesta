#!/bin/sh
# (am no pasa el permiso de EXTRA_STREAM como hace una galería: por eso va también en -d)
# corre dentro del Android virtual: comparte un vídeo con la app, lo alarga ×4, minimiza, abre otra app, apaga la pantalla y mira si lo termina
P=com.leafar.video; mkdir -p pantallas
foto() { adb exec-out screencap -p > "pantallas/$1.png"; }
reg() { adb logcat -d -s LeaFarVideo:V AndroidRuntime:E; }
js() { B=$(printf '%s' "$1" | base64 -w0); adb shell "am start -n $P/.Inicio --es js 'eval(new TextDecoder().decode(Uint8Array.from(atob(\"$B\"),c=>c.charCodeAt(0))))'" >/dev/null; }
mil() { reg | grep -o 'avance [0-9]*' | tail -1 | cut -d' ' -f2; }
hasta() { for i in $(seq 1 "$2"); do sleep 2; reg | grep -q "$1" && return 0; done; echo "MAL: no llega «$1»"; return 1; }
fin() { foto fin; reg | grep -v 'avance' | tail -40; reg | grep avance | tail -5; adb logcat -d | grep -i 'chromium\|lowmemorykiller\|am_kill\|ForegroundService' | tail -40 > pantallas/sistema.txt; exit "$1"; }
adb install -g android/video/build/outputs/apk/debug/video-debug.apk; adb shell settings put global hide_error_dialogs 1
adb shell dumpsys webviewupdate | grep -i 'current webview'
adb push /tmp/prueba.mp4 /sdcard/Movies/prueba.mp4 >/dev/null; adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null; sleep 3
ID=$(adb shell content query --uri content://media/external/video/media --projection _id --where "\"_display_name='prueba.mp4'\"" | grep -o '_id=[0-9]*' | cut -d= -f2 | head -1); echo "vídeo de ejemplo: $ID"
adb logcat -c; adb shell am start -W -n $P/.Inicio >/dev/null; hasta 'página lista' 60 || fin 1; sleep 3; foto 1-inicio
adb shell am start -a android.intent.action.SEND -d content://media/external/video/media/$ID -t video/mp4 --eu android.intent.extra.STREAM content://media/external/video/media/$ID --grant-read-uri-permission -n $P/.Inicio; sleep 4; foto 2-compartido
js "(async()=>{const T=document.getElementById('traido');console.log('COMPARTIDO '+(T.hidden?'no':T.textContent));console.log('WEBGPU '+(navigator.gpu?!!(await navigator.gpu.requestAdapter().catch(()=>null)):'no hay')+' · '+navigator.userAgent.match(/Chrome\\/[0-9]+/)+' · '+navigator.hardwareConcurrency+' núcleos');document.getElementById('b3').click();for(let i=0;i<40&&document.getElementById('palar').hidden;i++)await new Promise(r=>setTimeout(r,250));document.querySelectorAll('#afac button')[2].click();document.getElementById('ahaz').click()})()"
hasta 'COMPARTIDO Has' 15 || fin 1; hasta 'Creando fotogramas' 90 || fin 1; sleep 12; foto 3-trabajando; A=$(mil); echo "a la vista: $A"
echo "== minimizada, con otra app delante"; adb shell input keyevent HOME; sleep 1; adb shell am start -a android.settings.SETTINGS >/dev/null; sleep 3; adb logcat -c; B0=$(date +%s); sleep 14; foto 4-otra-app; adb shell cmd statusbar expand-notifications; sleep 2; foto 5-notificacion; adb shell cmd statusbar collapse; B=$(mil); echo "minimizada: $B ($(reg | grep -c 'detrás') avisos detrás)"
[ -n "$B" ] && [ "$B" -gt "${A:-0}" ] || { echo "MAL: se para al minimizar"; fin 1; }
echo "== pantalla apagada"; adb shell input keyevent 223; sleep 3; adb logcat -c; hasta 'listo Vídeo listo' 180 || fin 1; echo "terminado con la pantalla apagada: $(reg | grep listo)"
adb shell input keyevent 224; adb shell wm dismiss-keyguard; sleep 2; adb shell cmd statusbar expand-notifications; sleep 2; foto 6-listo; adb shell cmd statusbar collapse; sleep 1
F=$(adb shell "ls /sdcard/Movies/LEA-FAR/" | tr -d '\r' | head -1); echo "guardado: $F"; adb pull "/sdcard/Movies/LEA-FAR/$F" pantallas/salida.mp4 >/dev/null; ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,nb_read_frames,duration -of csv pantallas/salida.mp4 | tee pantallas/salida.txt; grep -q 'video\|h264\|vp' pantallas/salida.txt || fin 1
adb shell dumpsys activity services $P | grep -c 'isForeground=true' | sed 's/^/servicios que quedan encendidos: /'
adb shell am start -n $P/.Inicio >/dev/null; sleep 4; foto 7-vuelta
echo "== quitada de recientes a mitad"; adb logcat -c; js "document.querySelector('#res .to button').click();setTimeout(()=>{document.getElementById('ahaz').click()},900)"; hasta 'Creando fotogramas' 60 || fin 1; sleep 5; adb shell input keyevent HOME; sleep 1; T=$(adb shell dumpsys activity recents | grep -o "Task{[^}]*$P[^}]*}" | grep -o '#[0-9]*' | tr -d '#' | head -1); echo "tarea $T"; adb shell am stack remove "$T"; sleep 3; adb logcat -c; if hasta 'listo Vídeo listo' 150; then echo "bien: termina aunque se quite de recientes"; else echo "AVISO: al quitarla de recientes se para"; fi
adb shell "ls -la /sdcard/Movies/LEA-FAR/"; fin 0
