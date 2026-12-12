import { useEffect, useState } from "react";
import {
  clock,
  forests,
  hunt,
  modes,
  preyName,
  preyTypes,
  scoreKey,
  spiders,
  upgrades,
  type Mode,
} from "@/lib/hunt";
import { PREY_TYPES } from "@/lib/constants/gameConfig";
import { readStoredHighScore } from "@/lib/storage";
import { playSound } from "@/lib/utils/sound";
import { useGameStore } from "@/stores/gameStore";
import { PixelSpider } from "../game/PixelSpider";
import { Bug } from "../game/Prey";
import { Icon, SoundButton } from "./GameIcons";
import { SpiderLogo } from "./SpiderLogo";

const modeList = Object.keys(modes) as Mode[];
const modeHint = {
  survival: "Survive six waves until dawn",
  daily: "One shared seed • Fresh each day",
  zen: "No hunger, no enemies, no timer",
};

export default function Menu() {
  const game = useGameStore((s) => s.gameState);
  const { startGame, resumeGame, endGame, resetGame, chooseUpgrade } = useGameStore.getState();
  const [mode, setMode] = useState(game.mode);
  const [panel, setPanel] = useState<"guide" | "journal" | null>(null);
  const main = game.gamePhase === "menu";
  const best = readStoredHighScore(scoreKey(mode));
  const stepMode = (by: number) => {
    playSound("menuClick");
    setMode((current) => modeList[(modeList.indexOf(current) + by + modeList.length) % modeList.length]);
  };
  useEffect(() => {
    if (!main) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (panel) {
        if (e.key === "Escape") setPanel(null);
        return;
      }
      if (e.key === "ArrowLeft") stepMode(-1);
      if (e.key === "ArrowRight") stepMode(1);
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) startGame(mode);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [main, panel, mode, startGame]);

  if (main && !panel)
    return (
      <div className="title-stage">
        <div className="title-corners">
          <div className="best-score">
            <Icon name="trophy" size={25} />
            <div>
              <span>Best</span>
              <strong>{best.toLocaleString()}</strong>
            </div>
          </div>
          <div className="flex gap-3">
            <SoundButton />
            {document.fullscreenEnabled && (
              <button
                className="square"
                aria-label="Toggle fullscreen"
                onClick={() => {
                  const change = document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen();
                  void change.catch(() => {});
                }}
              >
                <Icon name="full" />
              </button>
            )}
          </div>
        </div>
        <div className="identity">
          <Mascot />
          <h1>
            <SpiderLogo />
          </h1>
          <div className="subtitle">Night Hunt</div>
        </div>
        <div className="launch">
          <div className="modes">
            <button aria-label="Previous mode" onClick={() => stepMode(-1)}>
              <span className="rotate-180">
                <Icon name="right" />
              </span>
            </button>
            <span aria-live="polite">{modes[mode]}</span>
            <button aria-label="Next mode" onClick={() => stepMode(1)}>
              <Icon name="right" />
            </button>
          </div>
          <button className="action gold" onClick={() => startGame(mode)}>
            <Icon name="play" size={22} />
            Start hunt
          </button>
          <p className="mode-hint">{modeHint[mode]}</p>
        </div>
        <div className="menu-links">
          <button onClick={() => setPanel("guide")}>
            <Icon name="help" size={15} />
            How to play
          </button>
          <button onClick={() => setPanel("journal")}>
            <Icon name="book" size={18} />
            Journal
          </button>
        </div>
      </div>
    );

  return (
    <div className="night-overlay">
      <section className="night-panel">
        {main && (
          <>
            <button
              className="square absolute top-3 right-3"
              aria-label="Back to menu"
              onClick={() => setPanel(null)}
            >
              <Icon name="close" />
            </button>
            {panel === "guide" ? <Guide /> : <Journal />}
          </>
        )}
        {game.gamePhase === "paused" && (
          <>
            <h2>Paused</h2>
            <div className="flex flex-wrap gap-3 justify-center">
              <button className="action gold" onClick={resumeGame}>
                Resume
              </button>
              <button className="action" onClick={() => startGame()}>
                Restart
              </button>
              <button className="action" onClick={() => endGame()}>
                End hunt
              </button>
            </div>
            {!!game.upgrades.length && (
              <p className="text-amber-200">{game.upgrades.map((u) => upgrades[u][0]).join(" • ")}</p>
            )}
            <Guide />
          </>
        )}
        {game.gamePhase === "upgrade" && (
          <>
            <p className="eyebrow">Wave {game.wave} clear</p>
            <h2>Pick a power</h2>
            {game.choices.map((choice) => (
              <button key={choice} className="pick" onClick={() => chooseUpgrade(choice)}>
                <strong>{upgrades[choice][0]}</strong>
                {upgrades[choice][1]}
              </button>
            ))}
            <p>Active until the end of this hunt.</p>
          </>
        )}
        {game.gamePhase === "gameOver" && (
          <>
            <p className="eyebrow">
              {modes[game.mode]} {game.mode !== "zen" && `• Wave ${game.wave}`}
            </p>
            <h2>
              {game.outcome === "dawn"
                ? "Dawn breaks!"
                : game.outcome === "starved"
                  ? "Out of food!"
                  : "Hunt over"}
            </h2>
            <strong className="final-score">{game.score.toLocaleString()}</strong>
            <p>
              {game.previousBest > 0 && game.score > game.previousBest
                ? "New personal best!"
                : `Best: ${game.highScore.toLocaleString()}`}
            </p>
            <dl className="records">
              <div>
                <dt>Play time</dt>
                <dd>{clock(game.ticks / hunt.fps)}</dd>
              </div>
              <div>
                <dt>Catches</dt>
                <dd>{game.catches}</dd>
              </div>
              <div>
                <dt>Combo</dt>
                <dd>×{game.bestCombo}</dd>
              </div>
              <div>
                <dt>Silk haul</dt>
                <dd>{game.biggestHaul}</dd>
              </div>
            </dl>
            {game.bosses > 0 && <p>Giant bats defeated: {game.bosses}</p>}
            <button className="action gold" onClick={() => startGame()}>
              Play again
            </button>
            <button className="action" onClick={resetGame}>
              Main menu
            </button>
          </>
        )}
      </section>
    </div>
  );
}

