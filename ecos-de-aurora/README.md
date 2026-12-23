# Ecos de Aurora

Jogo de plataforma 2D com RPG e gacha, para Android, 100% offline.

## Instalar
1. Gere o `EcosDeAurora.apk` (veja "Recompilar") e copie para o celular.
2. Abra o arquivo e permita "instalar apps de fontes desconhecidas".
3. Requer Android 7.0 ou mais novo. O app não pede nenhuma permissão (nem internet).

## Como jogar
- ◀ ▶ andar · **A** pular (segure para pular mais alto) · **⚔** atacar · **★** habilidade (gasta 50 de energia) · **▼** descer de plataformas finas
- Botão voltar do Android = pausa.
- O progresso é salvo automaticamente.

## Sistemas
- **5 fases**: Floresta, Cavernas, Ruínas Celestes, Torre Sombria e o Trono (chefe).
- **RPG**: XP e nível, Forja (melhorar espada/armadura com moedas).
- **Gacha**: 11 heróis (R/SR/SSR), cada um com status, habilidade e alguns com pulo duplo. SSR 3%, garantido em 60 invocações; a x10 garante um SR. Cópias repetidas dão estrelas (+12% de status por estrela).
- **Escolhas**: um NPC por fase muda seu Carma. Dá para rejogar a fase e mudar a escolha.
- **Cristais da Memória**: um escondido no alto de cada fase (1 a 4).
- **5 finais**, decididos por poupar ou destruir a Rainha + Carma + cristais.

## Recompilar
```
game/       código do jogo (index.html + game.js)
android/    projeto Android nativo (Activity + WebView) e build.sh
```
`android/build.sh` gera o APK usando o Android SDK (build-tools 35 e platform 34) e JDK 17+, sem Gradle.
O APK é assinado com uma chave de debug (`android/debug.keystore`), criada pelo script na primeira vez e fora do repositório. Para publicar na Play Store, assine com a sua chave de release.

Para testar no PC: abra `game/index.html` no navegador (setas/WASD, Z/Espaço pula, X ataca, C habilidade).
