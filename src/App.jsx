import { useEffect, useState } from "react";

import { personagens as personagensIniciais } from "./data/personagens";

import PersonagemCard from "./components/PersonagemCard";

import PersonagemForm from "./components/PersonagemForm";
import RunnerGame from "./features/corrida/RunnerGame";
import SkyJump from "./features/skyjump/SkyJump";
import { CUSTO_PROTECAO, ENERGIA_DIARIA, ENERGIA_MAXIMA } from "./features/corrida/regras";
import { precoPersonagem, UNIVERSOS_JOGO, universoDesbloqueado } from "./features/progressao/regras";

import "./App.css";



const VERSAO_PERSONAGENS = "multiverside-personagens-v2";
const PERSONAGENS_INICIAIS_JOGO = [3, 4]; // Hughie Campbell e Luz-Estrela

function dataLocalISO() {
  const data = new Date();
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function App() {

  /* Carrega a coleção salva e atualiza a lista inicial quando a versão muda. */
  const [personagens, setPersonagens] = useState(() => {
    const salvos = localStorage.getItem("personagens");
    const versaoSalva = localStorage.getItem("versaoPersonagens");

    if (salvos) {
      try {
        const listaSalva = JSON.parse(salvos);

        if (Array.isArray(listaSalva) && versaoSalva !== VERSAO_PERSONAGENS) {
          // Mantém personagens cadastrados pelo usuário (IDs gerados com Date.now()).
          const personalizados = listaSalva.filter(
            (personagem) => Number(personagem.id) > 1000000
          );
          return [...personagensIniciais, ...personalizados];
        }

        if (Array.isArray(listaSalva)) return listaSalva;
      } catch {
        return personagensIniciais;
      }
    }

    return personagensIniciais;
  });



  /* Estados da pesquisa e dos filtros. */

  const [busca, setBusca] = useState("");

  const [filtroEspecie, setFiltroEspecie] = useState("Todas");

  const [filtroPersonalidade, setFiltroPersonalidade] = useState("Todas");

  const [filtroRaridade, setFiltroRaridade] = useState("Todas");

  const [filtroObra, setFiltroObra] = useState("Todas");

  const [mostrarFavoritos, setMostrarFavoritos] = useState(false);

  const [filtroStatus, setFiltroStatus] = useState("Todos");



  /* Identidade personalizada do abrigo e do usuário. */

  const [nomeAbrigo, setNomeAbrigo] = useState(

    () => localStorage.getItem("nomeAbrigo") || "Multiverside"

  );

  const [nomeUsuario, setNomeUsuario] = useState(

    () => localStorage.getItem("nomeUsuario") || ""

  );



  /* Tema visual salvo no navegador. */

  const [temaEscuro, setTemaEscuro] = useState(

    () => localStorage.getItem("temaEscuro") === "true"

  );



  /* Implementação de colapsar cada seção da interface. */

  const [painelAberto, setPainelAberto] = useState(true);

  const [identidadeAberta, setIdentidadeAberta] = useState(false);

  const [cadastroAberto, setCadastroAberto] = useState(false);

  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  /* Menu hamburguer (usado em telas pequenas). */

  const [menuAberto, setMenuAberto] = useState(false);



  /* Mensagem curta para feedback das ações do usuário. */

  const [mensagem, setMensagem] = useState("");

  // Progresso local do jogador e personagens que já pode usar.
  const [progressoJogo, setProgressoJogo] = useState(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem("progressoJogo"));
      if (salvo && Array.isArray(salvo.personagensDesbloqueados)) {
        const pontuacaoSalva = Number(salvo.pontuacao) || 0;
        return {
          ...salvo,
          personagensDesbloqueados: [...new Set([
            ...PERSONAGENS_INICIAIS_JOGO,
            ...(Array.isArray(salvo.personagensDesbloqueados) ? salvo.personagensDesbloqueados : []),
          ])],
          pontuacao: pontuacaoSalva,
          moedas: Number(salvo.moedas) || 0,
          partidas: Number(salvo.partidas) || 0,
          melhorPontuacao: Number(salvo.melhorPontuacao) || 0,
        };
      }
    } catch {
      // Recupera o estado inicial se o dado salvo não puder ser lido.
    }
    return {
      personagensDesbloqueados: PERSONAGENS_INICIAIS_JOGO,
      personagemSelecionado: null,
      pontuacao: 0,
      moedas: 0,
      partidas: 0,
      melhorPontuacao: 0,
    };
  });
  const [modoJogo, setModoJogo] = useState(false);
  const [corridaAtiva, setCorridaAtiva] = useState(false);
  const [minigameAtivo, setMinigameAtivo] = useState(null);
  const [estatisticasMinigames, setEstatisticasMinigames] = useState(() => {
    try {
      const salvas = JSON.parse(localStorage.getItem("estatisticasMinigames")) || {};
      return { ...salvas, corrida: salvas.corrida || { partidas: progressoJogo.partidas, recorde: progressoJogo.melhorPontuacao } };
    } catch {
      return { corrida: { partidas: progressoJogo.partidas, recorde: progressoJogo.melhorPontuacao } };
    }
  });
  const [resultadoCorrida, setResultadoCorrida] = useState(null);
  const [interacaoDiaria, setInteracaoDiaria] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("interacaoDiaria")) || null;
    } catch {
      return null;
    }
  });
  const interacaoUsadaHoje = interacaoDiaria?.data === dataLocalISO();



  /* Persistência dos personagens e das preferências. */

  useEffect(() => localStorage.setItem("personagens", JSON.stringify(personagens)), [personagens]);
  useEffect(() => localStorage.setItem("versaoPersonagens", VERSAO_PERSONAGENS), []);

  useEffect(() => localStorage.setItem("nomeAbrigo", nomeAbrigo), [nomeAbrigo]);

  useEffect(() => localStorage.setItem("nomeUsuario", nomeUsuario), [nomeUsuario]);

  useEffect(() => localStorage.setItem("temaEscuro", String(temaEscuro)), [temaEscuro]);
  useEffect(() => localStorage.setItem("progressoJogo", JSON.stringify(progressoJogo)), [progressoJogo]);
  useEffect(() => localStorage.setItem("interacaoDiaria", JSON.stringify(interacaoDiaria)), [interacaoDiaria]);
  useEffect(() => localStorage.setItem("estatisticasMinigames", JSON.stringify(estatisticasMinigames)), [estatisticasMinigames]);



  /* Aplica o tema ao elemento <html>. */

  useEffect(() => {

    document.documentElement.dataset.tema = temaEscuro ? "escuro" : "claro";

  }, [temaEscuro]);



  /* Recrutar usa moedas e adiciona o personagem à equipe do modo jogo. */
  function recrutar(id) {
    const personagem = personagens.find((item) => item.id === id);
    if (!personagem) return;

    const universo = UNIVERSOS_JOGO.find((item) => item.nome === personagem.obra);
    if (!universo || !universoDesbloqueado(universo, progressoJogo.pontuacao)) {
      const requisito = universo?.pontuacaoNecessaria;
      setMensagem(requisito === undefined
        ? `O universo ${personagem.obra} ainda não está disponível no modo jogo.`
        : `Alcance ${requisito.toLocaleString("pt-BR")} pontos para desbloquear ${universo.nome}.`);
      return;
    }

    if (progressoJogo.personagensDesbloqueados.includes(id)) return;

    const preco = precoPersonagem(personagem);
    if (progressoJogo.moedas < preco) {
      setMensagem(`Faltam ${preco - progressoJogo.moedas} moedas para recrutar ${personagem.nome}.`);
      return;
    }

    setProgressoJogo((atual) => {
      if (atual.personagensDesbloqueados.includes(id) || atual.moedas < preco) return atual;
      return {
        ...atual,
        moedas: atual.moedas - preco,
        personagensDesbloqueados: [...atual.personagensDesbloqueados, id],
      };
    });
    setMensagem(`${personagem.nome} recrutado por ${preco} moedas.`);
  }



  /* Ação para favoritar ou desfavoritar um personagem. */

  function favoritar(id) {

    setPersonagens((lista) =>

      lista.map((personagem) =>

        personagem.id === id

          ? { ...personagem, favorito: !personagem.favorito }

          : personagem

      )

    );

  }



  /* Uma interação diária recupera energia de apenas um personagem. */

  function interagir(id) {

    const personagem = personagens.find((p) => p.id === id);

    if (!personagem) return;

    if (!progressoJogo.personagensDesbloqueados.includes(id)) {
      setMensagem(`Recrute ${personagem.nome} antes de interagir com ele.`);
      return;
    }

    if (interacaoUsadaHoje) {
      setMensagem("Você já interagiu com um personagem hoje. Volte amanhã para recuperar energia.");
      return;
    }

    if (Number(personagem.energia) >= ENERGIA_MAXIMA) {
      setMensagem(`${personagem.nome} já está com a energia cheia.`);
      return;
    }

    const novaEnergia = Math.min(ENERGIA_MAXIMA, Number(personagem.energia) + ENERGIA_DIARIA);

    setPersonagens((lista) =>

      lista.map((p) => (p.id === id ? { ...p, energia: novaEnergia } : p))

    );

    setInteracaoDiaria({ data: dataLocalISO(), personagemId: id });
    setMensagem(`${personagem.nome} recuperou energia: ${novaEnergia}/${ENERGIA_MAXIMA}. Você poderá interagir novamente amanhã.`);

  }

  function gastarEnergia(id, energiaRestante) {
    setPersonagens((lista) => lista.map((personagem) => (
      personagem.id === id ? { ...personagem, energia: energiaRestante } : personagem
    )));
  }

  function registrarPartida(nome, pontuacao) {
    setEstatisticasMinigames((atuais) => {
      const anterior = atuais[nome] || { partidas: 0, recorde: 0 };
      return { ...atuais, [nome]: { partidas: anterior.partidas + 1, recorde: Math.max(anterior.recorde, pontuacao) } };
    });
  }

  function concluirCorrida(resultado) {
    registrarPartida("corrida", resultado.pontuacao);
    setResultadoCorrida(resultado);
    const pontuacaoAnterior = progressoJogo.pontuacao;
    const novaPontuacao = pontuacaoAnterior + resultado.pontuacao;
    const novosUniversos = UNIVERSOS_JOGO.filter((universo) => (
      universo.pontuacaoNecessaria > pontuacaoAnterior
      && universo.pontuacaoNecessaria <= novaPontuacao
    ));
    if (novosUniversos.length) {
      setMensagem(`Novo${novosUniversos.length > 1 ? "s universos" : " universo"} desbloqueado${novosUniversos.length > 1 ? "s" : ""}: ${novosUniversos.map((universo) => universo.nome).join(", ")}!`);
    }
    setProgressoJogo((progresso) => ({
      ...progresso,
      pontuacao: progresso.pontuacao + resultado.pontuacao,
      moedas: progresso.moedas + resultado.moedas,
      partidas: progresso.partidas + 1,
      melhorPontuacao: Math.max(progresso.melhorPontuacao, resultado.pontuacao),
    }));
  }

  function selecionarPersonagemJogo(id) {
    setProgressoJogo((atual) => ({ ...atual, personagemSelecionado: id }));
  }

  /* Lógica de cadastrar: impede nomes duplicados e adiciona o personagem. */

  function cadastrar(novo) {

    const jaExiste = personagens.some(

      (p) => p.nome.trim().toLowerCase() === novo.nome.trim().toLowerCase()

    );

    if (jaExiste) return "Já existe um personagem com esse nome.";



    setPersonagens((lista) => [

      ...lista,

      { ...novo, id: Date.now(), favorito: false },

    ]);

    setMensagem("Personagem cadastrado com sucesso!");

    return null;

  }



  /* Lógica de edição: atualiza apenas os dados enviados pelo card. */

  function editar(id, dados) {

    const jaExiste = personagens.some(

      (p) => p.id !== id && p.nome.trim().toLowerCase() === dados.nome.trim().toLowerCase()

    );

    if (jaExiste) return "Já existe um personagem com esse nome.";



    setPersonagens((lista) =>

      lista.map((p) => (p.id === id ? { ...p, ...dados } : p))

    );

    setMensagem("Personagem atualizado com sucesso!");

    return null;

  }



  /* Lógica de remover com confirmação antes da exclusão. */

  function remover(id) {

    const personagem = personagens.find((p) => p.id === id);

    if (!personagem) return;



    if (window.confirm(`Remover ${personagem.nome}?`)) {

      setPersonagens((lista) => lista.filter((p) => p.id !== id));
      setProgressoJogo((atual) => ({
        ...atual,
        personagensDesbloqueados: atual.personagensDesbloqueados.filter((personagemId) => personagemId !== id),
        personagemSelecionado: atual.personagemSelecionado === id ? null : atual.personagemSelecionado,
      }));

      setMensagem("Personagem removido.");

    }

  }



  /* Dados calculados para o painel. */

  const totalPersonagens = personagens.length;

  const personagensRecrutados = personagens.filter((p) => (
    progressoJogo.personagensDesbloqueados.includes(p.id)
  ));

  const totalRecrutados = personagensRecrutados.length;

  const totalDisponiveis = totalPersonagens - totalRecrutados;

  const totalFavoritos = personagens.filter((p) => p.favorito === true).length;

  const especiesDisponiveis = [...new Set(personagens.map((p) => p.especie).filter(Boolean))].sort();
  const totaisPorEspecie = especiesDisponiveis.map((especie) => ({
    especie,
    total: personagens.filter((p) => p.especie === especie).length,
  }));



  /* Monta as opções de filtro a partir dos personagens existentes. */

  const obrasDisponiveis = [...new Set(personagens.map((p) => p.obra).filter(Boolean))].sort();

  const personalidadesDisponiveis = [

    ...new Set(personagens.map((p) => p.personalidade).filter(Boolean)),

  ].sort();



  /* Aplica pesquisa, filtros e modo de favoritos ao mesmo tempo. */

  const personagensFiltrados = personagens.filter((personagem) => {

    const termoBusca = busca.trim().toLocaleLowerCase("pt-BR");
    const correspondeBusca = [personagem.nome, personagem.nomeOriginal].filter(Boolean).some((nome) => nome.toLocaleLowerCase("pt-BR").includes(termoBusca));

    const correspondeEspecie = filtroEspecie === "Todas" || personagem.especie === filtroEspecie;

    const correspondePersonalidade =

      filtroPersonalidade === "Todas" || personagem.personalidade === filtroPersonalidade;

    const correspondeRaridade = filtroRaridade === "Todas" || personagem.raridade === filtroRaridade;

    const correspondeObra = filtroObra === "Todas" || personagem.obra === filtroObra;

    const correspondeFavoritos = !mostrarFavoritos || personagem.favorito === true;

    const recrutado = progressoJogo.personagensDesbloqueados.includes(personagem.id);
    const universoDaObra = UNIVERSOS_JOGO.find((universo) => universo.nome === personagem.obra);
    const bloqueado = !universoDaObra || !universoDesbloqueado(universoDaObra, progressoJogo.pontuacao);
    const statusJogo = recrutado ? "Recrutado" : bloqueado ? "Bloqueado" : "Disponível para recrutar";
    const correspondeStatus = filtroStatus === "Todos" || statusJogo === filtroStatus;



    return (

      correspondeBusca &&

      correspondeEspecie &&

      correspondePersonalidade &&

      correspondeRaridade &&

      correspondeObra &&

      correspondeFavoritos &&

      correspondeStatus

    );

  });



  /* Navegação do menu: abre a área necessária e rola até ela. */

  function irParaSecao(id, abrir = null) {

    setMenuAberto(false);

    if (abrir) abrir(true);

    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  }



  /* Navegação para a lista mostrando apenas os personagens recrutados. */

  function irParaRecrutados() {

    setMenuAberto(false);

    setFiltroStatus("Recrutado");

    setFiltrosAbertos(true);

    document.getElementById("personagens")?.scrollIntoView({ behavior: "smooth" });

  }



  /* Navegação para a lista com o filtro de favoritos ativado. */

  function irParaFavoritos() {

    setMenuAberto(false);

    setMostrarFavoritos(true);

    setFiltrosAbertos(true);

    document.getElementById("personagens")?.scrollIntoView({ behavior: "smooth" });

  }

  const personagensDoJogo = personagens.filter((personagem) => (
    progressoJogo.personagensDesbloqueados.includes(personagem.id)
    && UNIVERSOS_JOGO.some((universo) => (
      universo.nome === personagem.obra && universoDesbloqueado(universo, progressoJogo.pontuacao)
    ))
  ));
  const idSelecionado = personagensDoJogo.some((personagem) => (
    personagem.id === progressoJogo.personagemSelecionado
  )) ? progressoJogo.personagemSelecionado : personagensDoJogo[0]?.id;
  const personagemSelecionado = personagens.find((personagem) => personagem.id === idSelecionado);



  return (

    <div className="app">

      {/* Cabeçalho e identidade do sistema. */}

      <header className="cabecalho" id="inicio">

        <div className="cabecalho-textos">

          <p className="cabecalho-saudacao">

            {nomeUsuario ? `Bem-vindo, ${nomeUsuario}!` : "Bem-vindo ao Multiverside!"}

          </p>

          <h1 className="cabecalho-titulo">{nomeAbrigo.trim() || "Multiverside"}</h1>

          <p className="cabecalho-descricao">

            Coleção de personagens e recrutamento para o modo jogo

          </p>

        </div>



        {/* Menu de navegação da página. */}

        <button
          type="button"
          className="menu-hamburguer"
          onClick={() => setMenuAberto((aberto) => !aberto)}
          aria-expanded={menuAberto}
          aria-controls="menu-principal"
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
        >
          <i className={`fa-solid ${menuAberto ? "fa-xmark" : "fa-bars"}`} />
        </button>

        <nav
          id="menu-principal"
          className={menuAberto ? "menu-navegacao aberto" : "menu-navegacao"}
          aria-label="Navegação principal"
        >

          <button className="menu-link" onClick={() => irParaSecao("painel", setPainelAberto)}>

            <i className="fa-solid fa-chart-column" /> Painel

          </button>

          <button className="menu-link" onClick={() => irParaSecao("pesquisa", setFiltrosAbertos)}>

            <i className="fa-solid fa-magnifying-glass" /> Pesquisar

          </button>

          <button className="menu-link" onClick={() => irParaSecao("personagens")}>

            <i className="fa-solid fa-users" /> Personagens

          </button>

          <button className="menu-link" onClick={irParaRecrutados}>

            <i className="fa-solid fa-circle-check" /> Recrutados

          </button>

          <button className="menu-link" onClick={irParaFavoritos}>

            <i className="fa-solid fa-star" /> Favoritos

          </button>

          <button className="menu-link" onClick={() => { setModoJogo(true); setMenuAberto(false); }}>
            <i className="fa-solid fa-gamepad" /> Jogo
          </button>

          <button className="menu-link" onClick={() => setTemaEscuro((tema) => !tema)}>

            <i className={`fa-solid ${temaEscuro ? "fa-sun" : "fa-moon"}`} />

            {temaEscuro ? "Tema claro" : "Tema escuro"}

          </button>

        </nav>

      </header>



      <main className="conteudo">

        {modoJogo && (
          <section className="secao area-jogo" id="area-jogo">
            <div className="lista-topo">
              <div>
                <h2>Multiverside: modo jogo</h2>
                <p className="texto-suave">Recrute personagens na coleção. Aqui você escolhe quem já faz parte da sua equipe.</p>
              </div>
              <button className="botao-secundario" onClick={() => { setModoJogo(false); setMinigameAtivo(null); setCorridaAtiva(false); }}>Voltar à coleção</button>
            </div>

            <div className="progresso-jogo" aria-label="Progresso do jogador">
              <div><i className="fa-solid fa-star" aria-hidden="true" /><strong>{progressoJogo.pontuacao}</strong><span>Pontos acumulados</span></div>
              <div><i className="fa-solid fa-trophy" aria-hidden="true" /><strong>{progressoJogo.melhorPontuacao}</strong><span>Melhor pontuação</span></div>
              <div><i className="fa-solid fa-coins" aria-hidden="true" /><strong>{progressoJogo.moedas}</strong><span>Moedas disponíveis</span></div>
              <div><i className="fa-solid fa-flag-checkered" aria-hidden="true" /><strong>{progressoJogo.partidas}</strong><span>Corridas</span></div>
            </div>

            <section className="recursos-compartilhados">
              <h3>Personagens recrutados · equipe e energia compartilhadas</h3>
              <p className="texto-suave">Sua equipe e a energia de cada personagem estão disponíveis em todos os minigames.</p>
              {personagensDoJogo.length ? <div className="selecao-corredor">
                {personagensDoJogo.map((personagem) => {
                  const selecionado = personagem.id === idSelecionado;
                  return <button type="button" key={personagem.id} className={"selecao-personagem" + (selecionado ? " selecionado" : "")} aria-pressed={selecionado} onClick={() => selecionarPersonagemJogo(personagem.id)}>
                    {([9, 15, 16].includes(personagem.id))
                      ? <div className={"personagem-animado personagem-animado-" + personagem.id} aria-hidden="true" />
                      : personagem.imagem ? <img src={personagem.imagem} alt="" /> : <div className="selecao-inicial">{personagem.nome[0]}</div>}
                    <span><strong>{personagem.nome}</strong><small>{personagem.obra} · Energia {personagem.energia}/{ENERGIA_MAXIMA}</small></span>
                  </button>;
                })}
              </div> : <p className="mensagem-vazia">Recrute personagens na coleção para jogar.</p>}
              {personagemSelecionado && <div className="resumo-corredor">
                <strong>{personagemSelecionado.nome}: energia {personagemSelecionado.energia}/{ENERGIA_MAXIMA}</strong>
                <button className="botao-secundario" disabled={interacaoUsadaHoje || Number(personagemSelecionado.energia) >= ENERGIA_MAXIMA} onClick={() => interagir(personagemSelecionado.id)}>
                  {interacaoUsadaHoje ? "Interação diária usada" : Number(personagemSelecionado.energia) >= ENERGIA_MAXIMA ? "Energia cheia" : "Interagir e recuperar energia"}
                </button>
              </div>}
            </section>

            <div className="minigames-catalogo"><h3>Minigames</h3><div className="minigames-grade">
              <article className="minigame-card"><h4>Corrida Multiversal</h4><p>Desvie dos obstáculos e colete moedas.</p>
                <p>Recorde {estatisticasMinigames.corrida?.recorde ?? progressoJogo.melhorPontuacao} · Partidas {estatisticasMinigames.corrida?.partidas ?? progressoJogo.partidas}</p>
                <button disabled={!personagemSelecionado || Boolean(minigameAtivo)} onClick={() => { setMinigameAtivo("corrida"); setCorridaAtiva(true); setResultadoCorrida(null); }}>Jogar corrida</button>
              </article>
              <article className="minigame-card"><h4>Sky Jump</h4><p>Pule entre plataformas e alcance a maior altura.</p>
                <p>Recorde {estatisticasMinigames.skyjump?.recorde || 0} · Partidas {estatisticasMinigames.skyjump?.partidas || 0}</p>
                <button disabled={!personagemSelecionado || Boolean(minigameAtivo)} onClick={() => setMinigameAtivo("skyjump")}>Jogar Sky Jump</button>
              </article>
            </div></div>

            {minigameAtivo && <div className="corrida-em-andamento">
              <div className="lista-topo"><h3>{minigameAtivo === "corrida" ? "Corrida Multiversal" : "Sky Jump"} · {personagemSelecionado?.nome}</h3>
                <button className="botao-perigo" onClick={() => { setMinigameAtivo(null); setCorridaAtiva(false); setResultadoCorrida(null); }}>Sair do minigame</button>
              </div>
              {minigameAtivo === "corrida"
                ? <RunnerGame personagem={personagemSelecionado} onEnergySpent={(energia) => gastarEnergia(personagemSelecionado.id, energia)} onFinish={concluirCorrida} onRetry={() => setResultadoCorrida(null)} onClose={() => { setMinigameAtivo(null); setCorridaAtiva(false); setResultadoCorrida(null); }} />
                : <SkyJump personagem={personagemSelecionado} recorde={estatisticasMinigames.skyjump?.recorde || 0} onFinish={(resultado) => registrarPartida("skyjump", resultado.pontuacao)} onClose={() => setMinigameAtivo(null)} />}
            </div>}

            {resultadoCorrida?.abandonada ? (corridaAtiva && personagemSelecionado ? (
              <div className="corrida-em-andamento">
                <div className="lista-topo">
                  <h3>Corrida com {personagemSelecionado.nome}</h3>
                  <button className="botao-perigo" onClick={() => setCorridaAtiva(false)}>Sair da corrida</button>
                </div>
                <RunnerGame
                  personagem={personagemSelecionado}
                  onEnergySpent={(energia) => gastarEnergia(personagemSelecionado.id, energia)}
                  onFinish={concluirCorrida}
                  onRetry={() => setResultadoCorrida(null)}
                  onClose={() => {
                    setCorridaAtiva(false);
                    setResultadoCorrida(null);
                  }}
                />
              </div>
            ) : resultadoCorrida ? (
              <div className="resultado-corrida" role="status">
                <h3>Corrida encerrada</h3>
                <p>Você fez <strong>{resultadoCorrida.pontuacao} pontos</strong> e coletou <strong>{resultadoCorrida.moedas} moedas</strong>.</p>
                <button onClick={() => { setResultadoCorrida(null); setCorridaAtiva(true); }}>Correr novamente</button>
              </div>
            ) : (
              <>
                <h3>Personagens recrutados</h3>
                {personagensDoJogo.length > 0 ? (
                  <div className="selecao-corredor">
                    {personagensDoJogo.map((personagem) => {
                      const selecionado = personagem.id === idSelecionado;
                      return (
                        <button
                          type="button"
                          key={personagem.id}
                          className={`selecao-personagem${selecionado ? " selecionado" : ""}`}
                          aria-pressed={selecionado}
                          onClick={() => selecionarPersonagemJogo(personagem.id)}
                        >
                          {personagem.imagem
                            ? <img src={personagem.imagem} alt="" />
                            : <div className="selecao-inicial">{personagem.nome.charAt(0)}</div>}
                          <span><strong>{personagem.nome}</strong><small>{personagem.obra} · Energia {personagem.energia}/{ENERGIA_MAXIMA}</small></span>
                          <span className="selecao-personagem-acao">{selecionado ? "Selecionado" : "Selecionar"}</span>
                          <i className="fa-solid fa-circle-check" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mensagem-vazia">Você ainda não tem personagens recrutados e liberados para jogar. Recrute um personagem pelos cards da coleção.</p>
                )}

                {personagemSelecionado && (
                  <div className="resumo-corredor">
                    <p><strong>{personagemSelecionado.nome}</strong> tem {personagemSelecionado.energia} de {ENERGIA_MAXIMA} de energia.</p>
                    <p>Uma colisão consome {CUSTO_PROTECAO} de energia para proteger o personagem. Sem energia suficiente, a corrida termina.</p>
                    <button
                      className="botao-secundario"
                      onClick={() => interagir(personagemSelecionado.id)}
                      disabled={interacaoUsadaHoje || Number(personagemSelecionado.energia) >= ENERGIA_MAXIMA}
                    >
                      <i className="fa-solid fa-hand" /> {interacaoUsadaHoje ? "Interação diária usada" : Number(personagemSelecionado.energia) >= ENERGIA_MAXIMA ? "Energia cheia" : `Interagir hoje (+${ENERGIA_DIARIA} energia)`}
                    </button>
                    {interacaoUsadaHoje && <small>Você interagiu com {personagens.find((p) => p.id === interacaoDiaria.personagemId)?.nome || "outro personagem"} hoje. A próxima interação fica disponível amanhã.</small>}
                  </div>
                )}

                {resultadoCorrida?.abandonada ? (
                  <p className="nota-jogo">Corrida encerrada. As moedas só são contabilizadas ao concluir uma partida.</p>
                ) : null}

                <button className="botao-iniciar-corrida" disabled={!personagemSelecionado} onClick={() => { setResultadoCorrida(null); setCorridaAtiva(true); }}>
                  <i className="fa-solid fa-play" /> Começar corrida
                </button>
              </>
            )) : null}
          </section>
        )}

        {/* Painel com os indicadores calculados da coleção. */}

        <section id="painel" className="secao">

          <button

            type="button"

            className="titulo-secao"

            onClick={() => setPainelAberto((aberto) => !aberto)}

            aria-expanded={painelAberto}

          >

            <span><i className="fa-solid fa-chart-column" /> Painel do abrigo</span>

            <span>{painelAberto ? "−" : "+"}</span>

          </button>



          {painelAberto && (

            <div className="painel-grade conteudo-secao">

              <div className="painel-item"><i className="fa-solid fa-users painel-icone" /><strong>{totalPersonagens}</strong><span>Total de personagens</span></div>

              <div className="painel-item"><i className="fa-solid fa-circle-check painel-icone" /><strong>{totalDisponiveis}</strong><span>Não recrutados</span></div>

              <div className="painel-item"><i className="fa-solid fa-user-check painel-icone" /><strong>{totalRecrutados}</strong><span>Recrutados</span></div>

              <div className="painel-item"><i className="fa-solid fa-star painel-icone" /><strong>{totalFavoritos}</strong><span>Favoritos</span></div>

              {totaisPorEspecie.map(({ especie, total }) => (
                <div className="painel-item" key={especie}>
                  <i className="fa-solid fa-users painel-icone" />
                  <strong>{total}</strong>
                  <span>{especie}</span>
                </div>
              ))}

            </div>

          )}

        </section>



        <div className="colunas">

          {/* Configurações pessoais e cadastro. */}

          <aside className="coluna-lateral">

            <section className="secao">

              <button

                type="button"

                className="titulo-secao"

                onClick={() => setIdentidadeAberta((aberto) => !aberto)}

                aria-expanded={identidadeAberta}

              >

                <span><i className="fa-solid fa-house" /> Identidade do abrigo</span>

                <span>{identidadeAberta ? "−" : "+"}</span>

              </button>



              {identidadeAberta && (

                <div className="conteudo-secao">

                  <label className="campo">

                    <span>Seu nome</span>

                    <input value={nomeUsuario} placeholder="Ex.: Luís" onChange={(e) => setNomeUsuario(e.target.value)} />

                  </label>

                  <label className="campo">

                    <span>Nome do abrigo</span>

                    <input value={nomeAbrigo} onChange={(e) => setNomeAbrigo(e.target.value)} />

                  </label>

                </div>

              )}

            </section>



            <section className="secao">

              <button

                type="button"

                className="titulo-secao"

                onClick={() => setCadastroAberto((aberto) => !aberto)}

                aria-expanded={cadastroAberto}

              >

                <span><i className="fa-solid fa-plus" /> Novo personagem</span>

                <span>{cadastroAberto ? "−" : "+"}</span>

              </button>

              {cadastroAberto && (

                <div className="conteudo-secao">

                  <PersonagemForm onCadastrar={cadastrar} />

                </div>

              )}

            </section>

          </aside>



          {/* Pesquisa e filtros da coleção. */}

          <div className="coluna-principal">

            <section id="pesquisa" className="secao">

              <button

                type="button"

                className="titulo-secao"

                onClick={() => setFiltrosAbertos((aberto) => !aberto)}

                aria-expanded={filtrosAbertos}

              >

                <span><i className="fa-solid fa-magnifying-glass" /> Pesquisar e filtrar</span>

                <span>{filtrosAbertos ? "−" : "+"}</span>

              </button>



              {filtrosAbertos && (

                <div className="conteudo-secao">

                  <label className="campo">

                    <span>Pesquisar por nome</span>

                    <input

                      type="search"

                      placeholder="Buscar personagem..."

                      value={busca}

                      onChange={(e) => setBusca(e.target.value)}

                    />

                  </label>



                  <div className="filtros">

                    <label className="campo"><span>Obra / Universo</span><select value={filtroObra} onChange={(e) => setFiltroObra(e.target.value)}><option>Todas</option>{obrasDisponiveis.map((obra) => <option key={obra}>{obra}</option>)}</select></label>

                    <label className="campo"><span>Espécie</span><select value={filtroEspecie} onChange={(e) => setFiltroEspecie(e.target.value)}><option>Todas</option>{especiesDisponiveis.map((especie) => <option key={especie}>{especie}</option>)}</select></label>

                    <label className="campo"><span>Personalidade</span><select value={filtroPersonalidade} onChange={(e) => setFiltroPersonalidade(e.target.value)}><option>Todas</option>{personalidadesDisponiveis.map((p) => <option key={p}>{p}</option>)}</select></label>

                    <label className="campo"><span>Status</span><select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}><option>Todos</option><option>Disponível para recrutar</option><option>Recrutado</option><option>Bloqueado</option></select></label>

                    <label className="campo"><span>Raridade</span><select value={filtroRaridade} onChange={(e) => setFiltroRaridade(e.target.value)}><option>Todas</option><option>Comum</option><option>Raro</option><option>Épico</option><option>Lendário</option></select></label>

                  </div>



                  <button

                    className={mostrarFavoritos ? "botao-secundario ativo" : "botao-secundario"}

                    aria-pressed={mostrarFavoritos}

                    onClick={() => setMostrarFavoritos((ativo) => !ativo)}

                  >

                    <i className="fa-solid fa-star" />

                    {mostrarFavoritos ? " Mostrar todos" : " Meus favoritos"}

                  </button>

                </div>

              )}

            </section>



            {/* Lista principal dos personagens. */}

            <section id="personagens">

              <div className="lista-topo">

                <h2>Personagens</h2>

                <div className="personagens-cabecalho-acoes">
                  <span className="saldo-colecao"><i className="fa-solid fa-coins" aria-hidden="true" /> {progressoJogo.moedas} moedas</span>
                  <span className="lista-contador">{personagensFiltrados.length} de {totalPersonagens}</span>
                </div>

              </div>



              {mensagem && (

                <div className="mensagem-sucesso" role="status">

                  <span>{mensagem}</span>

                  <button type="button" onClick={() => setMensagem("")} aria-label="Fechar mensagem">×</button>

                </div>

              )}



              {personagensFiltrados.length === 0 && (

                <p className="mensagem-vazia">Nenhum personagem encontrado.</p>

              )}



              <div className="grade-personagens">

                {personagensFiltrados.map((personagem) => {
                  const universo = UNIVERSOS_JOGO.find((item) => item.nome === personagem.obra);
                  const universoAberto = Boolean(universo && universoDesbloqueado(universo, progressoJogo.pontuacao));
                  return (
                    <PersonagemCard
                      key={personagem.id}
                      personagem={personagem}
                      recrutado={progressoJogo.personagensDesbloqueados.includes(personagem.id)}
                      universo={universo}
                      universoAberto={universoAberto}
                      moedas={progressoJogo.moedas}
                      precoRecrutamento={precoPersonagem(personagem)}
                      onRecrutar={recrutar}
                      onInteragir={interagir}
                      onEditar={editar}
                      onRemover={remover}
                      onFavoritar={favoritar}
                      interacaoUsadaHoje={interacaoUsadaHoje}
                    />
                  );
                })}

              </div>

            </section>

          </div>

        </div>

      </main>



      {/* Rodapé com identificação acadêmica do projeto. */}

      <footer className="rodape">

        <strong><i className="fa-solid fa-meteor" /> Multiverside</strong>

        <span>Coleção de personagens e recrutamento para o modo jogo</span>

        <span>Projeto acadêmico • IFSULDEMINAS • 2026</span>

      </footer>

    </div>

  );

}



export default App;
