'use client';

import { memo } from "react";
import { GameState, PowerUpType } from "@/lib/types/game";
import { GAME_CONFIG, POWER_UP_CONFIG } from "@/lib/constants/gameConfig";
import { PixelSpider } from "./PixelSpider";

const spriteSize = GAME_CONFIG.spider.spriteSize * GAME_CONFIG.spider.scale;

interface SpiderVisualProps {
  gameState: GameState;
  rotation: number;
  scale: { x: number; y: number };
  shadowOpacity: number;
  shadowScale: number;
  eyeDirection: { x: number; y: number };
  activePowerUpTypes: PowerUpType[];
  isMoving: boolean;
}

export const SpiderVisual = memo(function SpiderVisual({
  gameState,
  rotation,
  scale,
  shadowOpacity,
  shadowScale,
  eyeDirection,
  activePowerUpTypes,
  isMoving,
}: SpiderVisualProps) {
  const { position, velocity, isZipping, accent, combo } = gameState;
  const size = spriteSize;
  const pose = `translate(-50%, -50%) scale(${scale.x}, ${scale.y}) rotate(${rotation}deg)`;
  const glow = [
    isZipping && "drop-shadow(0 0 8px #64c8ff)",
    combo >= 5 && `drop-shadow(0 0 7px ${accent})`,
  ].filter(Boolean).join(" ");

  return (
    <>
      {/* Power-up auras */}
      {activePowerUpTypes.map((type, i) => {
        const config = POWER_UP_CONFIG[type];
        return (
          <div
            key={type}
            className="absolute rounded-full pointer-events-none power-up-aura"
            style={{
              left: gameState.position.x,
              top: gameState.position.y,
              width: size * (1.8 + i * 0.3),
              height: size * (1.8 + i * 0.3),
              transform: 'translate(-50%, -50%)',
              background: `radial-gradient(circle, ${config.color}40 0%, ${config.color}20 50%, transparent 70%)`,
              border: `2px solid ${config.color}60`,
              animationDelay: `${i * 0.2}s`,
              zIndex: 999,
            }}
          />
        );
      })}

      {/* Glow effect when zipping */}
      {isZipping && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            left: gameState.position.x,
            top: gameState.position.y,
            width: size * 1.5,
            height: size * 1.5,
            transform: 'translate(-50%, -50%)',
            background: 'radial-gradient(circle, rgba(100, 200, 255, 0.4) 0%, transparent 70%)',
            filter: 'blur(8px)',
            zIndex: 1000,
          }}
        />
      )}

      <div
        className="absolute pointer-events-none"
        style={{
          left: position.x,
          top: position.y,
          width: spriteSize,
          transform: pose,
          filter: glow || undefined,
          zIndex: 1001,
        }}
      >
        <PixelSpider
          size={spriteSize}
          color={accent}
          eyeX={eyeDirection.x}
          eyeY={eyeDirection.y}
          moving={isMoving}
          paused={gameState.gamePhase !== "playing"}
        />
      </div>

      {/* Shadow */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          left: gameState.position.x,
          bottom: GAME_CONFIG.physics.groundHeight - 32,
          width: size * 0.8 * shadowScale,
          height: size * 0.2 * shadowScale,
          transform: 'translateX(-50%)',
          background: 'radial-gradient(ellipse, rgba(0, 0, 0, 0.5) 0%, transparent 70%)',
          opacity: shadowOpacity,
          filter: 'blur(4px)',
          zIndex: 999,
        }}
      />

      {/* Motion blur trail when moving fast */}
      {(isZipping || Math.abs(velocity.x) > 10) &&
        [0.3, 0.5, 0.7].map((offset, i) => (
          <div
            key={offset}
            className="absolute pointer-events-none"
            style={{
              left: position.x - velocity.x * offset,
              top: position.y - velocity.y * offset,
              width: spriteSize,
              transform: `${pose} scale(${1 - offset * 0.3})`,
              opacity: 0.2 - offset * 0.15,
              zIndex: 1000 - i,
            }}
          >
            <PixelSpider size={spriteSize} color={accent} paused />
          </div>
        ))}
    </>
  );

});
