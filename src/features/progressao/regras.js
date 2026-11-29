export const UNIVERSOS_JOGO = [
  { nome: "The Boys", pontuacaoNecessaria: 0 },
  { nome: "Crepúsculo", pontuacaoNecessaria: 12000 },
  { nome: "Marvel", pontuacaoNecessaria: 30000 },
];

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
