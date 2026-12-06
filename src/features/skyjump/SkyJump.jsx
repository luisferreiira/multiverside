import { useEffect, useRef, useState } from "react";
import "./SkyJump.css";

const WIDTH = 480;
const HEIGHT = 640;
const SHEETS = {
  10: { nome: "bella_jump", arquivo: "bella-runner-sheet.png", frameWidth: 301, frameHeight: 535, frames: 8 },
  9: { nome: "edward_run", arquivo: "edward-runner.png", frameWidth: 434, frameHeight: 724, frames: 5 },
  15: { nome: "spiderman_run", arquivo: "spiderman-runner.png", frameWidth: 276, frameHeight: 230, frames: 4 },
  16: { nome: "ironman_run", arquivo: "ironman-runner.png", frameWidth: 275, frameHeight: 246, frames: 5 },
};

function createScene(character, onGameOver, Phaser) {
  return class SkyJumpScene extends Phaser.Scene {
    constructor() { super("SkyJump"); }
    preload() {
      const sheet = SHEETS[character.id];
      if (character.id === 3) this.load.spritesheet("hero-png", "/img/hughie-runner-sheet.png", { frameWidth: 344, frameHeight: 535 });
      else if (character.id === 4) this.load.spritesheet("hero-png", "/img/luzestrela-runner-sheet.png", { frameWidth: 600, frameHeight: 800 });
      else if (sheet) this.load.spritesheet("hero-runner", "/img/" + sheet.arquivo, { frameWidth: sheet.frameWidth, frameHeight: sheet.frameHeight });
      else if (character.imagem) this.load.image("hero-image", character.imagem);
    }
    create() {
      this.cameras.main.setBackgroundColor("#201b31");
      this.platforms = []; this.worldOffset = 0; this.velocityY = -520; this.score = 0; this.moedas = 0; this.gameOver = false; this.paused = false;
      const runner = SHEETS[character.id];
      if (runner && !this.anims.exists(runner.nome)) {
        this.anims.create({
          key: runner.nome,
          frames: this.anims.generateFrameNumbers("hero-runner", { start: 0, end: runner.frames - 1 }),
          frameRate: 10,
          repeat: -1,
        });
      }
      this.add.text(16, 14, "SKY JUMP", { color: "#ffffff", fontSize: "16px", fontStyle: "bold" }).setScrollFactor(0);
      this.scoreLabel = this.add.text(16, 40, "Altura 0 m", { color: "#ffffff", fontSize: "18px" }).setScrollFactor(0);
      this.coinLabel = this.add.text(WIDTH - 16, 40, "Moedas 0", { color: "#ffd76a", fontSize: "16px", fontStyle: "bold" }).setOrigin(1, 0).setScrollFactor(0);
      this.hero = this.textures.exists("hero-runner")
        ? this.add.sprite(WIDTH / 2, HEIGHT - 120, "hero-runner", 0)
        : this.textures.exists("hero-png") ? this.add.sprite(WIDTH / 2, HEIGHT - 120, "hero-png", 0)
          : this.add.image(WIDTH / 2, HEIGHT - 120, "hero-image");
      this.hero.setScale(Math.min(72 / this.hero.width, 86 / this.hero.height)).setDepth(3);
      this.addPlatform(HEIGHT - 40, WIDTH / 2, WIDTH - 40);
      let previousX = WIDTH / 2;
      let platformY = HEIGHT - 40;
      for (let i = 1; i <= 10; i++) {
        const gap = Phaser.Math.Between(62, 72);
        previousX = this.nextPlatformX(previousX, 0);
        platformY -= gap;
        this.addPlatform(platformY, previousX, Phaser.Math.Between(84, 102), false, 38, Math.random() < 0.38);
      }
      // Platforms are shifted manually as the player climbs, so the camera
      // must stay fixed; following the hero would move the scene a second time.
      this.cursor = this.input.keyboard?.createCursorKeys(); this.extra = this.input.keyboard?.addKeys("A,D");
      this.input.on("pointerdown", (pointer) => {
        const destination = Phaser.Math.Clamp(this.hero.x + (pointer.x < WIDTH / 2 ? -58 : 58), 24, WIDTH - 24);
        this.touchMoving = true;
        this.tweens.add({ targets: this.hero, x: destination, duration: 170, ease: "Sine.easeOut" });
        this.time.delayedCall(190, () => { this.touchMoving = false; });
      });
    }
    getDifficulty() {
      return Math.min(8, this.score / 120);
    }
    nextPlatformX(fromX, difficulty, width = 84) {
      // Keep consecutive platforms within a predictable horizontal jump range.
      const maxShift = Math.min(78, Math.floor(width / 2 + 22 + difficulty * 2));
      return Phaser.Math.Clamp(fromX + Phaser.Math.Between(-maxShift, maxShift), 58, WIDTH - 58);
    }
    addPlatform(y, x, width, moving = false, speed = 38, withCoin = false) {
      const shape = this.add.rectangle(x, y, width, 12, moving ? 0x73aaff : 0x79d59a).setDepth(2);
      const platform = { x, y, width, shape, moving, speed, direction: Math.random() < 0.5 ? -1 : 1, coin: null };
      this.platforms.push(platform);
      if (withCoin) platform.coin = this.criarMoeda(x, y - 28);
    }
    criarMoeda(x, y) {
      const visual = this.add.circle(x, y, 11, 0xf4bd27).setStrokeStyle(3, 0xffe28a).setDepth(3);
      const brilho = this.add.text(x, y, "✦", { fontSize: "13px", color: "#8a5a00", fontStyle: "bold" }).setOrigin(0.5).setDepth(4);
      return { visual, brilho };
    }
    atualizarMoedas() {
      this.platforms.forEach((platform) => {
        if (!platform.coin) return;
        const { visual, brilho } = platform.coin;
        visual.setPosition(platform.x, platform.y - 28);
        brilho.setPosition(platform.x, platform.y - 28);
        const pertoNoX = Math.abs(this.hero.x - visual.x) < 25;
        const pertoNoY = Math.abs(this.hero.y - visual.y) < 30;
        if (pertoNoX && pertoNoY) {
          this.moedas += 1;
          this.coinLabel.setText("Moedas " + this.moedas);
          visual.destroy();
          brilho.destroy();
          platform.coin = null;
        }
      });
    }
    pausar() {
      this.scene.pause();
      return { pontuacao: this.score, moedas: this.moedas };
    }
    retomar() {
      if (!this.gameOver) this.scene.resume();
    }
    update(_time, elapsed) {
      if (this.gameOver || this.paused) return;
      const dt = Math.min(elapsed, 32) / 1000;
      this.platforms.forEach((platform) => {
        if (!platform.moving || platform.y > HEIGHT + 30) return;
        platform.x += platform.direction * platform.speed * dt;
        if (platform.x < platform.width / 2 + 5 || platform.x > WIDTH - platform.width / 2 - 5) platform.direction *= -1;
        platform.shape.x = platform.x;
      });
      const left = this.cursor?.left.isDown || this.extra?.A.isDown; const right = this.cursor?.right.isDown || this.extra?.D.isDown;
      const moving = left || right || this.touchMoving;
      const previousY = this.hero.y; this.hero.x += ((left ? -250 : 0) + (right ? 250 : 0)) * dt;
      if (this.hero.x < -12) this.hero.x = WIDTH + 12; if (this.hero.x > WIDTH + 12) this.hero.x = -12;
      this.velocityY += 1120 * dt; this.hero.y += this.velocityY * dt;
      if (this.hero.y < HEIGHT * 0.42) {
        const shift = HEIGHT * 0.42 - this.hero.y;
        this.worldOffset += shift;
        this.hero.y += shift;
        this.platforms.forEach((p) => { p.y += shift; p.shape.y = p.y; });
      }
      this.score = Math.max(this.score, Math.floor((HEIGHT - 120 - this.hero.y + this.worldOffset) / 8));
      this.scoreLabel.setText("Altura " + this.score + " m");
      if (this.velocityY < 0) {
        this.gerarPlataformasAcima();
      }
      this.atualizarMoedas();
      if (this.velocityY > 0) for (const p of this.platforms) {
        if (previousY + 27 <= p.y && this.hero.y + 27 >= p.y && Math.abs(this.hero.x - p.x) < p.width / 2 + 16) {
          this.hero.y = p.y - 30;
          const difficulty = this.getDifficulty();
          this.velocityY = -Math.max(500, 535 - difficulty * 4);
          break;
        }
      }
      this.platforms = this.platforms.filter((p) => {
        if (p.y < HEIGHT + 70) return true;
        p.shape.destroy();
        p.coin?.visual.destroy();
        p.coin?.brilho.destroy();
        return false;
      });
      if (SHEETS[character.id] && this.hero.anims) {
        if (character.id === 10 || moving) this.hero.play(SHEETS[character.id].nome, true);
        else {
          this.hero.anims.stop();
          this.hero.setFrame(0);
        }
      } else if (this.hero.anims) {
        const frame = this.velocityY < -100 ? 5 : this.velocityY > 100 ? 6 : (left || right ? Math.floor(_time / 110) % 4 : 4);
        this.hero.setFrame(frame);
      }
      if (this.hero.y > HEIGHT + 40) {
        this.gameOver = true;
        this.hero.anims?.stop();
        if (SHEETS[character.id] && this.hero.anims) this.hero.setFrame(0);
        onGameOver({ pontuacao: this.score, moedas: this.moedas });
      }
    }
    gerarPlataformasAcima() {
      const difficulty = this.getDifficulty();
      if (!this.platforms.length) return;
      let top = this.platforms.reduce((highest, platform) => platform.y < highest.y ? platform : highest);
      // Keep a full screen of platforms in reserve so generation never stalls
      // while the camera follows the player upward.
      while (top.y > -HEIGHT) {
        const gapMax = Math.min(74 + difficulty * 1.5, 82);
        const gapMin = Math.min(62 + difficulty, gapMax - 8);
        const gap = Phaser.Math.Between(Math.round(gapMin), Math.round(gapMax));
        const width = Math.max(68, 98 - difficulty * 3.5);
        const x = this.nextPlatformX(top.x, difficulty, width);
        const movingChance = Math.min(0.48, Math.max(0, (this.score - 35) / 520));
        // Avoid chaining moving platforms, which can make a generated route unfair.
        const moving = this.score >= 35 && !top.moving && Math.random() < movingChance;
        const speed = Math.min(68, 34 + difficulty * 4);
        this.addPlatform(top.y - gap, x, width, moving, speed, Math.random() < 0.38);
        top = this.platforms[this.platforms.length - 1];
      }
    }
  };
}

