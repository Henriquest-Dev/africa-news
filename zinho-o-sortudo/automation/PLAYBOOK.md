# Automação do canal "Zinho, o Sortudo"

Este ficheiro é o manual que cada sessão automática (tarefa agendada) segue. Meta semanal:
**4 vídeos longos (~5 min) + 6 Shorts (30–60 s)**, sem custos: só o Claude Code e a API do YouTube.

## Calendário de publicação (ritmo atual, para poupar créditos)

**1 Short por dia (7 por semana), às 12h de Brasília (15:00 UTC)** — pedido do dono do canal em 19/11/2026.
**Modo poupança**: se `automation/modo.txt` disser `poupar` (o dono do canal avisa no chat que o uso do Claude não chega
até à renovação de quinta), só se publica segunda, quarta, quinta e sábado; nos outros dias a sessão não faz nada.
Volta a `normal` na quinta da renovação. Vídeos longos em pausa. Cada Short: 30–55 s (secção "Formato atual").

**Pesquisa semanal (segundas)**: antes do vídeo, pesquisar rapidamente (2–3 buscas) canais famosos do mesmo nicho
(animação estilo Roblox, histórias "nesse mundo", vídeos de escolha 1-2-3, terror curto) e o que está a viralizar;
anotar 3–5 aprendizados concretos em "Aprendizados" no fim deste ficheiro e aplicá-los nos vídeos da semana.
Nunca copiar roteiros, personagens ou títulos de outros canais — só formatos e técnicas.

A sessão de produção corre todos os dias às 03:23 de Maputo (01:23 UTC) e prepara o Short desse dia
(upload privado com `publishAt` às 15:00 UTC).

## Formato atual (desde 29/11/2026, pedido do dono) — "E se você…?" estilo Toddyn — SUBSTITUI os formatos abaixo

O dono disse que os Shorts curtos com diálogos "não fazem sentido" e estão a flopar, e pediu para seguir o estudo do
vídeo do Toddyn (ver `automation/ESTUDO-TODDYN.md`). A partir de agora:

- **Pergunta "E se você…?"** (física impossível, lógica de jogo, curiosidade, sobrevivência ou terror curto),
  narrada na **2.ª pessoa** ("Imagina que você…"); o **Zinho faz a experiência** no mundo dele.
- **62–80 s** (mais de 1 minuto para valer no TikTok), vertical 1080x1920, só NARRADOR (sem diálogos entre crianças).
- **Estrutura de 5 partes:** Gancho (≤3 s, a pergunta em texto grande no topo) → Contextualização → Progressão
  (pequenas recompensas a cada ~6 s) → Escala (obstáculo / inesperado) → Payoff (entrega a promessa + reviravolta).
- Uma só ideia, causa → efeito em cada plano. Resumir numa frase antes de escrever.
- Narração primeiro, imagem segue o áudio; pré-visualização, corrigir, só depois render final.
- Ideias nossas, nunca os títulos ou roteiros do Toddyn.

## Formatos dos Shorts (23/11 a 28/11/2026 — SUBSTITUÍDO pelo formato "E se você…?" acima)

O dono do canal disse que os vídeos de portas "não têm sentido" (cenas soltas sem ligação: cozinha → sala → rua).
A partir de 24/11 a **série das portas acabou**. Rodar estes três formatos, todos com **pegada Roblox**:

| Dia (UTC) | Formato |
|---|---|
| seg, qui | **Noob vs Pro vs Hacker** |
| ter, sex | **Pobre vs Rico** |
| qua, sáb | **História triste/emocional** |
| dom | repetir o formato com mais views na semana (videos.list) |

**Regra de ouro — a história tem de fazer sentido:** UMA premissa, UM lugar (no máximo dois), causa → efeito em
cada plano (cada fala responde à anterior). Antes de escrever, resumir o vídeo numa frase "X quer Y, mas Z, então…";
se não couber numa frase, reescrever. Nada de cenas aleatórias só para variar cenário.

1. **Noob vs Pro vs Hacker** — o MESMO desafio feito por três níveis, cada um mais exagerado, com contador no topo
   (`card` "NOOB" / "PRO" / "HACKER"). Noob = `ZINHO` (falha de forma engraçada), Pro = `BETO` (faz bem, convencido),
   Hacker = `DUDU` ou `KAKA` (faz o impossível com o motor: gigante de pedra, chuva de moedas, espada de cristal,
   `blackout`, voar com `float`). Final: o noob ganha por sorte (é o Zinho, o Sortudo) ou o hacker é apanhado pela
   Dona Neide com o chinelo. Desafios: prova surpresa, fila da padaria, apanhar o ônibus, esconde-esconde,
   fugir do Sorriso, ganhar o baú da praça, jogo de futebol. Pedido de comentário: "Você é noob, pro ou hacker?".
