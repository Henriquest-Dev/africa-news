# prévias de todos os planos em 4 processos: sh ver4.sh
node -e "const {TL}=require('./filme.cjs');console.log(TL.linhas.map(l=>l.id).join('\n'))" > /tmp/ids.txt
rm -f ../build/recorte/previas/*; for k in 0 1 2 3; do node filme.cjs ver $(awk "NR%4==$k" /tmp/ids.txt) & done; wait; ls ../build/recorte/previas | wc -l
