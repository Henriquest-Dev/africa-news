#!/bin/bash
# junta os planos com o som -> out/vilao/vilao-1080p.mp4
M=$(dirname "$0")/../build/vilao; ffmpeg -v error -y -i $M/mix.wav -af "volume=5.5dB,alimiter=limit=0.68:attack=4:release=90:level=false:asc=1,aresample=48000" -c:a aac -aac_coder fast -aac_tns 0 -aac_pns 0 -b:a 192k $M/som.m4a
cd "$(dirname "$0")/../out/vilao/seg" && ls *.mp4 | sed "s/.*/file '&'/" > l.txt && ffmpeg -v error -y -f concat -safe 0 -i l.txt -i ../../../build/vilao/som.m4a -map 0:v -map 1:a -c:v copy -c:a copy -shortest -movflags +faststart ../vilao-1080p.mp4