2. **Pobre vs Rico** — o Zinho (pobre) e um NPC rico (criar `ENZO` em `CHARS` se não existir: roupa dourada, óculos
   escuros, corrente; voz em `tts.py`) lado a lado no MESMO momento (lanche da escola, aniversário, Natal, presente da
   mãe, dia de chuva). Cortes alternados rico/pobre a cada ~2 s com `card` "RICO" / "POBRE". Reviravolta final com
   coração: o pobre ganha o que importa (amigos, a mãe, sorte). Pedido de comentário: "Time pobre ou time rico?".
3. **História triste/emocional** — mini-novela de 40–55 s com UM conflito: ex. o noob que ninguém escolhe para o time,
   o cão Bolinha que se perdeu, a mãe que trabalha à noite, o amigo que mudou de cidade. Música mais baixa no início,
   falas curtas, rosto em grande (`e: 'sad'`, `'headdown'`), final que vira (alegria) e volta ao 1.º plano.
   Pedido de comentário: "Você já passou por isso? Sim ou não".

Ganchos (1.º quadro, `card` no topo): começar pelo conflito, não pelo cenário — "O NOOB, O PRO E O HACKER NA PROVA",
"RICO VS POBRE NO NATAL", "NINGUÉM ESCOLHEU O ZINHO…". Manter as regras técnicas de baixo (30–55 s, corte a cada ~2 s,
loop, `hq/blocky`, música). O Sorriso fica como convidado ocasional (ex.: hacker, ou vilão da história triste).

## Regras técnicas dos Shorts (desde 18/11/2026; a parte dos "formatos que testamos" está substituída acima)

Análise de 18/11 (9 Shorts): os de ~55 s fizeram 2.200–3.300 views; os de ~1:30 ficaram em 1.200–1.700. O que
falhava: vídeos longos demais, 1.º quadro escuro/parado, um corte a cada ~6 s, formato a mudar toda a semana, poucos
vídeos e final sem loop. Regras novas (substituem as de 12/11 e as regras de duração/gancho mais abaixo):

- **Duração 30–55 s.** Nunca mais de 60 s.
- **1.º quadro = a imagem mais forte**, já em movimento, com texto grande no topo que diz a promessa
  (`card: { t, s, at: 0, top: true }` fica visível desde o 1.º quadro). Personagem grande no ecrã, cena clara.
- **Um corte a cada ~2 s** (15+ planos em 30–40 s), câmara sempre a mexer (`pos2`/`push`).
- **Pedido de comentário de uma palavra/número logo no início** (até ao 3.º plano), não só no fim.
- **Final em loop**: a última frase leva de volta à primeira, e o último plano termina no mesmo enquadramento do
  primeiro. Sem cartão final nos vídeos em loop.
- **Formatos que testamos agora** (manter o mesmo formato vários vídeos seguidos):
  1. **Escolha** ("Escolhe uma porta: 1, 2 ou 3") — modelo `episodes/short-11-portas.js`, cenário `set: 'domain'`
     com `domain.deco: 'doors'` (`open`, `opened`). Variações: caixas, botões, cartas, presentes, caminhos.
  2. **"Seu mês de nascimento define…"** — modelo `episodes/short-10-dominio-mes.js` (em versão curta: 6 meses
     por vídeo ou ritmo de ~2,5 s por mês).
  3. **Gancho de duplo sentido** (os 3 melhores do canal) — modelo `short-03-ugo-cidade.js`.
- **Visual de bonecos de blocos**: `hq: true, blocky: true` no 1.º plano; personagens do canal (Zinho, Dona Neide =
  `mae`, Beto, Lia, Seu Juca, `prof`, Ugo), gigante de pedra (`fx.giant`), espada, chinelo (`prop: 'chinelo'`,
  pose `threat`). Nada de modelos, logótipos ou personagens desenhados de terceiros (nomes de técnicas de anime
  podem ser citados, com aviso de vídeo de fã na descrição).
