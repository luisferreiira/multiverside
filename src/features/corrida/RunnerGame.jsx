import { useEffect, useRef, useState } from "react";
import { CUSTO_PROTECAO } from "./regras";
import "./RunnerGame.css";

const LARGURA = 480;
const ALTURA = 640;
const BORDA_PISTA = 52;
const HITBOX_JOGADOR = { largura: 38, altura: 50, deslocamentoY: 8 };
const HITBOX_OBSTACULO = { largura: 42, altura: 30 };
const HITBOX_MOEDA = { largura: 24, altura: 24 };
const LARGURA_PISTA = (LARGURA - BORDA_PISTA * 2) / 3;
const PISTAS = Array.from({ length: 3 }, (_, indice) => (
  BORDA_PISTA + LARGURA_PISTA * (indice + 0.5)
));
const SPRITES_PERSONAGENS = {
  9: { animacao: "corrida-edward", arquivo: "edward-runner.png", frameWidth: 434, frameHeight: 724, frames: 5 },
  15: { animacao: "corrida-spider-man", arquivo: "spiderman-runner.png", frameWidth: 276, frameHeight: 230, frames: 4 },
  16: { animacao: "corrida-homem-de-ferro", arquivo: "ironman-runner.png", frameWidth: 275, frameHeight: 246, frames: 5 },
};

