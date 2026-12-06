import { useEffect, useRef, useState } from "react";
import "./SkyJump.css";

const WIDTH = 480;
const HEIGHT = 640;
const SHEETS = {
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
      this.platforms = []; this.highestY = HEIGHT - 125; this.velocityY = -520; this.score = 0; this.gameOver = false; this.paused = false;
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
        this.addPlatform(platformY, previousX, Phaser.Math.Between(84, 102));
      }
      this.cameras.main.startFollow(this.hero, false, 0, 0.12); this.cameras.main.setFollowOffset(0, 115);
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
    nextPlatformX(fromX, difficulty) {
      const maxShift = 112 + difficulty * 6;
      return Phaser.Math.Clamp(fromX + Phaser.Math.Between(-maxShift, maxShift), 58, WIDTH - 58);
    }
    addPlatform(y, x, width, moving = false, speed = 38) {
      const shape = this.add.rectangle(x, y, width, 12, moving ? 0x73aaff : 0x79d59a).setDepth(2);
      this.platforms.push({ x, y, width, shape, moving, speed, direction: Math.random() < 0.5 ? -1 : 1 });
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
      if (this.hero.y < this.highestY) {
        const shift = this.highestY - this.hero.y; this.highestY = this.hero.y;
        this.score = Math.max(this.score, Math.floor((HEIGHT - 120 - this.highestY) / 8));
        this.scoreLabel.setText("Altura " + this.score + " m");
        this.platforms.forEach((p) => { p.y += shift; p.shape.y = p.y; });
        this.gerarPlataformasAcima();
      }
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
        return false;
      });
      if (SHEETS[character.id] && this.hero.anims) {
        if (moving) this.hero.play(SHEETS[character.id].nome, true);
        else {
          this.hero.anims.stop();
          this.hero.setFrame(0);
        }
      } else if (this.hero.anims) {
        const frame = this.velocityY < -100 ? 5 : this.velocityY > 100 ? 6 : (left || right ? Math.floor(_time / 110) % 4 : 4);
        this.hero.setFrame(frame);
      }
      if (this.hero.y > this.cameras.main.scrollY + HEIGHT + 40) {
        this.gameOver = true;
        this.hero.anims?.stop();
        if (SHEETS[character.id] && this.hero.anims) this.hero.setFrame(0);
        onGameOver({ pontuacao: this.score });
      }
    }
    gerarPlataformasAcima() {
      const difficulty = this.getDifficulty();
      let top = this.platforms.reduce((highest, platform) => platform.y < highest.y ? platform : highest);
      while (top.y > -90) {
        const gapMin = 58 + difficulty * 2;
        const gapMax = 74 + difficulty * 2.75;
        const y = top.y - Phaser.Math.Between(Math.round(gapMin), Math.round(gapMax));
        const x = this.nextPlatformX(top.x, difficulty);
        const width = Math.max(68, 98 - difficulty * 3.5);
        const movingChance = Math.min(0.48, Math.max(0, (this.score - 35) / 520));
        const moving = this.score >= 35 && Math.random() < movingChance;
        const speed = Math.min(82, 34 + difficulty * 6);
        this.addPlatform(y, x, width, moving, speed);
        top = this.platforms[this.platforms.length - 1];
      }
    }
  };
}

export default function SkyJump({ personagem, onFinish, onClose, recorde = 0 }) {
  const mount = useRef(null); const game = useRef(null); const finish = useRef(null);
  const [result, setResult] = useState(null); const [paused, setPaused] = useState(false); const [session, setSession] = useState(0);
  useEffect(() => {
    finish.current = (outcome) => { setResult({ ...outcome, recorde: Math.max(recorde, outcome.pontuacao) }); onFinish?.(outcome); };
  }, [onFinish, recorde]);
  useEffect(() => {
    let disposed = false;
    import("phaser").then(({ default: Phaser }) => {
      if (disposed || !mount.current) return;
      game.current = new Phaser.Game({ type: Phaser.AUTO, width: WIDTH, height: HEIGHT, parent: mount.current,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY, width: WIDTH, height: HEIGHT },
        scene: [createScene(personagem, (outcome) => { finish.current?.(outcome); }, Phaser)] });
    }).catch(() => setResult({ erro: "Não foi possível carregar o jogo." }));
    return () => { disposed = true; game.current?.destroy(true); game.current = null; };
  }, [personagem, session]);
  function togglePause() { const scene = game.current?.scene.getScene("SkyJump"); if (scene) { scene.paused = !paused; setPaused(!paused); } }
  return <div className="skyjump">
    <div className="skyjump-toolbar"><span>Jogando com <strong>{personagem.nome}</strong></span><button className="botao-secundario" disabled={Boolean(result)} onClick={togglePause}>{paused ? "Continuar" : "Pausar"}</button></div>
    <div className="skyjump-stage"><div className="skyjump-canvas" ref={mount} aria-label={"Sky Jump com " + personagem.nome} />
      {(paused || result) && <div className="skyjump-overlay"><section role="dialog" aria-modal="true">
        <h3>{result ? (result.erro || "Fim de jogo") : "Jogo pausado"}</h3>{result && <p>Altura: <strong>{result.pontuacao} m</strong> · Recorde: <strong>{result.recorde} m</strong></p>}
        <button onClick={() => result ? (setResult(null), setPaused(false), setSession((v) => v + 1)) : togglePause()}>{result ? "Jogar novamente" : "Continuar"}</button>
        {result && <button className="botao-secundario" onClick={onClose}>Voltar aos minigames</button>}
      </section></div>}
    </div><p className="skyjump-help">Use ← → ou A/D para se mover. No celular, toque nas laterais. Os saltos são automáticos.</p>
  </div>;
}
