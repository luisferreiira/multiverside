import { useEffect, useState } from "react";

import { personagens as personagensIniciais } from "./data/personagens";

import PersonagemCard from "./components/PersonagemCard";

import PersonagemForm from "./components/PersonagemForm";
import ConfirmacaoModal from "./components/ConfirmacaoModal";
import RunnerGame from "./features/corrida/RunnerGame";
import SkyJump from "./features/skyjump/SkyJump";
import { CUSTO_PROTECAO, ENERGIA_MAXIMA } from "./features/corrida/regras";
import { encontrarUniversoJogo, precoPersonagem, temSuporteMinigame, UNIVERSOS_JOGO, universoDesbloqueado } from "./features/progressao/regras";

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
          estatisticasPorJogo: {
            ...(salvo.estatisticasPorJogo || {}),
            corrida: {
              pontuacao: Number(salvo.estatisticasPorJogo?.corrida?.pontuacao) || Number(salvo.pontuacao) || 0,
              melhorPontuacao: Number(salvo.estatisticasPorJogo?.corrida?.melhorPontuacao) || Number(salvo.melhorPontuacao) || 0,
              moedasColetadas: Number(salvo.estatisticasPorJogo?.corrida?.moedasColetadas) || 0,
              partidas: Number(salvo.estatisticasPorJogo?.corrida?.partidas) || Number(salvo.partidas) || 0,
            },
            skyjump: {
              pontuacao: Number(salvo.estatisticasPorJogo?.skyjump?.pontuacao) || 0,
              melhorPontuacao: Number(salvo.estatisticasPorJogo?.skyjump?.melhorPontuacao) || 0,
              moedasColetadas: Number(salvo.estatisticasPorJogo?.skyjump?.moedasColetadas) || 0,
              partidas: Number(salvo.estatisticasPorJogo?.skyjump?.partidas) || 0,
            },
          },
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
      estatisticasPorJogo: {
        corrida: { pontuacao: 0, melhorPontuacao: 0, moedasColetadas: 0, partidas: 0 },
        skyjump: { pontuacao: 0, melhorPontuacao: 0, moedasColetadas: 0, partidas: 0 },
      },
    };
  });
  const [modoJogo, setModoJogo] = useState(false);
  const [corridaAtiva, setCorridaAtiva] = useState(false);
  const [skyJumpAtivo, setSkyJumpAtivo] = useState(false);
  const [minigameSelecionado, setMinigameSelecionado] = useState("corrida");
  const [resultadoCorrida, setResultadoCorrida] = useState(null);
  const [interacaoDiaria, setInteracaoDiaria] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("interacaoDiaria")) || null;
    } catch {
      return null;
    }
  });
  const [interacaoPendente, setInteracaoPendente] = useState(null);
  const [confirmacaoPendente, setConfirmacaoPendente] = useState(null);
  const interacaoUsadaHoje = interacaoDiaria?.data === dataLocalISO();

  function iniciarCorridaEmTelaCheia() {
    setResultadoCorrida(null);
    setCorridaAtiva(true);
    const pedidoTelaCheia = document.documentElement.requestFullscreen?.();
    pedidoTelaCheia?.catch(() => {
      // A camada da corrida também ocupa a janela se o navegador negar fullscreen.
    });
  }

  function sairDaCorrida() {
    setCorridaAtiva(false);
    setResultadoCorrida(null);
    if (document.fullscreenElement) {
      const saidaTelaCheia = document.exitFullscreen?.();
      saidaTelaCheia?.catch(() => {});
    }
  }

  function iniciarSkyJumpEmTelaCheia() {
    setSkyJumpAtivo(true);
    const pedidoTelaCheia = document.documentElement.requestFullscreen?.();
    pedidoTelaCheia?.catch(() => {});
  }

  function sairDoSkyJump() {
    setSkyJumpAtivo(false);
    if (document.fullscreenElement) {
      const saidaTelaCheia = document.exitFullscreen?.();
      saidaTelaCheia?.catch(() => {});
    }
  }

  useEffect(() => {
    if (!interacaoPendente && !confirmacaoPendente) return undefined;
    function tratarEscape(evento) {
      if (evento.key === "Escape") {
        setInteracaoPendente(null);
        setConfirmacaoPendente(null);
      }
    }
    window.addEventListener("keydown", tratarEscape);
    return () => window.removeEventListener("keydown", tratarEscape);
  }, [interacaoPendente, confirmacaoPendente]);



  /* Persistência dos personagens e das preferências. */

  useEffect(() => localStorage.setItem("personagens", JSON.stringify(personagens)), [personagens]);
  useEffect(() => localStorage.setItem("versaoPersonagens", VERSAO_PERSONAGENS), []);

  useEffect(() => localStorage.setItem("nomeAbrigo", nomeAbrigo), [nomeAbrigo]);

  useEffect(() => localStorage.setItem("nomeUsuario", nomeUsuario), [nomeUsuario]);

  useEffect(() => localStorage.setItem("temaEscuro", String(temaEscuro)), [temaEscuro]);
  useEffect(() => localStorage.setItem("progressoJogo", JSON.stringify(progressoJogo)), [progressoJogo]);
  useEffect(() => localStorage.setItem("interacaoDiaria", JSON.stringify(interacaoDiaria)), [interacaoDiaria]);



  /* Aplica o tema ao elemento <html>. */

  useEffect(() => {

    document.documentElement.dataset.tema = temaEscuro ? "escuro" : "claro";

  }, [temaEscuro]);



  /* Recrutar usa moedas e adiciona o personagem à equipe do modo jogo. */
  function recrutar(id) {
    const personagem = personagens.find((item) => item.id === id);
    if (!personagem) return;

    const universo = encontrarUniversoJogo(personagem.obra);
    if (!universoDesbloqueado(universo, progressoJogo.pontuacao)) {
      setMensagem(`Alcance ${universo.pontuacaoNecessaria.toLocaleString("pt-BR")} pontos para desbloquear ${universo.nome}.`);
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

    const novaEnergia = ENERGIA_MAXIMA;

    setPersonagens((lista) =>

      lista.map((p) => (p.id === id ? { ...p, energia: novaEnergia } : p))

    );

    setInteracaoDiaria({ data: dataLocalISO(), personagemId: id });
    setMensagem(`${personagem.nome} recuperou energia: ${novaEnergia}/${ENERGIA_MAXIMA}. Você poderá interagir novamente amanhã.`);

  }

  function solicitarInteracao(id) {
    const personagem = personagens.find((p) => p.id === id);
    if (!personagem || interacaoUsadaHoje || Number(personagem.energia) >= ENERGIA_MAXIMA) return;
    setInteracaoPendente(personagem);
  }

  function confirmarInteracao() {
    if (!interacaoPendente) return;
    interagir(interacaoPendente.id);
    setInteracaoPendente(null);
  }

  function gastarEnergia(id, energiaRestante) {
    setPersonagens((lista) => lista.map((personagem) => (
      personagem.id === id ? { ...personagem, energia: energiaRestante } : personagem
    )));
  }

  function concluirCorrida(resultado, corridaConcluida = true) {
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
      partidas: progresso.partidas + Number(corridaConcluida),
      melhorPontuacao: Math.max(progresso.melhorPontuacao, resultado.pontuacao),
      estatisticasPorJogo: {
        ...progresso.estatisticasPorJogo,
        corrida: {
          pontuacao: (progresso.estatisticasPorJogo?.corrida?.pontuacao || 0) + resultado.pontuacao,
          melhorPontuacao: Math.max(progresso.estatisticasPorJogo?.corrida?.melhorPontuacao || 0, resultado.pontuacao),
          moedasColetadas: (progresso.estatisticasPorJogo?.corrida?.moedasColetadas || 0) + resultado.moedas,
          partidas: (progresso.estatisticasPorJogo?.corrida?.partidas || 0) + Number(corridaConcluida),
        },
      },
    }));
  }

  function concluirSkyJump(resultado, partidaConcluida = true) {
    const pontuacao = Number(resultado?.pontuacao) || 0;
    const moedas = Number(resultado?.moedas) || 0;
    const pontuacaoAnterior = progressoJogo.pontuacao;
    const novaPontuacao = pontuacaoAnterior + pontuacao;
    const novosUniversos = UNIVERSOS_JOGO.filter((universo) => (
      universo.pontuacaoNecessaria > pontuacaoAnterior
      && universo.pontuacaoNecessaria <= novaPontuacao
    ));
    if (novosUniversos.length) {
      setMensagem(`Novo${novosUniversos.length > 1 ? "s universos" : " universo"} desbloqueado${novosUniversos.length > 1 ? "s" : ""}: ${novosUniversos.map((universo) => universo.nome).join(", ")}!`);
    }
    setProgressoJogo((progresso) => {
      const anterior = progresso.estatisticasPorJogo?.skyjump || { pontuacao: 0, melhorPontuacao: 0, partidas: 0 };
      return {
        ...progresso,
        pontuacao: progresso.pontuacao + pontuacao,
        moedas: progresso.moedas + moedas,
        estatisticasPorJogo: {
          ...progresso.estatisticasPorJogo,
          skyjump: {
            pontuacao: anterior.pontuacao + pontuacao,
            melhorPontuacao: Math.max(anterior.melhorPontuacao, pontuacao),
            moedasColetadas: (anterior.moedasColetadas || 0) + moedas,
            partidas: anterior.partidas + Number(partidaConcluida),
          },
        },
      };
    });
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



    const id = Date.now();
    const universo = encontrarUniversoJogo(novo.obra);
    const recemRecrutado = !universo || universo.pontuacaoNecessaria === 0;
    setPersonagens((lista) => [...lista, { ...novo, id, favorito: false }]);
    if (recemRecrutado) {
      setProgressoJogo((atual) => ({
        ...atual,
        personagensDesbloqueados: [...new Set([...atual.personagensDesbloqueados, id])],
      }));
    }
    setMensagem(recemRecrutado
      ? `${novo.nome} foi cadastrado e recrutado para o modo jogo.`
      : `${novo.nome} foi cadastrado. ${novo.obra} continua bloqueado por pontuação.`);

    return null;

  }



  /* Lógica de edição: atualiza apenas os dados enviados pelo card. */

  function editar(id, dados) {

    const jaExiste = personagens.some(

      (p) => p.id !== id && p.nome.trim().toLowerCase() === dados.nome.trim().toLowerCase()

    );

    if (jaExiste) return "Já existe um personagem com esse nome.";



    const personagem = personagens.find((item) => item.id === id);
    if (!personagem) return "Personagem não encontrado.";
    setConfirmacaoPendente({ tipo: "editar", personagem, dados });

    return null;

  }



  /* Lógica de remover com confirmação antes da exclusão. */

  function remover(id) {

    const personagem = personagens.find((p) => p.id === id);

    if (!personagem || temSuporteMinigame(personagem)) return;
    setConfirmacaoPendente({ tipo: "remover", personagem });

  }

  function confirmarAlteracaoPersonagem() {
    if (!confirmacaoPendente) return;
    const { tipo, personagem, dados } = confirmacaoPendente;

    if (tipo === "editar") {
      setPersonagens((lista) => lista.map((item) => (
        item.id === personagem.id ? { ...item, ...dados } : item
      )));
      setMensagem(`${personagem.nome} foi atualizado.`);
    } else {
      setPersonagens((lista) => lista.filter((item) => item.id !== personagem.id));
      setProgressoJogo((atual) => ({
        ...atual,
        personagensDesbloqueados: atual.personagensDesbloqueados.filter((id) => id !== personagem.id),
        personagemSelecionado: atual.personagemSelecionado === personagem.id ? null : atual.personagemSelecionado,
      }));
      setMensagem(`${personagem.nome} foi removido.`);
    }

    setConfirmacaoPendente(null);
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
  ));
  const personagensJogaveis = personagensDoJogo.filter(temSuporteMinigame);
  const idSelecionado = personagensJogaveis.some((personagem) => (
    personagem.id === progressoJogo.personagemSelecionado
  )) ? progressoJogo.personagemSelecionado : personagensJogaveis[0]?.id;
  const personagemSelecionado = personagens.find((personagem) => personagem.id === idSelecionado);
  const personagemInteracao = personagensDoJogo.find((personagem) => (
    personagem.id === idSelecionado
  )) || personagensDoJogo[0];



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
              <div className="acoes-modo-jogo">
                <button className="botao-secundario" onClick={() => setModoJogo(false)}>Voltar à coleção</button>
              </div>
            </div>

            <section className="jogadores-compartilhados" aria-labelledby="recrutados-jogo-titulo">
              <div className="lista-topo">
                <div>
                  <h3 id="recrutados-jogo-titulo">Personagens recrutados</h3>
                  <p className="texto-suave">Escolha um personagem para os minigames. A energia e a interação são compartilhadas entre todos eles.</p>
                </div>
              </div>
              {personagensDoJogo.length > 0 ? (
                <div className="selecao-corredor">
                  {personagensDoJogo.map((personagem) => {
                    const selecionado = personagem.id === idSelecionado;
                    const suportaMinigame = temSuporteMinigame(personagem);
                    return (
                      <button
                        type="button"
                        key={personagem.id}
                        className={`selecao-personagem${selecionado ? " selecionado" : ""}`}
                        aria-pressed={selecionado}
                        disabled={corridaAtiva || !suportaMinigame}
                        onClick={() => selecionarPersonagemJogo(personagem.id)}
                      >
                        {personagem.imagem
                          ? <img src={personagem.imagem} alt="" />
                          : <div className="selecao-inicial">{personagem.nome.charAt(0)}</div>}
                        <span><strong>{personagem.nome}</strong><small>{personagem.obra} · {suportaMinigame ? "Pronto para minigames" : "Sem suporte a minigames"}</small></span>
                        <span className="selecao-personagem-acao">{!suportaMinigame ? "Indisponível" : selecionado ? "Selecionado" : "Selecionar"}</span>
                        <i className="fa-solid fa-circle-check" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="mensagem-vazia">Você ainda não recrutou personagens. Recrute alguém pela coleção para usar nos minigames.</p>
              )}
              {personagemInteracao && (
                <div className="interacao-compartilhada">
                  <div className="interacao-descricao">
                    <span className="interacao-icone"><i className="fa-solid fa-bolt" aria-hidden="true" /></span>
                    <div><strong>Recuperar energia</strong><span>{personagemInteracao.nome} · uma vez por dia</span></div>
                  </div>
                  <div className="interacao-energia">
                    <span>Energia <strong>{personagemInteracao.energia}/{ENERGIA_MAXIMA}</strong></span>
                    <progress value={personagemInteracao.energia} max={ENERGIA_MAXIMA} aria-label={`Energia de ${personagemInteracao.nome}`} />
                  </div>
                  <button
                    className="botao-secundario"
                    onClick={() => solicitarInteracao(personagemInteracao.id)}
                    disabled={corridaAtiva || interacaoUsadaHoje || Number(personagemInteracao.energia) >= ENERGIA_MAXIMA}
                  >
                    <i className={`fa-solid ${interacaoUsadaHoje ? "fa-check" : "fa-hand"}`} /> {interacaoUsadaHoje ? "Uso diário realizado" : Number(personagemInteracao.energia) >= ENERGIA_MAXIMA ? "Energia cheia" : "Interagir"}
                  </button>
                  {interacaoUsadaHoje && (
                    <small className="interacao-estado">
                      Interação usada com {personagens.find((p) => p.id === interacaoDiaria.personagemId)?.nome || "outro personagem"}. Disponível amanhã.
                    </small>
                  )}
                </div>
              )}
            </section>

            <section className="secao-minigame" aria-labelledby="minigames-titulo">
              <div className="lista-topo">
                <div>
                  <h3 id="minigames-titulo">Minigames</h3>
                  <p className="texto-suave">Jogue um minigame por vez. Cada jogo mantém suas próprias estatísticas.</p>
                </div>
              </div>
              <div className="minigames-grade">
                <button
                  type="button"
                  className={`minigame-cartao${minigameSelecionado === "corrida" ? " selecionado" : ""}`}
                  aria-pressed={minigameSelecionado === "corrida"}
                  disabled={corridaAtiva || skyJumpAtivo}
                  onClick={() => setMinigameSelecionado("corrida")}
                >
                  <i className="fa-solid fa-person-running" aria-hidden="true" />
                  <span><strong>Corrida multiversal</strong><small>Desvie dos obstáculos e colete moedas.</small></span>
                  <span>{corridaAtiva ? "Em andamento" : minigameSelecionado === "corrida" ? "Selecionada" : "Selecionar"}</span>
                </button>
                <button
                  type="button"
                  className={`minigame-cartao${minigameSelecionado === "skyjump" ? " selecionado" : ""}`}
                  aria-pressed={minigameSelecionado === "skyjump"}
                  disabled={corridaAtiva || skyJumpAtivo}
                  onClick={() => setMinigameSelecionado("skyjump")}
                >
                  <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                  <span><strong>Sky Jump</strong><small>Pule entre plataformas, colete moedas e aumente sua pontuação.</small></span>
                  <span>{skyJumpAtivo ? "Em andamento" : minigameSelecionado === "skyjump" ? "Selecionado" : "Selecionar"}</span>
                </button>
              </div>

              {minigameSelecionado === "corrida" && (
                <div className="minigame-detalhe">
                  <h4>Estatísticas · Corrida multiversal</h4>
                  <div className="progresso-jogo" aria-label="Estatísticas da corrida">
                    <div><i className="fa-solid fa-star" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.corrida?.pontuacao || 0}</strong><span>Pontos na corrida</span></div>
                    <div><i className="fa-solid fa-trophy" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.corrida?.melhorPontuacao || 0}</strong><span>Recorde da corrida</span></div>
                    <div><i className="fa-solid fa-coins" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.corrida?.moedasColetadas || 0}</strong><span>Moedas coletadas neste jogo</span></div>
                    <div><i className="fa-solid fa-flag-checkered" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.corrida?.partidas || 0}</strong><span>Corridas concluídas</span></div>
                  </div>

                  {corridaAtiva && personagemSelecionado ? (
                    <div className="corrida-em-andamento">
                      <RunnerGame
                        personagem={personagemSelecionado}
                        onEnergySpent={(energia) => gastarEnergia(personagemSelecionado.id, energia)}
                        onFinish={concluirCorrida}
                        onRetry={() => setResultadoCorrida(null)}
                        onClose={sairDaCorrida}
                        onExit={(progresso) => {
                          if (progresso) concluirCorrida(progresso, false);
                          sairDaCorrida();
                        }}
                      />
                    </div>
                  ) : resultadoCorrida ? (
                    <div className="resultado-corrida" role="status">
                      <h4>Corrida encerrada</h4>
                      <p>Você fez <strong>{resultadoCorrida.pontuacao} pontos</strong> e coletou <strong>{resultadoCorrida.moedas} moedas</strong>.</p>
                      <button onClick={() => { setResultadoCorrida(null); setCorridaAtiva(true); }}>Correr novamente</button>
                    </div>
                  ) : (
                    <>
                      <p className="nota-jogo">Cada colisão consome {CUSTO_PROTECAO} de energia. O saldo de moedas fica disponível para toda a coleção.</p>
                      {resultadoCorrida?.abandonada && <p className="nota-jogo">Corrida encerrada. As moedas só são contabilizadas ao concluir uma partida.</p>}
                      <button className="botao-iniciar-corrida" disabled={!personagemSelecionado || corridaAtiva} onClick={iniciarCorridaEmTelaCheia}>
                        <i className="fa-solid fa-play" /> Começar corrida
                      </button>
                    </>
                  )}
                </div>
              )}
              {minigameSelecionado === "skyjump" && (
                <div className="minigame-detalhe">
                  <h4>Estatísticas · Sky Jump</h4>
                  <div className="progresso-jogo" aria-label="Estatísticas do Sky Jump">
                    <div><i className="fa-solid fa-star" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.skyjump?.pontuacao || 0}</strong><span>Pontos acumulados</span></div>
                    <div><i className="fa-solid fa-trophy" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.skyjump?.melhorPontuacao || 0}</strong><span>Recorde</span></div>
                    <div><i className="fa-solid fa-coins" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.skyjump?.moedasColetadas || 0}</strong><span>Moedas coletadas neste jogo</span></div>
                    <div><i className="fa-solid fa-flag-checkered" aria-hidden="true" /><strong>{progressoJogo.estatisticasPorJogo?.skyjump?.partidas || 0}</strong><span>Partidas</span></div>
                  </div>
                  <p className="nota-jogo">As moedas aparecem sobre as plataformas. A pontuação conta para os desbloqueios e as moedas vão para o saldo compartilhado.</p>
                  {skyJumpAtivo && personagemSelecionado ? (
                    <div className="corrida-em-andamento skyjump-em-andamento">
                      <SkyJump
                        personagem={personagemSelecionado}
                        recorde={progressoJogo.estatisticasPorJogo?.skyjump?.melhorPontuacao || 0}
                        onFinish={concluirSkyJump}
                        onExit={(progresso) => {
                          concluirSkyJump(progresso, false);
                          sairDoSkyJump();
                        }}
                        onClose={sairDoSkyJump}
                      />
                    </div>
                  ) : (
                    <button className="botao-iniciar-corrida" disabled={!personagemSelecionado} onClick={iniciarSkyJumpEmTelaCheia}>
                      <i className="fa-solid fa-play" /> Começar Sky Jump
                    </button>
                  )}
                </div>
              )}
            </section>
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
                  const universo = encontrarUniversoJogo(personagem.obra);
                  const universoAberto = universoDesbloqueado(universo, progressoJogo.pontuacao);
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
                      onEditar={editar}
                      onRemover={remover}
                      onFavoritar={favoritar}
                    />
                  );
                })}

              </div>

            </section>

          </div>

        </div>

      </main>


      {interacaoPendente && (
        <div
          className="modal-interacao-overlay"
          role="presentation"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) setInteracaoPendente(null);
          }}
        >
          <section className="modal-interacao" role="dialog" aria-modal="true" aria-labelledby="modal-interacao-titulo" aria-describedby="modal-interacao-descricao">
            <span className="modal-interacao-icone"><i className="fa-solid fa-bolt" aria-hidden="true" /></span>
            <h2 id="modal-interacao-titulo">Usar interação diária?</h2>
            <p id="modal-interacao-descricao">
              {interacaoPendente.nome} vai recuperar energia de {interacaoPendente.energia} para {ENERGIA_MAXIMA}. Essa interação só poderá ser usada novamente amanhã.
            </p>
            <div className="modal-interacao-acoes">
              <button type="button" className="botao-secundario" autoFocus onClick={() => setInteracaoPendente(null)}>Cancelar</button>
              <button type="button" onClick={confirmarInteracao}>Confirmar interação</button>
            </div>
          </section>
        </div>
      )}

      {confirmacaoPendente && (
        <ConfirmacaoModal
          titulo={confirmacaoPendente.tipo === "editar" ? "Confirmar edição?" : "Confirmar exclusão?"}
          descricao={confirmacaoPendente.tipo === "editar"
            ? `Deseja salvar as alterações feitas em ${confirmacaoPendente.personagem.nome}?`
            : `Deseja excluir ${confirmacaoPendente.personagem.nome}? Essa ação não pode ser desfeita.`}
          confirmarTexto={confirmacaoPendente.tipo === "editar" ? "Salvar alterações" : "Excluir personagem"}
          perigosa={confirmacaoPendente.tipo === "remover"}
          onConfirmar={confirmarAlteracaoPersonagem}
          onCancelar={() => setConfirmacaoPendente(null)}
        />
      )}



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
