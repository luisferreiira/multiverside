const TAMANHO_MAXIMO_ARQUIVO = 5 * 1024 * 1024;
const DIMENSAO_MAXIMA = 512;

export function prepararImagemPersonagem(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo?.type?.startsWith("image/")) {
      reject(new Error("Selecione um arquivo de imagem válido."));
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
      reject(new Error("A imagem deve ter no máximo 5 MB."));
      return;
    }

    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler essa imagem."));
    leitor.onload = () => {
      const imagem = new Image();
      imagem.onerror = () => reject(new Error("O arquivo selecionado não é uma imagem válida."));
      imagem.onload = () => {
        const escala = Math.min(1, DIMENSAO_MAXIMA / Math.max(imagem.width, imagem.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(imagem.width * escala));
        canvas.height = Math.max(1, Math.round(imagem.height * escala));
        const contexto = canvas.getContext("2d");
        if (!contexto) {
          reject(new Error("Não foi possível processar essa imagem."));
          return;
        }
        contexto.fillStyle = "#ffffff";
        contexto.fillRect(0, 0, canvas.width, canvas.height);
        contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      imagem.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}
