# Guia dos sprites da corrida

## Formato que o código carrega hoje

Os spritesheets de Hughie e Luz-Estrela têm oito quadros em uma única linha. A folha da Bella tem sete quadros. Cada sequência é carregada do primeiro ao último quadro, toca a 8 quadros por segundo e se repete. Cada quadro precisa ter o mesmo tamanho. Use PNG com fundo transparente para não cobrir a pista.

| Personagem | Arquivo atual | Quadro (L × A) | Folha completa (L × A) |
|---|---|---:|---:|
| Hughie Campbell | `public/img/hughie-runner-sheet.png` | 344 × 535 px | 2752 × 535 px |
| Luz-Estrela | `public/img/luzestrela-runner-sheet.png` | 600 × 800 px | 4800 × 800 px |
| Bella Swan | `public/img/bella-runner-sheet.png` | 344 × 535 px | 2408 × 535 px |

As dimensões das duas folhas existentes são diferentes. Para sprites novos, prefira combinar um tamanho de quadro comum com a equipe antes de desenhar, para que os personagens tenham escala visual consistente. O jogo redimensiona o sprite para caber em uma área de 68 × 84 px.

## Personagens que ainda usam retrato estático

O código permite selecionar Edward (ID 9), Homem-Aranha (ID 15) e Homem de Ferro (ID 16) para a corrida, mas carrega o retrato estático deles. Para animá-los, além de criar as folhas, será necessário integrar os caminhos e dimensões no carregamento e na criação das animações em `RunnerGame.jsx`. Hughie (ID 3), Luz-Estrela (ID 4) e Bella (ID 10) já têm esse suporte.

Confirme com quem está desenvolvendo o próximo minigame se ele usará esse mesmo formato antes de reaproveitar os sprites nele. O formato acima descreve somente o carregador da corrida atual.