function criarCena({ personagem, energiaInicial, callbacks, Phaser }) {
  return class CenaCorrida extends Phaser.Scene {
    constructor() {
      super("CenaCorrida");
    }

    preload() {
      if ([3, 4, 10].includes(personagem.id)) {
        const ehHughie = personagem.id === 3;
        const ehBella = personagem.id === 10;
        this.load.spritesheet(
          "personagem-runner",
          ehHughie
            ? "/img/hughie-runner-sheet.png"
            : ehBella
              ? "/img/bella-runner-sheet.png"
              : "/img/luzestrela-runner-sheet.png",
          {
            frameWidth: ehHughie || ehBella ? 344 : 600,
            frameHeight: ehHughie || ehBella ? 535 : 800,
          },
        );
      } else if (SPRITES_PERSONAGENS[personagem.id]) {
        const sprite = SPRITES_PERSONAGENS[personagem.id];
        this.load.spritesheet("personagem-runner-sheet", "/img/" + sprite.arquivo, {
          frameWidth: sprite.frameWidth,
          frameHeight: sprite.frameHeight,
        });
      } else if (personagem.imagem) {
        this.load.image("personagem", personagem.imagem);
      }
    }

    create() {
      try {
        this.configurarCena();
      } catch (erro) {
        console.error("Não foi possível iniciar a corrida.", erro);
        callbacks.current.onError?.("Não foi possível iniciar a corrida neste navegador.");
      }
    }

    configurarCena() {
      const cores = getComputedStyle(document.documentElement);
      const corFundo = cores.getPropertyValue("--cor-fundo").trim() || "#121019";
      const corSuperficie = cores.getPropertyValue("--cor-superficie-2").trim() || "#262233";
      const corDestaque = cores.getPropertyValue("--cor-destaque").trim() || "#a98bff";
      const corTexto = cores.getPropertyValue("--cor-texto").trim() || "#ece9f5";
      const corFundoJogo = Phaser.Display.Color.HexStringToColor(corFundo).color;
      const corSuperficieJogo = Phaser.Display.Color.HexStringToColor(corSuperficie).color;
      const corDestaqueJogo = Phaser.Display.Color.HexStringToColor(corDestaque).color;
      const corTextoJogo = Phaser.Display.Color.HexStringToColor(corTexto).color;

      this.energia = Number(energiaInicial) || 0;
      this.moedas = 0;
      this.pontuacao = 0;
      this.distancia = 0;
      this.tempoDecorrido = 0;
      this.tempoAteObstaculo = 0;
      this.velocidade = 230;
      this.indicePista = 1;
      this.objetos = [];
      this.encerrada = false;
      this.pausada = false;

      this.cameras.main.setBackgroundColor(corFundoJogo);
      this.add.rectangle(LARGURA / 2, ALTURA / 2, LARGURA_PISTA * 3, ALTURA, corSuperficieJogo);
      this.add.rectangle(BORDA_PISTA, ALTURA / 2, 2, ALTURA, corDestaqueJogo, 0.5);
      this.add.rectangle(LARGURA - BORDA_PISTA, ALTURA / 2, 2, ALTURA, corDestaqueJogo, 0.5);

      [1, 2].forEach((divisao) => {
        const x = BORDA_PISTA + LARGURA_PISTA * divisao;
        const marca = this.add.rectangle(x, ALTURA / 2, 3, ALTURA, corTextoJogo, 0.16);
        marca.setData("marcaPista", true);
      });

      this.add.text(18, 16, "CORRIDA MULTIVERSAL", {
        fontFamily: "system-ui, sans-serif", fontSize: "14px", fontStyle: "bold", color: corTexto,
      });
      this.textoPontuacao = this.add.text(18, 42, "Pontos 0", {
        fontFamily: "system-ui, sans-serif", fontSize: "16px", color: corTexto,
      });
      this.textoMoedas = this.add.text(LARGURA - 18, 42, "● 0", {
        fontFamily: "system-ui, sans-serif", fontSize: "16px", color: "#f4bd27",
      }).setOrigin(1, 0);
      this.textoEnergia = this.add.text(18, ALTURA - 32, `Energia ${this.energia} · proteção ${CUSTO_PROTECAO}`, {
        fontFamily: "system-ui, sans-serif", fontSize: "14px", color: corTexto,
      });

      this.sombraJogador = this.add.ellipse(
        PISTAS[this.indicePista], ALTURA - 86, 48, 9, 0x08070d, 0.28,
      ).setDepth(0);
      if ([3, 4, 10].includes(personagem.id) && this.textures.exists("personagem-runner")) {
        const ehHughie = personagem.id === 3;
        const ehBella = personagem.id === 10;
        const chaveAnimacao = ehHughie
          ? "corrida-hughie"
          : ehBella
            ? "corrida-bella"
            : "corrida-luz-estrela";
        if (!this.anims.exists(chaveAnimacao)) {
          this.anims.create({
            key: chaveAnimacao,
            frames: this.anims.generateFrameNumbers("personagem-runner", {
              start: 0,
              end: ehBella ? 6 : 7,
            }),
            frameRate: 8,
            repeat: -1,
          });
        }
        this.jogador = this.add.sprite(PISTAS[this.indicePista], ALTURA - 118, "personagem-runner", 0);
        this.jogador.setScale(Math.min(68 / this.jogador.width, 84 / this.jogador.height));
        this.jogador.play(chaveAnimacao);
      } else if (SPRITES_PERSONAGENS[personagem.id] && this.textures.exists("personagem-runner-sheet")) {
        const sprite = SPRITES_PERSONAGENS[personagem.id];
        if (!this.anims.exists(sprite.animacao)) {
          this.anims.create({
            key: sprite.animacao,
            frames: this.anims.generateFrameNumbers("personagem-runner-sheet", { start: 0, end: sprite.frames - 1 }),
            frameRate: 9,
            repeat: -1,
          });
        }
        this.jogador = this.add.sprite(PISTAS[this.indicePista], ALTURA - 118, "personagem-runner-sheet", 0);
        this.jogador.setScale(Math.min(68 / this.jogador.width, 84 / this.jogador.height));
        this.jogador.play(sprite.animacao);
      } else if (this.textures.exists("personagem")) {
        this.jogador = this.add.image(PISTAS[this.indicePista], ALTURA - 118, "personagem");
        this.jogador.setScale(Math.min(68 / this.jogador.width, 84 / this.jogador.height));
        if (personagem.id === 10) {
          this.tweens.add({
            targets: this.jogador,
            y: ALTURA - 122,
            angle: { from: -2, to: 2 },
            duration: 220,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }
      } else {
        this.jogador = this.add.circle(PISTAS[this.indicePista], ALTURA - 118, 27, 0x6d3fd6)
          .setStrokeStyle(3, 0xffffff);
        this.add.text(PISTAS[this.indicePista], ALTURA - 118, personagem.nome.charAt(0).toUpperCase(), {
          fontFamily: "system-ui, sans-serif", fontSize: "26px", fontStyle: "bold", color: "#ffffff",
        }).setOrigin(0.5).setDepth(2);
      }
      this.jogador.setDepth(1);

      this.teclas = this.input.keyboard?.createCursorKeys();
      this.teclasExtras = this.input.keyboard?.addKeys({ esquerda: "A", direita: "D" });
      this.game.events.on("corrida:mover", this.moverPista, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.game.events.off("corrida:mover", this.moverPista, this);
      });
      this.input.on("pointerdown", (pointer) => {
        this.moverPista(pointer.x < LARGURA / 2 ? -1 : 1);
      });
      callbacks.current.onReady?.();
    }

    moverPista(direcao) {
      if (this.encerrada || this.pausada) return;
      this.indicePista = Phaser.Math.Clamp(this.indicePista + direcao, 0, PISTAS.length - 1);
      this.tweens.add({
        targets: [this.jogador, this.sombraJogador],
        x: PISTAS[this.indicePista],
        duration: 90,
        ease: "Sine.easeOut",
      });
    }

    criarObjeto(tipo) {
      const pista = Phaser.Math.Between(0, PISTAS.length - 1);
      const x = PISTAS[pista];
      const y = -40;
      let visual;
      let detalhe;

      if (tipo === "moeda") {
        visual = this.add.circle(x, y, 14, 0xf4bd27).setStrokeStyle(3, 0xffe28a);
        detalhe = this.add.text(x, y, "✦", { fontSize: "14px", color: "#8a5a00" }).setOrigin(0.5);
        visual.setData("tipo", tipo);
      } else {
        visual = this.add.rectangle(x, y, 58, 42, 0xc62f3a).setStrokeStyle(3, 0xff9aa1);
        visual.setData("tipo", tipo);
        detalhe = this.add.rectangle(x, y - 5, 36, 5, 0xffc6c9);
      }

      this.objetos.push({ visual, detalhe, pista, tipo });
    }

    atualizarObjeto(objeto, delta) {
      objeto.visual.y += this.velocidade * delta / 1000;
      objeto.detalhe.y = objeto.visual.y - (objeto.tipo === "obstaculo" ? 5 : 0);
    }

    removerObjeto(objeto) {
      objeto.visual.destroy();
      objeto.detalhe.destroy();
      this.objetos = this.objetos.filter((item) => item !== objeto);
    }

    encerrar() {
      if (this.encerrada) return;
      this.encerrada = true;
      this.physics?.pause?.();
      this.tweens.pauseAll();
      callbacks.current.onFinish?.({
        pontuacao: this.pontuacao,
        moedas: this.moedas,
        motivo: "A energia não foi suficiente para evitar o impacto.",
      });
    }

    pausar() {
      this.pausada = true;
      this.scene.pause();
      return { pontuacao: this.pontuacao, moedas: this.moedas };
    }

    retomar() {
      if (this.encerrada) return;
      this.pausada = false;
      this.scene.resume();
    }

    update(_tempo, delta) {
      if (this.encerrada || this.pausada) return;
      if (this.teclas?.left.isDown || this.teclasExtras?.esquerda.isDown) {
        if (!this.teclaEsquerdaBaixa) this.moverPista(-1);
        this.teclaEsquerdaBaixa = true;
      } else this.teclaEsquerdaBaixa = false;
      if (this.teclas?.right.isDown || this.teclasExtras?.direita.isDown) {
        if (!this.teclaDireitaBaixa) this.moverPista(1);
        this.teclaDireitaBaixa = true;
      } else this.teclaDireitaBaixa = false;

      this.tempoDecorrido += delta;
      this.distancia += this.velocidade * delta / 1000;
      this.pontuacao = Math.floor(this.distancia / 35);
      this.velocidade = Math.min(430, 230 + this.tempoDecorrido / 1000 * 3);
      this.textoPontuacao.setText(`Pontos ${this.pontuacao}`);
      this.textoMoedas.setText(`● ${this.moedas}`);

      this.tempoAteObstaculo -= delta;
      if (this.tempoAteObstaculo <= 0) {
        this.criarObjeto(Math.random() < 0.42 ? "moeda" : "obstaculo");
        this.tempoAteObstaculo = Math.max(430, 950 - this.tempoDecorrido / 1000 * 12);
      }

      for (const objeto of [...this.objetos]) {
        this.atualizarObjeto(objeto, delta);
        const hitboxObjeto = objeto.tipo === "obstaculo" ? HITBOX_OBSTACULO : HITBOX_MOEDA;
        const colisao = Math.abs(this.jogador.x - objeto.visual.x)
            <= (HITBOX_JOGADOR.largura + hitboxObjeto.largura) / 2
          && Math.abs(this.jogador.y + HITBOX_JOGADOR.deslocamentoY - objeto.visual.y)
            <= (HITBOX_JOGADOR.altura + hitboxObjeto.altura) / 2;

        if (colisao && objeto.tipo === "moeda") {
          this.moedas += 1;
          this.removerObjeto(objeto);
        } else if (colisao) {
          if (this.energia >= CUSTO_PROTECAO) {
            this.energia -= CUSTO_PROTECAO;
            this.textoEnergia.setText(`Energia ${this.energia} · proteção ${CUSTO_PROTECAO}`);
            this.cameras.main.flash(120, 169, 139, 255, false);
            callbacks.current.onEnergySpent?.(this.energia);
            this.removerObjeto(objeto);
          } else {
            this.removerObjeto(objeto);
            this.encerrar();
            return;
          }
        } else if (objeto.visual.y > ALTURA + 50) {
          this.removerObjeto(objeto);
        }
      }
    }
  };
}

function RunnerGame({ personagem, onEnergySpent, onFinish, onRetry, onClose, onExit }) {
  const areaJogoRef = useRef(null);
  const jogoRef = useRef(null);
  const callbacksRef = useRef({});
  const configuracaoRef = useRef(null);
  const [carregada, setCarregada] = useState(false);
  const [erro, setErro] = useState("");
  const [resultado, setResultado] = useState(null);
  const [progressoPausado, setProgressoPausado] = useState(null);
  const [sessao, setSessao] = useState(0);

  useEffect(() => {
    callbacksRef.current = {
      onEnergySpent,
      onFinish: (resultadoFinal) => {
        setResultado(resultadoFinal);
        onFinish?.(resultadoFinal);
      },
      onReady: () => setCarregada(true),
      onError: setErro,
    };
    configuracaoRef.current = {
      personagem: {
        id: personagem.id,
        imagem: [3, 4, 10].includes(personagem.id) ? null : personagem.imagem,
        nome: personagem.nome,
      },
      energiaInicial: personagem.energia,
    };
  }, [onEnergySpent, onFinish, personagem.id, personagem.imagem, personagem.nome, personagem.energia]);

  useEffect(() => {
    let desmontado = false;

    import("phaser").then(({ default: Phaser }) => {
      if (desmontado || !areaJogoRef.current) return;
      const { personagem: corredor, energiaInicial } = configuracaoRef.current;
      const CenaCorrida = criarCena({ personagem: corredor, energiaInicial, callbacks: callbacksRef, Phaser });
      jogoRef.current = new Phaser.Game({
        type: Phaser.AUTO,
        width: LARGURA,
        height: ALTURA,
        parent: areaJogoRef.current,
        backgroundColor: "#121019",
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
          width: LARGURA,
          height: ALTURA,
        },
        render: { antialias: true, pixelArt: false },
        scene: [CenaCorrida],
      });
    }).catch((erroDeCarga) => {
      console.error("Não foi possível carregar o Phaser.", erroDeCarga);
      if (!desmontado) setErro("O motor da corrida não pôde ser carregado. Recarregue a página e tente novamente.");
    });

    return () => {
      desmontado = true;
      jogoRef.current?.destroy(true);
      jogoRef.current = null;
    };
  }, [personagem.id, personagem.imagem, sessao]);

  function tentarNovamente() {
    setResultado(null);
    setProgressoPausado(null);
    setCarregada(false);
    onRetry?.();
    setSessao((atual) => atual + 1);
  }

  function mover(direcao) {
    jogoRef.current?.events.emit("corrida:mover", direcao);
  }

  function pausarCorrida() {
    if (!carregada || resultado) return;
    const cena = jogoRef.current?.scene.getScene("CenaCorrida");
    if (!cena) return;
    setProgressoPausado(cena.pausar());
  }

  function continuarCorrida() {
    if (!document.fullscreenElement) {
      const pedidoTelaCheia = document.documentElement.requestFullscreen?.();
      pedidoTelaCheia?.catch(() => {});
    }
    jogoRef.current?.scene.getScene("CenaCorrida")?.retomar();
    setProgressoPausado(null);
  }

  function sairDaCorrida() {
    if (onExit) onExit(progressoPausado);
    else onClose?.();
  }

  useEffect(() => {
    function pausarAoSairDaTelaCheia() {
      if (document.fullscreenElement || !carregada || resultado || progressoPausado) return;
      const cena = jogoRef.current?.scene.getScene("CenaCorrida");
      if (cena) setProgressoPausado(cena.pausar());
    }

    document.addEventListener("fullscreenchange", pausarAoSairDaTelaCheia);
    return () => document.removeEventListener("fullscreenchange", pausarAoSairDaTelaCheia);
  }, [carregada, progressoPausado, resultado]);

  return (
    <div className="runner-jogo">
      <header className="runner-topo">
        <h2>Corrida com {personagem.nome}</h2>
        <button
          type="button"
          className={resultado ? "botao-secundario runner-pausar" : "botao-perigo runner-pausar"}
          onClick={resultado ? onClose : pausarCorrida}
          disabled={!carregada && !resultado}
        >
          <i className={`fa-solid ${resultado ? "fa-xmark" : "fa-pause"}`} aria-hidden="true" />
          {resultado ? "Sair" : "Pausar"}
        </button>
      </header>
      <div className="runner-palco">
        <div className="runner-canvas" ref={areaJogoRef} aria-label={`Corrida de ${personagem.nome}`} />
        {!carregada && <div className="runner-status" role="status">{erro || "Carregando a corrida…"}</div>}
        {resultado && (
          <div className="runner-fim" role="presentation">
            <section className="runner-fim-card" role="dialog" aria-modal="true" aria-labelledby="runner-fim-titulo">
              <span className="runner-fim-icone" aria-hidden="true"><i className="fa-solid fa-flag-checkered" /></span>
              <h3 id="runner-fim-titulo">Você perdeu</h3>
              <p className="runner-fim-motivo">{resultado.motivo}</p>
              <div className="runner-fim-resumo">
                <div><strong>{resultado.pontuacao}</strong><span>Pontos</span></div>
                <div><strong>{resultado.moedas}</strong><span>Moedas</span></div>
              </div>
              <div className="runner-fim-acoes">
                <button type="button" onClick={tentarNovamente}>Tentar novamente</button>
                <button type="button" className="botao-secundario" onClick={onClose}>Fechar</button>
              </div>
            </section>
          </div>
        )}
      </div>
      <div className="runner-controles" aria-label="Controles da corrida">
        <button type="button" aria-label="Mover para a pista da esquerda" disabled={Boolean(resultado)} onClick={() => mover(-1)}><i className="fa-solid fa-arrow-left" /></button>
        <span>Use ← e → ou A e D para trocar de pista</span>
        <button type="button" aria-label="Mover para a pista da direita" disabled={Boolean(resultado)} onClick={() => mover(1)}><i className="fa-solid fa-arrow-right" /></button>
      </div>
      {progressoPausado && (
        <div className="runner-pausa" role="presentation">
          <section className="runner-pausa-card" role="dialog" aria-modal="true" aria-labelledby="runner-pausa-titulo">
            <span className="runner-fim-icone" aria-hidden="true"><i className="fa-solid fa-pause" /></span>
            <h2 id="runner-pausa-titulo">Corrida pausada</h2>
            <p>Você tem <strong>{progressoPausado.pontuacao} pontos</strong> e <strong>{progressoPausado.moedas} moedas</strong> nesta tentativa.</p>
            <p>Ao sair, esses pontos e moedas serão salvos. A energia já gasta também permanece.</p>
            <div className="runner-pausa-acoes">
              <button type="button" onClick={continuarCorrida}>Continuar corrida</button>
              <button type="button" className="botao-secundario" onClick={sairDaCorrida}>Sair e salvar progresso</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default RunnerGame;
