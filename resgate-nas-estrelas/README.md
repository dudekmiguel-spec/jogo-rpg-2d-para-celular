# Resgate nas Estrelas

Jogo de plataforma 2D em pixel art 16-bit com cores vibrantes, inspirado no visual dos clássicos de plataforma (arte própria, nada copiado). Tem fases de nave, mapa de mundo, batalhas de ritmo, gacha de robôs ajudantes, fases da esmeralda, uma fase secreta no espaço e 4 finais. Funciona 100% offline.

**Visual:** cenário em traço fino, na mesma proporção dos personagens e com moradores em cada mundo: vizinhos e gatos na rua, operários no ferro-velho, biscoitos no planeta de doces, foguinhos no magma, toupeiras nos cristais e robôs faxineiros na nave-mãe. O fundo tem camadas com parallax e cada subterrâneo tem a sua parede. Tudo é desenhado pelo próprio código, em `game/js/cenario.js` e `game/js/world.js`.

**Fases:** cada uma tem um formato próprio (`game/js/levels.js`) e sobe e desce de verdade: a rua tem esgoto e telhados; o ferro-velho entra numa fábrica com esteiras, prensas e tubos; os outros mundos têm torres, poços, colunas de vento, ilhas no céu e cavernas. Quase sempre há mais de um caminho até o fim: por cima, pelo meio ou por baixo.

**Embarque:** quando a próxima parada é no espaço, a nave espera depois da placa de chegada e o Téo corre, pula na cabine e decola.

**Loops:** só dá para completar com velocidade. Andando ou correndo normal, o Téo sobe um pouco, perde a força e volta. Pegue embalo com a arrancada, uma placa de impulso ou uma ladeira.

**Sem níveis:** o Téo sempre tem 5 corações e cada golpe tira 1. Quem fica mais difícil são as fases. Cada 50 moedas da fase recuperam 1 coração (ou viram 10 gemas, se a vida estiver cheia).

**Inimigos e chefes:** cada mundo tem 4 inimigos próprios (um anda, um tem espinho, um pula e um voa), desenhados em `game/js/foes.js`. Todo chefe tem mais de uma forma e se transforma na sua frente. A primeira forma tem um **escudo azul**: desvie dos ataques até o chefe cansar e bata enquanto ele está ofegante. A última ataca sem parar e tem um **campo rosa** que repele a chave de fenda: só dá para acertar pulando em cima. O chefe do ferro-velho joga blocos de sucata prensada, que empilham na arena e servem de degrau.

**História sem painéis:** a abertura, a garagem, a escolha final e os finais são cenas animadas (`game/js/cine.js`).

**Personagens:** todos os humanos são desenhados em `game/js/gente.js` na mesma resolução do cenário, com contorno de 1 pixel, sombra e brilho. Os quadros são calculados a partir de poses. O Téo tem mais de 260 quadros só de passagem (começar a andar, frear, parar, virar, agachar, pousar, se equilibrar na beirada, flutuar no vento, empurrar parede...) e mais 144 de passada, que muda aos poucos com a velocidade.

**Nave:** desenhada por partes em `game/js/nave.js`, com o Téo visível na cabine. Tem 4 níveis, comprados com gemas na garagem: cada um muda a nave inteira (tamanho, asas, motores), dá mais tiros e mais vida. A montagem é uma cena: o Téo dá a volta na nave parafusando, martelando e soldando.

## História
A mamãe e a irmã de Téo (Lia) foram raptadas pelos Glorps. Téo cata sucata na rua, monta uma nave na garagem, atravessa o espaço e enfrenta o Imperador Glorx, que o obriga a escolher: levar a mãe ou a irmã.

## Como jogar
- **Joystick** (lado esquerdo da tela): andar; para baixo, descer de plataformas; para cima, olhar para o alto
- **A**: pular (segure para pular mais alto)
- **Arrancada:** joystick **para cima** + **A**. As pernas giram no mesmo lugar; solte o joystick para disparar. Cada toque em A carrega mais rápido
- **B**: jogar a chave de fenda. Ela cai, quica no chão e nas paredes e ricocheteia nos inimigos; com o joystick para cima, vai alto
- **★**: toque = giro (custa Fúria) · **segure** com Fúria cheia = **Forma Supernova** (só depois de liberar)
- Nave: o mesmo joystick; o tiro é automático; o botão **B** solta bomba; **★** vira Supernova
- Teclado (PC): setas, Espaço, X, C (★). Na nave, C solta bomba e V é a ★

## Forma Supernova (difícil de liberar)
1. Tire **nota A ou S com todos os cantores**: MC Zeca, DJ Gloop, Brasa, Lumi e o **Téo Sombrio**, que só aparece (na Nave-Mãe e no **♪ PALCO**) depois de vencer os outros 4.
2. Encha a **Fúria** (o anel em volta da ★) batendo em inimigos.
3. Segure **★** para se transformar. Na Supernova o Téo voa rente ao chão, pula mais alto, tem pulo duplo e machuca só de encostar. **B** = tiro de energia; **★** = investida que atravessa os inimigos. A Fúria vai se esgotando.
- Funciona em **todas as fases**: a pé, na nave e na fase da esmeralda.
- Cada **esmeralda** faz a Supernova gastar 10% menos Fúria.

