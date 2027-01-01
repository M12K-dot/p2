#!/bin/bash
# Le banc d'images : fait tourner les vraies scènes 3D sans navigateur, sur Mesa (OpenGL ES 3), et en tire des PNG.
#   banc3d/lance.sh partie.mts <univers> <mode> <dossier> [LxH] [niveau] [scénario]
# Première fois : compile le pont WebGL vers Mesa. Il faut gcc, Xvfb et libGL, déjà là sur nos machines. Rien n'est installé.
set -e
ici="$(cd "$(dirname "$0")" && pwd)"; mkdir -p /tmp/banc3d
if [ ! -f /tmp/banc3d/gl.node ] || [ "$ici/gl.c" -nt /tmp/banc3d/gl.node ]; then
  inc="$(dirname "$(dirname "$(readlink -f "$(command -v node)")")")/include/node"
  gcc -shared -fPIC -O2 -w -I"$inc" "$ici/gl.c" -o /tmp/banc3d/gl.node -ldl -lX11
fi
pgrep Xvfb >/dev/null || (nohup Xvfb :7 -screen 0 640x480x24 +extension GLX >/tmp/banc3d/xvfb.log 2>&1 &)
for _ in 1 2 3 4 5 6 7 8 9 10; do [ -e /tmp/.X11-unix/X7 ] && break; sleep 0.3; done
script="$1"; shift
cd "$ici/.." && DISPLAY=:7 npx tsx "banc3d/$script" "$@"