- **Proporções Roblox (R6)** desde 18/11: no modo `blocky` os personagens têm pernas do tamanho do tronco e cabeça pequena
  (`R6` em `web/scene.js`, medidas tiradas do rig Noob que o dono do canal mandou). Os grandes planos com `at:` mostram
  agora cabeça e tronco; para um rosto em grande, usar `d` 2.0–2.4.
- **Corpo R15** desde 18/11: com `assets/models/r15.obj` presente, todos os personagens em modo `blocky` usam o corpo R15
  (modelo sem textura do dono do canal) com as cores/roupas de cada um; sem o ficheiro, cai para os blocos R6.
- **Cenário `set: 'praca'`** (cidade do Zinho): praça redonda de pedra com fonte no centro (0,0), lojas a norte
  (z≈-17: PADARIA DA ROSA x-13, ESCOLA x-4.5, SORVETERIA x4.5, MERCADINHO DO TONHO x13) e a sul (z≈17, LAN HOUSE x4.5),
  bancos e postes à volta (raio ~9–12), portal "BAIRRO DO ZINHO" em x=-30, riacho e ponte de madeira em x=33,
  e a **porta proibida** (moldura escura, porta roxa a brilhar, correntes, placa "NÃO ABRA") em (-22, -12) — boa para
  histórias de mistério. Exemplo de câmaras em `episodes/teste-praca.js`.
- **NPCs do bairro** (com voz no `tts.py`): `ROSA` (Dona Rosa, padeira), `TONHO` (Seu Tonho, mercadinho), `DUDU` e `KAKA`
  (amigos do Zinho), além da turma de sempre (ZINHO, MAE, BETO, LIA, JUCA, PROF).
- **Elenco misto** desde 18/11: Zinho, Beto e Dudu são bonecos Noob R6 (`body: 'r6'`, braços em duas partes); os outros
  usam o corpo R15. Todos têm **cotovelos** animados (falar, acenar, correr com braços dobrados, chinelo a chicotear).
- **Terror**: `tod: 'horror'` (noite com nevoeiro denso, postes a piscar), `fx.blackout` também apaga os postes da praça,
  `fx.door = { chains: 0–3, open: 0..1 ou [de, até], knock: true }` controla a porta proibida, e a criatura
  `SORRISO` (`sorriso`, pose `creep`, olhos brancos inclinados e sorriso com dentes) vive atrás dela.
  Modelo: `episodes/short-12-porta-proibida.js`.
- **Modelos externos** em `assets/models/` (fora do git, dados pelo dono do canal): `sword.obj` + `sword_diffuse.png`
  (espada de cristal, substitui a espada de caixas) e Forest Pack (`trees.fbx`, `rocks.fbx`, `cliffs.fbx`) pintado por
  altura, espalhado na rua (atrás das casas e no horizonte) e no campo (`set: 'wild'`). Se a pasta faltar, o motor usa
  os modelos próprios. NÃO usar: o busto de pessoa real, o mapa .rbxl de outro jogo nem as peças do pacote pago dentro
  do Lobby.
- **Música**: `music: 'file:assets/music/fundo.mp3'`, `musicGain: 0.2`, `duck: 0.6` (ficheiro fora do repositório;
  se faltar, usar a música do motor e avisar). Voz: `voiceSpeed` 1.1–1.2.
- **Título** curto com a promessa e 1 emoji; tags descritivas do formato (ver `short-11-portas.js`), `categoryId: '1'`.
- **Câmaras**: ver sempre uma folha de quadros (`render --preview`) antes do render final; legenda com `capY: '37%'`
  para não tapar caras quando o personagem está em baixo.
- Render de ~40 s leva ~40 min; correr em segundo plano com limite de 2 h (retoma dos quadros guardados).

## Segredos (nunca no repositório)

Na sessão principal ficam em `ytenv.sh` na pasta de rascunho (scratchpad) da sessão — basta `. <scratchpad>/ytenv.sh`.
Em sessões novas, vêm das variáveis de ambiente da nuvem:

- `IMG_API_KEY` — imagens das thumbnails (Pollinations, modelo grátis)
- `GEMINI_API_KEY` — vozes Gemini (grátis: 10 pedidos/dia/modelo; o modo em lote gasta 1 pedido por personagem)
- `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` — upload para o YouTube (ver "Configuração única")

Se faltar a chave do Gemini ou a quota acabar, `tools/tts.py` usa as vozes grátis da Microsoft.
Se faltarem as credenciais do YouTube, a sessão não renderiza (o contentor é temporário e o vídeo
perder-se-ia): faz commit só do roteiro e termina com um relatório a dizer o que falta configurar.

