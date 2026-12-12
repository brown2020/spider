'use client';

import { memo, useMemo } from "react";
import { GameState } from "@/lib/types/game";
import { GAME_CONFIG } from "@/lib/constants/gameConfig";
import { useGameStore } from "@/stores/gameStore";
import { SpiderVisual } from "./SpiderVisual";

interface SpiderProps {
  gameState: GameState;
}

const Spider = memo(function Spider({ gameState }: SpiderProps) {
  const mousePosition = useGameStore((state) => state.mousePosition);
  const preyList = useGameStore((state) => state.preyList);
  const height = useGameStore((state) => state.dimensions.height);

  const rotation = useMemo(() => {
    if (!gameState.isJumping && !gameState.isZipping) return 0;
    const rotationFromVelocity = gameState.velocity.x * 2;
    const maxRotation = 25;
    return Math.max(-maxRotation, Math.min(maxRotation, rotationFromVelocity));
  }, [gameState.isJumping, gameState.isZipping, gameState.velocity.x]);

  const scale = useMemo(() => {
    if (gameState.isJumping) {
      const speed = Math.abs(gameState.velocity.y);
      return { x: 1 - speed * 0.005, y: 1 + speed * 0.01 };
    }
    if (gameState.isZipping) {
      const speed = Math.hypot(gameState.velocity.x, gameState.velocity.y);
      const stretchFactor = 1 + speed * 0.02;
      return { x: stretchFactor, y: 1 / stretchFactor };
    }
    return { x: 1, y: 1 };
  }, [gameState.isJumping, gameState.isZipping, gameState.velocity]);

  const groundY = height - GAME_CONFIG.physics.groundHeight;
  const shadowDistance = Math.max(0, groundY - gameState.position.y) / 300;

  const eyeDirection = useMemo(() => {
    let targetX = mousePosition.x;
    let targetY = mousePosition.y;
    if (preyList.length > 0) {
      let nearestDist = Infinity;
      for (const prey of preyList) {
        const dist = Math.hypot(
          prey.position.x - gameState.position.x,
          prey.position.y - gameState.position.y
        );
        if (dist < nearestDist && dist < 200) {
          nearestDist = dist;
          targetX = prey.position.x;
          targetY = prey.position.y;
        }
      }
    }
    const dx = targetX - gameState.position.x;
    const dy = targetY - gameState.position.y;
    const angle = Math.atan2(dy, dx);
    // Snap the gaze to the pixel grid, leaving a white rim around the pupils.
    return { x: Math.round(Math.cos(angle)), y: Math.round(Math.sin(angle)) };
  }, [mousePosition.x, mousePosition.y, preyList, gameState.position.x, gameState.position.y]);

  const activePowerUpTypes = useMemo(
    () => gameState.activePowerUps.map((p) => p.type),
    [gameState.activePowerUps]
  );

  const isMoving =
    gameState.isCrawling ||
    gameState.isZipping ||
    Math.abs(gameState.velocity.x) > 1 ||
    Math.abs(gameState.velocity.y) > 1;

  return (
    <SpiderVisual
      gameState={gameState}
      rotation={rotation}
      scale={scale}
      shadowOpacity={Math.max(0.05, 0.25 * (1 - shadowDistance))}
      shadowScale={Math.max(0.4, 1 - shadowDistance * 0.6)}
      eyeDirection={eyeDirection}
      activePowerUpTypes={activePowerUpTypes}
      isMoving={isMoving}
    />
  );
});

export default Spider;
