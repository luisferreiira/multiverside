export function validarCadastroPersonagem({ nome, obra, personalidade, energia }) {
  if (!nome.trim() || !obra.trim() || !personalidade.trim()) {
    return "Preencha nome, obra e personalidade.";
  }
  const energiaNumerica = Number(energia);
  if (!Number.isFinite(energiaNumerica) || energiaNumerica < 0 || energiaNumerica > 100) {
    return "A energia deve estar entre 0 e 100.";
  }
  return "";
}
