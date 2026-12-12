"use client";

import { memo, useEffect, useRef } from "react";
import { useGameStore } from "@/stores/gameStore";
import { fireflies, stars } from "./environmentData";
import Landmarks from "./Landmarks";
import styles from "./Environment.module.css";

interface EnvironmentProps {
  dimensions: { width: number; height: number };
}

const Environment = memo(function Environment({ dimensions }: EnvironmentProps) {
  const scene = useRef<HTMLDivElement>(null);
  const menu = useGameStore((state) => state.gameState.gamePhase === "menu");
  const forest = useGameStore(s => s.journal.forest);
  const { width, height } = dimensions;

  // Move the painted layers without re-rendering the scene on every game tick.
  useEffect(() => {
    const root = scene.current;
    if (!root || !width || !height) return;

    const pan = ({ x, y }: { x: number; y: number }) => {
      root.style.setProperty("--pan-x", `${Math.max(-1, Math.min(1, 1 - 2 * x / width))}%`);
      root.style.setProperty("--pan-y", `${Math.max(-1, Math.min(1, 1 - 2 * y / height))}%`);
    };

    if (menu) {
      pan({ x: width / 2, y: height / 2 });
      const follow = (event: PointerEvent) => pan({ x: event.clientX, y: event.clientY });
      window.addEventListener("pointermove", follow);
      return () => window.removeEventListener("pointermove", follow);
    }

    return useGameStore.subscribe((state) => state.gameState.position, pan, {
      fireImmediately: true,
    });
  }, [width, height, menu]);

  return (
    <div ref={scene} aria-hidden="true" className={styles.scene} data-menu={menu}>
      {stars.map(({ id, style }) => <i key={id} className={styles.star} style={style} />)}
      <div className={styles.moon} />
      <div className={styles.peaks} />
      <Landmarks forest={forest} />
      <div className={styles.mist} />
      <div className={styles.pines} />
      <div className={styles.boughs} />
      <div className={styles.moss} />
      {fireflies.map(({ id, style }) => <i key={id} className={styles.firefly} style={style} />)}
    </div>
  );
});

export default Environment;
