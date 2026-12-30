#!/usr/bin/env bash
# Volta a baixar os pacotes gratuitos (CC0) usados pelo motor: texturas ambientCG + modelos Quaternius.
# Ficam fora do git (assets/textures, assets/packs). Correr depois de a sessão reiniciar:  bash tools/baixar-assets.sh
set -u
cd "$(dirname "$0")/.."
mkdir -p assets/textures/src assets/textures/retro assets/packs
# 1) ambientCG (CC0) — 1K, só a cor; depois versão retro 128 px com 48 cores
for id in Bricks105 Bricks113A Asphalt031 Road012A Grass004 Ground037 Ground111 Planks037A WoodFloor043 Tiles139 Concrete034 Plaster001 PaintedPlaster017 Rock063 Gravel043 CorrugatedSteel009 Metal049A PavingStones126A RoofingTiles013A Fabric086; do
  [ -f "assets/textures/retro/$id.png" ] && continue
  u=$(curl -s -m 30 "https://ambientcg.com/api/v2/full_json?id=$id&include=downloadData" | python3 -c "
import sys,json
a=json.load(sys.stdin)['foundAssets'][0]
print(next(d['fullDownloadPath'] for d in a['downloadFolders']['default']['downloadFiletypeCategories']['zip']['downloads'] if d['attribute']=='1K-JPG'))") || continue
  curl -sL -m 120 -o /tmp/$id.zip "$u" && unzip -qo /tmp/$id.zip "*_Color.jpg" -d assets/textures/src && rm -f /tmp/$id.zip
  python3 -c "
from PIL import Image
im=Image.open('assets/textures/src/${id}_1K-JPG_Color.jpg').convert('RGB').resize((128,128),Image.BOX)
im.quantize(colors=48,dither=Image.Dither.FLOYDSTEINBERG).convert('RGB').save('assets/textures/retro/$id.png')"
  echo "textura $id"
done
# 2) Quaternius (CC0) — pastas públicas do Google Drive
pip install -q gdown >/dev/null 2>&1
for p in "cars 1fKlbDry77iY8KlEoxzUxIAZQL_XhzWlA" "modularstreets 1-YvMpLDYBIy-0Ms7ZlFmUpChTbHku8IJ" "furniture 1CLWStkb7cipC1ZdTunYJXKVqEVwtXWXK" "simplenature 18hb-5HGCLL9BS8jmxkE4h31wmHGeqfts" "publictransport 1GUIE138uPVNraiQEf33dIx9wENhttZ15" "animatedmen 17LibivOaUidsQhSkcxP3YYvDr0n7wIwu" "animatedwomen 1c13R--fMqdR6r2MRlcKKsbPky0__T-yJ" "buildings 1uWCsV9QfnAu8u_QbwkYwOfuU3McME7CA" "simplebuildings 1r-FcNFxC6ziN0oI3GqZJdEkdzglFQHQH" "ultimatechars 1sNi1AfenfPRrvRt5yfaj5QMMd6KKcUJ5"; do
  set -- $p; [ -d "assets/packs/$1" ] && continue
  timeout 900 gdown --folder --quiet "https://drive.google.com/drive/folders/$2" -O "assets/packs/$1" >/dev/null 2>&1 && echo "pacote $1"
done
# 3) Músicas Kevin MacLeod (incompetech.com, CC BY 4.0 — pôr o crédito na descrição de cada vídeo)
mkdir -p assets/music/lib
for t in "Monkeys Spinning Monkeys" "Sneaky Snitch" "Investigations" "Fluffing a Duck" "Scheming Weasel faster" "Run Amok" "Local Forecast - Elevator" "Wallpaper"; do
  f="assets/music/lib/$(echo "$t" | tr ' ' '_').mp3"; [ -f "$f" ] && continue
  curl -s -m 120 -o "$f" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$t").mp3" && echo "música $t"
done
[ -f assets/music/fundo.mp3 ] || cp assets/music/lib/Monkeys_Spinning_Monkeys.mp3 assets/music/fundo.mp3