## Passos de cada sessão de produção

1. **Preparar o ambiente**: `cd zinho-o-sortudo && npm install && pip install edge-tts numpy scipy`.
2. **Ver o que publica hoje** (tabela acima, em UTC) e, para cada vídeo, escolher o primeiro tema
   `pendente` do tipo certo em `automation/topics.json`.
   Se um tema em `topics.json` tem `publish_at` para hoje (status `roteiro pronto`), usar esse roteiro (`episodio`) em vez
   de escrever outro: saltar o passo 3 e seguir do passo 4. Cada vídeo só é produzido e enviado no dia em que publica.
3. **Escrever o roteiro** em `episodes/<AAAA-MM-DD>-<slug>.js`, copiando a estrutura de um episódio existente
   (longo: `02-ouro.js`; Short: `short-02-7dias.js`) e exportando também `meta`:
   ```js
   export const meta = { kind: 'long' | 'short', title: '…', description: '…', tags: ['…', '…', '…'],
                         thumb: { t: 12.5, lines: 'E SE A SUA|ALTURA|DOBRASSE?', accent: 1, badge: 'DIA 10' } };
   ```
   Regras do roteiro:
   - **Gancho de duplo sentido** (pedido do dono do canal, é o que mais viraliza): 1.ª frase com uma palavra de duplo
     sentido do português do Brasil que depois se revela inocente (ex.: "o faraó me mostrou a cobra dele" → a cobra da
     coroa), e 2–3 piadas leves de duplo sentido ao longo do vídeo. Sem palavrão nem nada explícito. Palavra-chave
     de comentário ligada ao gancho. Renderizar com `hq: true` no 1.º plano (gráficos melhores).
   - **Original**: personagens do canal (Zinho, Dona Neide, Beto, Lia, Seu Juca, professora, Ugo, Kika, a gata Sombra),
     nunca personagens, músicas, letras ou textos de terceiros.
   - **Longo (~5 min, 55–70 planos)**: gancho nos primeiros 5 s, contador no canto (HUD) que escala, carimbos "DIA N",
     um gancho de retenção a meio ("espera até o dia…"), virada no fim e pergunta para os comentários.
   - **Short (30–60 s, vertical)**: `style2: true, cap: true` em todos os planos, gancho com promessa aberta no
     1.º segundo, cortes de 2–3 s, uma pergunta ao público e pedido de comentário com palavra-chave.
   - Factos (história, ciência) têm de estar corretos.
   - Variar temas e cenários; reutilizar cenários existentes e só criar novos em `web/scene.js` quando o tema exigir.
4. **Gerar**: `node tools/export-story.mjs episodes/<ficheiro>.js && python3 tools/tts.py && python3 tools/build_audio.py`.
   Ajustar duração (Short: `voiceSpeed`, `lead`, `tail`, `min`) até caber no alvo.
5. **Rever**: pré-visualizar um quadro a 60% de cada plano (`node tools/render.mjs --preview …`, Shorts com
   `--w 1080 --h 1920`), juntar numa folha de contacto com ffmpeg, olhar e corrigir câmaras dentro de paredes,
   cabeças a tapar caras, textos fora do ecrã.
6. **Renderizar**: longo `node tools/render.mjs --workers 4`; Short `node tools/render.mjs --w 1080 --h 1920 --workers 4`.
   O render é retomável: se a tarefa em segundo plano parar (limite de 2 h), voltar a lançar o mesmo comando.
7. **Thumbnail** (só longos), no estilo do canal de referência: 3 painéis lado a lado, cada um com um número/rótulo
   ENORME no topo: sempre o DIA (ex.: `DIA 1 | DIA 5 | DIA 10`), e cada painel mostra EXATAMENTE o acontecimento
   desse dia no roteiro (ler os carimbos `DIA N` do episódio e escolher 3 momentos visuais: começo, meio e clímax).
   Cada painel é uma imagem gerada pelo modelo GRÁTIS da Pollinations, com o render do Zinho dos vídeos como
   referência (assets/zinho-referencia.jpg), para o personagem 2D sair fiel (a descrição fixa do Zinho e do estilo já
   vai em todos os pedidos; o objeto/situação tem de ficar colado ao Zinho para não se perder no corte):
   `python3 tools/pollinations_image.py "<cena do painel>" --out out/thumbai/<ep>-a.jpg --seed <n>` (×3), depois
   `node tools/thumb-compose.mjs --panels "out/thumbai/<ep>-a.jpg:<rótulo>|…" --accent 2 --out out/thumb-<ep>.jpg`.
   Ver o resultado; se um painel não mostrar a situação, gerar de novo com outro seed. Precisa de IMG_API_KEY (ytenv.sh).
