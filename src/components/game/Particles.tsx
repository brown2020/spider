"use client";

import { memo } from "react";
import { Particle, ScorePopup } from "@/lib/types/game";
import { useGameStore } from "@/stores/gameStore";
import { GAME_CONFIG } from "@/lib/constants/gameConfig";

interface ParticlesProps {
  particles: Particle[];
}

const Particles = memo(function Particles({ particles }: ParticlesProps) {
  const frameTime = useGameStore((state) => state.frameTime);

  return (
    <>
      {particles.map((particle) => {
        const age = frameTime - particle.createdAt;
        const progress = age / particle.lifetime;
        const opacity = Math.max(0, 1 - progress);

        // Enhanced scale based on particle type
        let scale = 1;
        let blur = 0;
        let shape: "circle" | "star" | "diamond" = "circle";
        let extraGlow = false;

        switch (particle.type) {
          case "catch":
            scale = 1 + progress * 0.8;
            blur = progress * 2;
            extraGlow = true;
            break;
          case "combo":
            scale = 1 + Math.sin(progress * Math.PI) * 0.5;
            shape = "star";
            extraGlow = true;
            break;
          case "sparkle":
            scale = (1 - progress) * 1.8;
            shape = "diamond";
            extraGlow = true;
            break;
          case "web":
            scale = 1 - progress * 0.3;
            blur = 1;
            break;
          case "trail":
            scale = 1 - progress * 0.5;
            blur = progress * 3;
            break;
          case "confetti":
            scale = 1 - progress * 0.3;
            break;
          case "ring":
            scale = 1 + progress * 3;
            break;
          case "anticipation":
            scale = 1 + Math.sin(progress * Math.PI * 4) * 0.3;
            extraGlow = true;
            break;
        }

        // Render ring particles (expanding circles)
        if (particle.type === "ring") {
          return (
            <div
              key={particle.id}
              className="absolute rounded-full pointer-events-none"
              style={{
                left: particle.position.x,
                top: particle.position.y,
                width: particle.size * scale,
                height: particle.size * scale,
                transform: "translate(-50%, -50%)",
                border: `2px solid ${particle.color}`,
                opacity: opacity * 0.7,
                boxShadow: `0 0 ${particle.size * 0.5}px ${particle.color}`,
                zIndex: 845,
              }}
            />
          );
        }

        // Render confetti particles (tumbling rectangles)
        if (particle.type === "confetti") {
          const rotation = particle.rotation ?? 0;
          return (
            <div
              key={particle.id}
              className="absolute pointer-events-none"
              style={{
                left: particle.position.x,
                top: particle.position.y,
                width: particle.size * 0.4,
                height: particle.size,
                transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
                backgroundColor: particle.color,
                opacity,
                borderRadius: "2px",
                boxShadow: `0 0 ${particle.size * 0.5}px ${particle.color}`,
                zIndex: 855,
              }}
            />
          );
        }

        // Star shape for combo particles
        if (shape === "star") {
          return (
            <svg
              key={particle.id}
              className="absolute pointer-events-none"
              style={{
                left: particle.position.x,
                top: particle.position.y,
                width: particle.size * scale * 2,
                height: particle.size * scale * 2,
                transform: `translate(-50%, -50%) rotate(${progress * 360}deg)`,
                opacity,
                filter: `blur(${blur}px) drop-shadow(0 0 ${particle.size}px ${particle.color})`,
                zIndex: 850,
              }}
              viewBox="0 0 24 24"
            >
              <path
                d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                fill={particle.color}
              />
            </svg>
          );
        }

        // Diamond shape for sparkle particles
        if (shape === "diamond") {
          return (
            <div
              key={particle.id}
              className="absolute pointer-events-none"
              style={{
                left: particle.position.x,
                top: particle.position.y,
                width: particle.size * scale,
                height: particle.size * scale,
                transform: `translate(-50%, -50%) rotate(45deg)`,
                backgroundColor: particle.color,
                opacity,
                boxShadow: `0 0 ${particle.size * 3}px ${particle.color}, 0 0 ${
                  particle.size * 6
                }px ${particle.color}`,
                filter: `blur(${blur}px)`,
                zIndex: 850,
              }}
            />
          );
        }

        // Default circle
        return (
          <div
            key={particle.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: particle.position.x,
              top: particle.position.y,
              width: particle.size * scale,
              height: particle.size * scale,
              transform: `translate(-50%, -50%)`,
              backgroundColor: particle.color,
              opacity,
              boxShadow: extraGlow
                ? `0 0 ${particle.size * 2}px ${particle.color}, 0 0 ${
                    particle.size * 4
                  }px ${particle.color}`
                : particle.type === "web"
                ? `0 0 ${particle.size}px rgba(200, 220, 255, 0.5)`
                : "none",
              filter: `blur(${blur}px)`,
              zIndex: 850,
            }}
          />
        );
      })}
    </>
  );
});

interface ScorePopupsProps {
  popups: ScorePopup[];
}

export const ScorePopups = memo(function ScorePopups({
  popups,
}: ScorePopupsProps) {
  const frameTime = useGameStore((state) => state.frameTime);
  const width = useGameStore((state) => state.dimensions.width);

  return (
    <>
      {popups.map((popup) => {
        const age = frameTime - popup.createdAt;
        const progress = age / GAME_CONFIG.effects.scorePopupDuration;
        const direction = popup.position.y < 200 ? 1 : -1;
        const y = popup.position.y + direction * (66 + progress * 70);

        return (
          <div
            key={popup.id}
            className="absolute pointer-events-none font-black text-xl"
            style={{
              left: Math.max(58, Math.min(width - 58, popup.position.x)),
              top: y,
              transform: "translate(-50%, -50%)",
              opacity: 1 - progress * progress,
              color: popup.combo ? "#ffe072" : "#fff",
              textShadow: "0 2px 1px #0d0d2b, 0 0 5px #0d0d2b",
              zIndex: 1100,
            }}
          >
            +{popup.value.toLocaleString()}
          </div>
        );
      })}
    </>
  );
});

export default Particles;
