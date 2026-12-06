import { useState } from "react";
import { temSuporteMinigame } from "../features/progressao/regras";
import "./PersonagemCard.css";

/* Transforma valores como "Lendário" em nomes de classe CSS seguros. */
function paraClasse(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function PersonagemCard({
  personagem,
  recrutado,
  universo,
  universoAberto,
  moedas,
  precoRecrutamento,
  onRecrutar,
  onEditar,
  onRemover,
  onFavoritar,
}) {
  const [editando, setEditando] = useState(false);
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);
  const [nome, setNome] = useState(personagem.nome);
  const [obra, setObra] = useState(personagem.obra);
  const [especie, setEspecie] = useState(personagem.especie);
  const [raridade, setRaridade] = useState(personagem.raridade);
  const [energia, setEnergia] = useState(personagem.energia);
  const [personalidade, setPersonalidade] = useState(personagem.personalidade);
  const [erro, setErro] = useState("");
  const [imagemComErro, setImagemComErro] = useState(false);
  const temImagem = personagem.imagem && !imagemComErro;
  const suportaMinigame = temSuporteMinigame(personagem);
  const podeRecrutar = universoAberto && !recrutado && moedas >= precoRecrutamento;
  const statusJogo = !universoAberto
    ? "Universo bloqueado"
    : recrutado ? "Recrutado" : "Disponível para recrutar";

  /* Lógica de salvar a edição do card. */
  function salvar() {
    if (!nome.trim() || !obra.trim() || !personalidade.trim()) {
      setErro("Preencha nome, obra e personalidade.");
      return;
    }
    if (energia === "" || Number(energia) < 0 || Number(energia) > 100) {
      setErro("A energia deve estar entre 0 e 100.");
      return;
    }

    const erroDoApp = onEditar(personagem.id, {
      nome: nome.trim(),
      obra: obra.trim(),
      especie,
      raridade,
      energia: Number(energia),
      personalidade: personalidade.trim(),
    });
    if (erroDoApp) {
      setErro(erroDoApp);
      return;
    }
    setErro("");
    setEditando(false);
  }

  /* Cancela a edição e restaura os dados originais. */
  function cancelar() {
    setNome(personagem.nome);
    setObra(personagem.obra);
    setEspecie(personagem.especie);
    setRaridade(personagem.raridade);
    setEnergia(personagem.energia);
    setPersonalidade(personagem.personalidade);
    setErro("");
    setEditando(false);
  }

  if (editando) {
    return (
      <form className="card card-edicao" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
        <div className={`card-imagem raridade-${paraClasse(personagem.raridade)}`}>
          {temImagem ? (
            <img src={personagem.imagem} alt={`Imagem de ${personagem.nome}`} onError={() => setImagemComErro(true)} />
          ) : (
            <span className="card-inicial" aria-hidden="true">{personagem.nome.charAt(0).toUpperCase()}</span>
          )}
          <span className={`selo selo-raridade raridade-${paraClasse(personagem.raridade)}`}>{personagem.raridade}</span>
          {suportaMinigame && <span className="card-suporte-minigame" title="Este personagem tem suporte a minigames" aria-label="Tem suporte a minigames"><i className="fa-solid fa-gamepad" /></span>}
        </div>
        <h3 className="card-titulo">Editar personagem</h3>
        <label className="card-campo"><span>Nome</span><input value={nome} onChange={(e) => setNome(e.target.value)} required /></label>
        <label className="card-campo"><span>Obra / Universo</span><input value={obra} onChange={(e) => setObra(e.target.value)} required /></label>
        <label className="card-campo"><span>Espécie</span>
          <select value={especie} onChange={(e) => setEspecie(e.target.value)}>
            <option>Super</option><option>Humano</option><option>Vampiro</option><option>Lobisomem</option>
          </select>
        </label>
        <label className="card-campo"><span>Raridade</span>
          <select value={raridade} onChange={(e) => setRaridade(e.target.value)}>
            <option>Comum</option><option>Raro</option><option>Épico</option><option>Lendário</option>
          </select>
        </label>
        <label className="card-campo"><span>Energia (0 a 100)</span><input type="number" min="0" max="100" value={energia} onChange={(e) => setEnergia(e.target.value)} required /></label>
        <label className="card-campo"><span>Personalidade</span><input value={personalidade} onChange={(e) => setPersonalidade(e.target.value)} required /></label>
        {erro && <p className="mensagem-erro">{erro}</p>}
        <div className="card-acoes">
          <button type="submit"><i className="fa-solid fa-check" /> Salvar</button>
          <button type="button" className="botao-secundario" onClick={cancelar}><i className="fa-solid fa-xmark" /> Cancelar</button>
        </div>
      </form>
    );
  }

  return (
    <article className={`card${recrutado ? " card-recrutado" : ""}${!universoAberto ? " card-universo-bloqueado" : ""}`}>
      {/* Imagem do personagem ou inicial como fallback. */}
      <div className={`card-imagem raridade-${paraClasse(personagem.raridade)}`}>
        {temImagem ? (
          <img src={personagem.imagem} alt={`Imagem de ${personagem.nome}`} onError={() => setImagemComErro(true)} />
        ) : (
          <span className="card-inicial" aria-hidden="true">{personagem.nome.charAt(0).toUpperCase()}</span>
        )}
        <span className={`selo selo-raridade raridade-${paraClasse(personagem.raridade)}`}>{personagem.raridade}</span>
        {suportaMinigame && <span className="card-suporte-minigame" title="Este personagem tem suporte a minigames" aria-label="Tem suporte a minigames"><i className="fa-solid fa-gamepad" /></span>}
        {!universoAberto && (
          <span className="card-cadeado" aria-label={`Universo bloqueado: ${universo?.nome || personagem.obra}`}>
            <i className="fa-solid fa-lock" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="card-corpo">
        {/* Informações principais do personagem. */}
        <div className="card-cabecalho">
          <div>
            <h3 className="card-titulo">{personagem.nome}</h3>
            <p className="card-subtitulo">{personagem.obra}</p>
          </div>
          <button
            className="botao-icone favorito"
            onClick={() => onFavoritar(personagem.id)}
            aria-label={personagem.favorito ? "Desfavoritar personagem" : "Favoritar personagem"}
            title={personagem.favorito ? "Desfavoritar" : "Favoritar"}
          >
            <i className={`fa-${personagem.favorito ? "solid" : "regular"} fa-star`} />
          </button>
        </div>

        <span className={`selo status-${!universoAberto ? "bloqueado" : recrutado ? "recrutado" : "disponivel"}`}>
          {!universoAberto && universo
            ? `${statusJogo} · ${universo.pontuacaoNecessaria.toLocaleString("pt-BR")} pts`
            : statusJogo}
        </span>

        <div className="card-poder">
          <span>Energia: {personagem.energia}/100</span>
          <progress className="barra-poder" value={personagem.energia} max="100" />
        </div>

        {/* Detalhes extras ficam escondidos até o usuário solicitar. */}
        {mostrarDetalhes && (
          <div className="card-detalhes">
            <p><strong>Espécie:</strong> {personagem.especie}</p>
            <p><strong>Personalidade:</strong> {personagem.personalidade}</p>
            <p><strong>Raridade:</strong> {personagem.raridade}</p>
            <p><strong>Obra:</strong> {personagem.obra}</p>
          </div>
        )}

        {/* Ações principais do personagem. */}
        <div className="card-acoes">
          <button
            disabled={!podeRecrutar}
            title={!universoAberto
              ? universo
                ? `Desbloqueie ${universo.nome} com ${universo.pontuacaoNecessaria.toLocaleString("pt-BR")} pontos`
                : "Este universo não está disponível no modo jogo"
              : !recrutado && !podeRecrutar
                ? `Faltam ${precoRecrutamento - moedas} moedas`
                : undefined}
            onClick={() => onRecrutar(personagem.id)}
          >
            <i className={`fa-solid ${recrutado ? "fa-circle-check" : !universoAberto ? "fa-lock" : "fa-coins"}`} /> {recrutado ? "Recrutado" : !universoAberto ? "Bloqueado" : `Recrutar · ${precoRecrutamento}`}
          </button>
          <button className="botao-secundario" onClick={() => setMostrarDetalhes((aberto) => !aberto)}>
            <i className={`fa-solid ${mostrarDetalhes ? "fa-chevron-up" : "fa-circle-info"}`} /> {mostrarDetalhes ? "Ocultar" : "Detalhes"}
          </button>
          <button className="botao-secundario" onClick={() => setEditando(true)}>
            <i className="fa-solid fa-pen" /> Editar
          </button>
          <button
            className={suportaMinigame ? "botao-secundario" : "botao-perigo"}
            disabled={suportaMinigame}
            title={suportaMinigame ? "Personagens com suporte a minigames não podem ser excluídos" : "Excluir personagem"}
            aria-label={suportaMinigame ? `${personagem.nome} é protegido e não pode ser excluído` : `Excluir ${personagem.nome}`}
            onClick={() => onRemover(personagem.id)}
          >
            <i className={`fa-solid ${suportaMinigame ? "fa-lock" : "fa-trash"}`} /> {suportaMinigame ? "Protegido" : "Remover"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default PersonagemCard;