8. **Upload agendado**: `python3 tools/youtube_upload.py out/zinho-<ep>.mp4 build/<ep>/meta.json --thumb out/thumb-<ep>.jpg --publish-at <ISO UTC>`.
8b. **Post da comunidade** (todos os vídeos novos, longos e Shorts; nunca para os já publicados). A API do YouTube
   NÃO permite publicar posts na aba Comunidade, por isso o post é escrito aqui e entregue ao dono do canal no
   relatório, pronto a copiar, para ele publicar quando o vídeo estrear. Guardar em `out/post-<ep>.txt` com:
   - 1.ª linha: título chamativo, curto, com 1–2 emojis (ex.: "🦖 Um T. rex no ponto de ônibus?!");
   - 2–3 linhas de descrição chamativa, com curiosidade/pergunta que puxe comentário (sem spoiler do final);
   - linha de hashtags, TODAS em minúsculas e sem acentos/espaços (ex.: `#zinhoosortudo #ese #dinossauros #shorts`);
   - última linha: "▶️ Assiste aqui: https://youtu.be/<video_id>".
   Português do Brasil, original, nunca copiar textos de outros canais.
9. **Registar**: marcar o tema como `feito` em `topics.json` com `video_id`, fazer commit do episódio e do
   `topics.json` e push no ramo indicado pela sessão.
10. **Relatório final**: título, link, hora agendada e qualquer problema (quota, upload privado, etc.).

## Limites e cuidados

- Projetos da API do YouTube por auditar: os uploads ficam **privados** até a auditoria (formulário grátis
  "YouTube API Services – Audit and Quota Extension"). Até lá, o dono do canal publica à mão no YouTube Studio.
- Quota grátis do YouTube: 10 000 unidades/dia; cada upload + thumbnail custa ~1 650 → até 6 vídeos/dia.
- Thumbnails personalizadas exigem canal verificado por telefone.
- Marcar sempre como conteúdo sintético (`containsSyntheticMedia`, já feito pelo script).
- O YouTube desmonetiza conteúdo repetitivo/produzido em massa: cada vídeo precisa de história própria.

## Aprendizados (atualizar todas as semanas)

- 18–19/11: formato de escolha 1-2-3 com loop foi o melhor dos vídeos novos (portas: 1.981 views e 9 comentários em
  menos de 24 h). Histórias de 1:30 e continuações (parte 2) caem. Terror curto: views médias, 0 comentários — testar
  pedido de comentário mais forte no terror.
- 21/11: portas continua no topo (3.247 views, 19 comentários); a porta proibida (terror) é o 2.º (2.196). Baús (1.428),
  botões (1.761) e narrador (1.209, ainda a subir) ficaram abaixo. Teste de hoje: juntar os dois vencedores — portas +
  Sorriso (`short-16-portas-sorriso.js`). Se ganhar, repetir "portas + reviravolta" em vez de trocar o objeto da escolha.
- 22/11: portas + Sorriso fez 1.865 views em ~10 h (o melhor arranque desde as portas). Mantém-se "portas +
  reviravolta com o Sorriso" como série: hoje `short-17-portas-desejo.js` (o desejo é negado pelo Sorriso).
- 23/11 (pesquisa de segunda + números): portas+Sorriso 2.074 views em 1,5 dia; portas+desejo 1.194 no mesmo tempo
  → **o medo no título ganha** ("tem o Sorriso" > "realiza um desejo"). Aprendizados aplicados a partir de hoje:
  1. **Título e cartão com medo/ameaça** ("só uma NÃO tem o Sorriso"), nunca recompensa neutra.
  2. **Cada porta é uma mini-recompensa de ≤6 s** (curva em patamar dos vídeos de lista): abre → situação → piada/susto.
  3. **Re-gancho antes da saída natural** (antes da porta 3): "Então a três é a segura. Né?".
  4. **Fechar sempre a curiosidade** do gancho (reviravolta que responde à pergunta) — gancho sem resposta é isco e corta a retenção.
  5. **A última frase repete a 1.ª** quase palavra por palavra (o loop conta como nova visualização). Pedir ao dono do
     canal para responder aos comentários na 1.ª hora depois da estreia (sinal de envolvimento cedo).
