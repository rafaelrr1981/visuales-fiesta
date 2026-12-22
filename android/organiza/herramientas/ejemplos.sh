#!/bin/sh
# carpetas V_ de mentira con cuatro estéticas distintas (dibujadas por ffmpeg) y una carpeta de descargas con vídeos por repartir
set -e
D="$1/videomaping"; mkdir -p "$D/V_Pixel" "$D/V_Lineas" "$D/V_Nubes" "$D/V_Fractal" "$D/V_SnapTube Video" "$D/V_Vacia" "$D/V_1crema" "$D/V_largos"
v() { ffmpeg -v error -y -f lavfi -i "$1" -t 4 -r 24 -pix_fmt yuv420p -c:v libx264 -g "${3:-48}" "$2"; }
n=0; for d in V_Pixel V_Pixel V_Pixel V_Pixel V_Pixel "V_SnapTube Video" "V_SnapTube Video"; do n=$((n+1)); v "life=s=40x72:mold=10:r=12:seed=$n:ratio=0.$((n%4+1)):death_color=#$((n*11+10))0060:life_color=#00ff$((n*9+20)),scale=720:1280:flags=neighbor" "$D/$d/pixel_$n.mp4" 300; done
n=0; for d in V_Lineas V_Lineas V_Lineas V_Lineas V_Lineas "V_SnapTube Video" "V_SnapTube Video"; do n=$((n+1)); v "nullsrc=s=720x1280,geq=lum='255*lt(mod(Y+$((n*7+20))*sin(X/$((n*9+30))+T*2)\,$((n*3+22)))\,3)':cb=$((n*20+60)):cr=128" "$D/$d/lineas_$n.mp4"; done
n=0; for d in V_Nubes V_Nubes V_Nubes V_Nubes V_Nubes "V_SnapTube Video" "V_SnapTube Video"; do n=$((n+1)); v "gradients=s=720x1280:c0=0x$((n*9+10))2060:c1=0xff$((n*8+20))60:c2=0x2040$((n*9+20)):x0=$((n*50)):y0=0:x1=700:y1=1200:nb_colors=3:seed=$n:speed=0.05,gblur=40" "$D/$d/nubes_$n.mp4"; done
n=0; for d in V_Fractal V_Fractal V_Fractal V_Fractal V_Fractal "V_SnapTube Video" "V_SnapTube Video"; do n=$((n+1)); v "mandelbrot=s=720x1280:start_scale=$((n+1)):end_scale=0.0$n:end_pts=60:inner=convergence" "$D/$d/fractal_$n.mp4"; done
# una carpeta de favoritos (la app no puede poner nada ahí) y un vídeo de 46 segundos: manda su estética, así que va a «Pixel» y no a «largos»
cp "$D/V_Pixel/pixel_1.mp4" "$D/V_1crema/favorito_1.mp4"; cp "$D/V_Pixel/pixel_2.mp4" "$D/V_1crema/favorito_2.mp4"
l() { ffmpeg -v error -y -f lavfi -i "$1" -t 46 -r 10 -pix_fmt yuv420p -c:v libx264 -preset veryfast -g 60 "$2"; }
l "life=s=40x72:mold=10:r=10:seed=91:ratio=0.3:death_color=#200060:life_color=#00ff80,scale=360:640:flags=neighbor" "$D/V_largos/largo_1.mp4"; l "gradients=s=360x640:seed=9:speed=0.02" "$D/V_largos/largo_2.mp4"; l "life=s=40x72:mold=10:r=10:seed=93:ratio=0.2:death_color=#400060:life_color=#30ff80,scale=360:640:flags=neighbor" "$D/V_SnapTube Video/largo_3.mp4"
echo roto > "$D/V_SnapTube Video/roto.mp4"; head -c 5000 /dev/urandom >> "$D/V_SnapTube Video/roto.mp4"; find "$D" -type f | sort