export default function SkyJump({ personagem, onFinish, onExit, onClose, recorde = 0 }) {
  const mount = useRef(null);
  const game = useRef(null);
  const finish = useRef(null);
  const partidaRegistrada = useRef(false);
  const saindo = useRef(false);
  const [result, setResult] = useState(null);
  const [pausedProgress, setPausedProgress] = useState(null);
  const [session, setSession] = useState(0);

  useEffect(() => {
    finish.current = (outcome) => {
      if (partidaRegistrada.current) return;
      partidaRegistrada.current = true;
      setResult({ ...outcome, recorde: Math.max(recorde, outcome.pontuacao) });
      onFinish?.(outcome);
    };
  }, [onFinish, recorde]);

  useEffect(() => {
    let disposed = false;
    partidaRegistrada.current = false;
    saindo.current = false;
    import("phaser").then(({ default: Phaser }) => {
      if (disposed || !mount.current) return;
      game.current = new Phaser.Game({
        type: Phaser.AUTO,
        width: WIDTH,
        height: HEIGHT,
        parent: mount.current,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: WIDTH, height: HEIGHT },
        scene: [createScene(personagem, (outcome) => finish.current?.(outcome), Phaser)],
      });
    }).catch(() => setResult({ erro: "Não foi possível carregar o jogo." }));
    return () => {
      disposed = true;
      game.current?.destroy(true);
      game.current = null;
    };
  }, [personagem, session]);

  function pausarJogo() {
    if (result || pausedProgress) return;
    const scene = game.current?.scene.getScene("SkyJump");
    if (scene) setPausedProgress(scene.pausar());
  }

  function continuarJogo() {
    if (!document.fullscreenElement) {
      const pedidoTelaCheia = document.documentElement.requestFullscreen?.();
      pedidoTelaCheia?.catch(() => {});
    }
    game.current?.scene.getScene("SkyJump")?.retomar();
    setPausedProgress(null);
  }

  function sairESalvar() {
    if (partidaRegistrada.current) {
      onClose?.();
      return;
    }
    saindo.current = true;
    partidaRegistrada.current = true;
    const progresso = pausedProgress || game.current?.scene.getScene("SkyJump")?.pausar() || { pontuacao: 0 };
    if (onExit) onExit(progresso);
    else onClose?.();
  }

  useEffect(() => {
    function pausarAoSairDaTelaCheia() {
      if (document.fullscreenElement || saindo.current || result || pausedProgress) return;
      const scene = game.current?.scene.getScene("SkyJump");
      if (scene) setPausedProgress(scene.pausar());
    }
    document.addEventListener("fullscreenchange", pausarAoSairDaTelaCheia);
    return () => document.removeEventListener("fullscreenchange", pausarAoSairDaTelaCheia);
  }, [pausedProgress, result]);

  function tentarNovamente() {
    setResult(null);
    setPausedProgress(null);
    setSession((atual) => atual + 1);
  }

  return <div className="skyjump">
    <header className="runner-topo skyjump-toolbar">
      <h2>Sky Jump com {personagem.nome}</h2>
      <button type="button" className="botao-perigo runner-pausar" disabled={Boolean(result)} onClick={pausarJogo}>
        <i className="fa-solid fa-pause" aria-hidden="true" /> Pausar
      </button>
    </header>
    <div className="skyjump-stage">
      <div className="skyjump-canvas" ref={mount} aria-label={"Sky Jump com " + personagem.nome} />
      {result && <div className="runner-fim" role="presentation"><section className="runner-fim-card" role="dialog" aria-modal="true" aria-labelledby="skyjump-fim-titulo">
        <span className="runner-fim-icone" aria-hidden="true"><i className="fa-solid fa-flag-checkered" /></span>
        <h3 id="skyjump-fim-titulo">{result.erro || "Fim de jogo"}</h3>
        {Number.isFinite(result.pontuacao) && <div className="runner-fim-resumo">
          <div><strong>{result.pontuacao}</strong><span>Pontos</span></div>
          <div><strong>{result.recorde}</strong><span>Recorde</span></div>
          <div><strong>{result.moedas || 0}</strong><span>Moedas</span></div>
        </div>}
        <div className="runner-fim-acoes">
          <button type="button" onClick={tentarNovamente}>Jogar novamente</button>
          <button type="button" className="botao-secundario" onClick={onClose}>Voltar aos minigames</button>
        </div>
      </section></div>}
    </div>
    <p className="skyjump-help">Use ← → ou A/D para se mover. No celular, toque nas laterais. Os saltos são automáticos.</p>
    {pausedProgress && <div className="runner-pausa" role="presentation"><section className="runner-pausa-card" role="dialog" aria-modal="true" aria-labelledby="skyjump-pausa-titulo">
      <span className="runner-fim-icone" aria-hidden="true"><i className="fa-solid fa-pause" /></span>
      <h2 id="skyjump-pausa-titulo">Sky Jump pausado</h2>
      <p>Você fez <strong>{pausedProgress.pontuacao} pontos</strong> e coletou <strong>{pausedProgress.moedas} moedas</strong> nesta tentativa.</p>
      <p>Ao sair, os pontos e as moedas serão salvos. A partida não será contada como concluída.</p>
      <div className="runner-pausa-acoes">
        <button type="button" onClick={continuarJogo}>Continuar jogo</button>
        <button type="button" className="botao-secundario" onClick={sairESalvar}>Sair e salvar progresso</button>
      </div>
    </section></div>}
  </div>;
}
