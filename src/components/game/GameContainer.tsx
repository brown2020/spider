"use client";

import { useGameStore } from "@/stores/gameStore";
import { useGameLoop, useControls } from "@/hooks/useGameLoop";
import { forests, hunt } from "@/lib/hunt";
import Environment from "./Environment";
import Spider from "./Spider";
import { PixelSpider } from "./PixelSpider";
import Prey from "./Prey";
import Webs from "./Webs";
import Particles, { ScorePopups } from "./Particles";
import PowerUps from "./PowerUps";
import Threats from "./Threats";
import HUD from "../ui/HUD";
import Menu from "../ui/Menu";
import Controls from "../ui/Controls";
import "./night.css";

export default function GameContainer() {
  useGameLoop();
  useControls();
  const dimensions = useGameStore((s) => s.dimensions);
  const game = useGameStore((s) => s.gameState);
  const forest = useGameStore((s) => s.journal.forest);
  const playing = game.gamePhase === "playing";
  const storm = game.wave === hunt.stormWave;
  const hue = forests[forest].hue + (game.combo >= 20 ? 90 : 0);
  return (
    <main
      aria-label="Spider game"
      className={`night ${playing ? "hunting" : ""}`}
      onContextMenu={(e) => {
        if (playing) e.preventDefault();
      }}
    >
      <div className="absolute inset-0" style={{ filter: hue ? `hue-rotate(${hue}deg)` : undefined }}>
        <Environment dimensions={dimensions} />
      </div>
      {storm && <div className="rain" />}
      {game.gamePhase !== "menu" && <Arena />}
      {playing ? (
        <>
          <HUD />
          <Controls />
        </>
      ) : (
        <Menu />
      )}
    </main>
  );
}

function Arena() {
  const game = useGameStore((s) => s.gameState);
  const prey = useGameStore((s) => s.preyList);
  const threats = useGameStore((s) => s.threats);
  const particles = useGameStore((s) => s.particles);
  const scorePopups = useGameStore((s) => s.scorePopups);
  const powerUps = useGameStore((s) => s.powerUps);
  const frameTime = useGameStore((s) => s.frameTime);
  const shake = game.screenShake * 0.4 * Math.sin(frameTime / 20);
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        transform: `translate(${shake * game.screenShakeDirection.x}px,${shake * game.screenShakeDirection.y}px)`,
      }}
    >
      <Webs />
      <PowerUps powerUps={powerUps} />
      <Prey preyList={prey} />
      <Particles particles={particles} />
      <ScorePopups popups={scorePopups} />
      <Threats threats={threats} />
      {game.upgrades.includes("helpers") && (
        <div
          className="absolute z-[990]"
          style={{
            left: game.position.x + 48 * Math.cos(frameTime / 360) - 14,
            top: game.position.y + 34 * Math.sin(frameTime / 360) - 10,
          }}
        >
          <PixelSpider size={28} />
        </div>
      )}
      <Spider gameState={game} />
      {game.screenFlash && (
        <div
          className="absolute inset-0 z-[1200]"
          style={{
            backgroundColor: game.screenFlash.color,
            opacity: game.screenFlash.intensity,
          }}
        />
      )}
    </div>
  );
}