function Mascot() {
  const skin = useGameStore((s) => s.journal.spider);
  return (
    <div className="mascot">
      <PixelSpider size={160} color={spiders[skin].accent} />
    </div>
  );
}

function Guide() {
  return (
    <>
      <h2>How to play</h2>
      <p>
        Eat bugs to stay full until dawn. Getting hit drains hunger and breaks your combo. Dodge red
        paths, web wasps and hit the giant bat with three strands.
      </p>
      <div className="guide">
        <p>
          <b>Weave</b> Click or tap a bug. Hold to swing, release to let go. Cross strands to build a
          net.
        </p>
        <p>
          <b>Pluck</b> Tap a trapped bug or press F to reel in the connected catch for double points and
          silk.
        </p>
        <p>
          <b>Zip</b> Right-click or Shift-click to dash. On touch, Zip targets a trapped bug first.
        </p>
        <p>
          <b>Move</b> WASD, arrows or joystick. Shift to run. Space or Jump twice to double jump. Esc
          pauses.
        </p>
        <p>
          <b>Combo</b> Catch again within 3 seconds. At ×10 get free silk for 5 seconds. At ×20 pull in
          the whole sky!
        </p>
      </div>
    </>
  );
}

function Journal() {
  const book = useGameStore((s) => s.journal);
  const equip = useGameStore((s) => s.equip);
  return (
    <>
      <h2>Journal</h2>
      <dl className="records">
        <div>
          <dt>Catches</dt>
          <dd>{book.catches}</dd>
        </div>
        <div>
          <dt>Combo</dt>
          <dd>×{book.streak}</dd>
        </div>
        <div>
          <dt>Haul</dt>
          <dd>{book.haul}</dd>
        </div>
        <div>
          <dt>Survival</dt>
          <dd>{clock(book.survived)}</dd>
        </div>
      </dl>
      <p className="eyebrow">
        Collection {book.seen.length}/{preyTypes.length}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {preyTypes.map((type) => (
          <span
            key={type}
            className="flex gap-1 items-center justify-center capitalize text-xs"
            style={{ color: book.seen.includes(type) ? "#ffdb79" : "#b2b6df" }}
          >
            <span className={book.seen.includes(type) ? "" : "grayscale opacity-60"}>
              <Bug type={type} size={26} />
            </span>
            {preyName(type)} · {PREY_TYPES[type].value}
          </span>
        ))}
      </div>
      <p className="eyebrow">Badges</p>
      <p>
        {book.bosses > 0 ? "★" : "☆"} Bat tamer · {book.dawns > 0 ? "★" : "☆"} Dawn survivor ·{" "}
        {book.streak >= 20 ? "★" : "☆"} Night terror
      </p>
      {(["spider", "forest"] as const).map((key) => (
        <div key={key}>
          <p className="eyebrow mb-3">{key}</p>
          <div className={`grid ${key === "spider" ? "grid-cols-3" : "grid-cols-2"} gap-2`}>
            {(key === "spider" ? spiders : forests).map((item, i) => (
              <button
                className="unlock"
                key={item.name}
                disabled={book.catches < item.need}
                aria-pressed={book[key] === i}
                onClick={() => equip(key, i)}
              >
                {key === "spider" && <PixelSpider size={52} color={spiders[i].accent} />}
                {item.name}
                <small>
                  {book.catches < item.need
                    ? `${item.need} catches`
                    : key === "spider"
                      ? spiders[i].perk
                      : book[key] === i
                        ? "Selected"
                        : "Equip"}
                </small>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p>Daily hunts always use the Moon jumper.</p>
    </>
  );
}
