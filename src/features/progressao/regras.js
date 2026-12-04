export const UNIVERSOS_JOGO = [
  { nome: "The Boys", pontuacaoNecessaria: 0 },
  { nome: "Crepúsculo", pontuacaoNecessaria: 6000 },
  { nome: "Marvel", pontuacaoNecessaria: 15000 },
];

// Apenas dois personagens por universo têm sprites/suporte para minigames.
export const PERSONAGENS_COM_MINIGAME = [3, 4, 9, 10, 15, 16];

export function temSuporteMinigame(personagem) {
  return PERSONAGENS_COM_MINIGAME.includes(Number(personagem?.id));
}

const PRECOS_POR_RARIDADE = {
  Comum: 125,
  Raro: 225,
  Épico: 350,
  Lendário: 500,
};

export function precoPersonagem(personagem) {
  return PRECOS_POR_RARIDADE[personagem.raridade] ?? PRECOS_POR_RARIDADE.Comum;
}

export function universoDesbloqueado(universo, pontuacao) {
  return pontuacao >= universo.pontuacaoNecessaria;
}