## Fase da esmeralda
Cada fase a pé esconde um **anel gigante**. Entre nele para correr numa pista no espaço e alcançar a esmeralda antes de o tempo acabar.
- Joystick: ir para os lados. **A**: pular.
- Os **orbes** azuis aumentam a velocidade; bater nas minas ou cair nos buracos faz perder orbes. Moedas dão mais tempo.
- São 6 esmeraldas. Cada uma que você ganha deixa a próxima pista mais difícil (mais curvas, minas e buracos e uma esmeralda mais rápida).
- Perdeu? Você volta para o mesmo ponto da fase e o anel continua lá.

## Power-ups
Bolhas de poder flutuam pelas fases. Encoste, pule ou bata nelas para estourar:

| Bolha | Efeito |
|---|---|
| Escudo bolha | Aguenta um golpe |
| Tênis turbo | Corre 45% mais rápido por 12 s |
| Super estrela | Invencível por 10 s; encostar derrota inimigos |
| Ímã | Puxa moedas e gemas por 15 s |
| +10 moedas | Moedas na hora |
| Vida | Recupera 2 corações |
| Fúria +40 | Enche a barra de Fúria |

Os efeitos com tempo aparecem embaixo do HUD com uma barrinha.

## Fase secreta no espaço
Chegue à batalha final com a Supernova liberada e não abra nenhuma cápsula: segure **★** e vire Supernova. As duas cápsulas se quebram, o Imperador foge para o espaço e o Téo voa atrás dele. Lá ele tem 3 formas: Nave-Núcleo, Cruzador Vivo e Glorx Titã.
- Use o joystick para voar. **A** = investida (atravessa tiros e machuca). **B** = tiro (gasta Fúria).
- A Fúria cai sem parar. Pegue as **estrelas ★** para recarregar; se ela zerar, a Supernova se apaga e você tenta de novo a partir do chefe atual.
- Vença os três para ver o final verdadeiro.

## Batalhas de ritmo
Em algumas fases há um cantor **com microfone na mão** em cima de um palquinho. Ele fica parado e só canta na batalha. Chegue perto e toque **♪ VS ♪** (tecla E no PC).
- O rival canta uma frase e depois é a sua vez: as setas vão caindo até os alvos e você toca quando elas chegam. No fim da música os dois cantam juntos.
- A dificuldade sobe a cada música: de 85 notas (Praça do Beat) até 204 (Colapso).
- Celular: cada quarto da tela é uma seta (← ↓ ↑ →). PC: setas ou D F J K.
- As setas do rival caem na esquerda e as suas na direita. Nas notas com rabicho, segure para ganhar mais pontos e vida.
- Errar enche a barra do rival. Se ela chegar ao fim, você perde.
- Nota **S / A / B / C** pela precisão: dá gemas (200/120/70/40) e mais algumas pela pontuação. Repetir dá 25%.
- Cantores: MC Zeca (Rua), DJ Gloop (Jujuba), Brasa (Magma) e Lumi (Cristal).
- **Segredo:** vença os 4 e um desafiante misterioso aparece na Nave-Mãe e no Palco: o **Téo Sombrio**, com a música **COLAPSO** (bem rápida). Vencer dá o robô exclusivo **Eco**. Com nota A ou S em todos, sai a **Forma Supernova**.
- No mapa, o botão **♪ PALCO** mostra suas notas e deixa cantar de novo.
- Cada música tem partitura, bateria e instrumentos próprios: Praça do Beat (batida de funk e grave 808), Docinho Espacial (baixo slap, sinos e 8-bit), Rock de Lava (guitarras distorcidas), Prisma (baixo ácido e arpejo de sinos) e Colapso (ruídos digitais e guitarra). Os cantores têm vozes sintetizadas, uma para cada um; a do Téo canta uma sílaba diferente em cada seta.
- Se as setas parecerem fora do tempo (comum em alguns Android), ajuste o atraso (**- 0ms +**) na tela antes da música.

## Finais
Depois da última forma do Imperador, a mãe e a Lia aparecem presas em cápsulas. A escolha é jogável: acerte (**B**) a cápsula que quer abrir.

| Final | Como conseguir |
|---|---|
| A Mamãe | Abrir a cápsula da mãe |
| A Irmã | Abrir a cápsula da Lia |
| **Secreto: A Troca** | Pegar as 3 **Peças Douradas** escondidas nas fases de nave e encostar no Hiperpropulsor dourado |
| **Verdadeiro: Supernova** | Ter a Supernova liberada, virar Supernova na hora da escolha e vencer a fase secreta no espaço |

## Instalar
- **Android:** gere o `ResgateNasEstrelas.apk` (veja "Recompilar o APK") e instale (permita "fontes desconhecidas").
- **iPhone:** o jogo é um PWA: hospede a pasta `game/` em qualquer endereço HTTPS. Abra no **Safari** e toque em **Compartilhar → Adicionar à Tela de Início**. Depois da primeira abertura ele roda offline e em tela cheia. Para gerar um app de App Store é preciso um Mac com Xcode e uma conta Apple Developer: dá para empacotar a mesma pasta `game/` com o Capacitor (`npx cap add ios`).
- **PC:** abra `game/index.html` no navegador.

## Recompilar o APK
`android/build.sh` (precisa do Android SDK com build-tools 35 e platform 34; não usa Gradle). Na primeira vez o script cria uma chave de teste, `android/debug.keystore`, que não vai para o repositório. Guarde esse arquivo: só com a mesma chave um APK novo atualiza o que já está instalado.

## Créditos
Fonte Press Start 2P (CodeMan38), licença SIL OFL: veja `game/fonts/OFL.txt`. Personagens, arte, músicas e sons são originais, gerados pelo próprio código.
