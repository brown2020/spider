"use client";

import { useEffect } from "react";
import { GAME_CONFIG } from "@/lib/constants/gameConfig";
import { hunt } from "@/lib/hunt";
import { axesFromKeys, isShiftHeld } from "@/lib/inputAxes";
import { playSound } from "@/lib/utils/sound";
import { useGameStore } from "@/stores/gameStore";

const store = useGameStore.getState;
const frameMs = 1000 / hunt.fps;
const melody = [0, 7, 12, 15, 10, 7, 3, 7, -5, 2, 7, 10, 14, 10, 7, 2];

export function useGameLoop() {
  const phase = useGameStore((s) => s.gameState.gamePhase);

  useEffect(() => {
    const media = matchMedia("(any-pointer: coarse)");
    const resize = () =>
      store().setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
        touch: navigator.maxTouchPoints > 0 || media.matches,
      });
    resize();
    media.addEventListener("change", resize);
    window.addEventListener("resize", resize);
    return () => {
      media.removeEventListener("change", resize);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    let last = performance.now();
    let elapsed = 0;
    let frame: number;
    const run = (time: number) => {
      elapsed += Math.min(time - last, hunt.maxCatchUpSteps * frameMs);
      last = time;
      while (elapsed >= frameMs) {
        const { ticks, combo } = store().gameState;
        store().tick();
        if (store().gameState.gamePhase !== "playing") return;
        const beat = hunt.fps / 4;
        if (ticks !== store().gameState.ticks && ticks % beat === 0) {
          const step = ticks / beat;
          const stride = combo >= 5 ? 1 : combo >= 2 ? 2 : 4;
          if (step % stride === 0)
            playSound("music", { pitchMultiplier: 2 ** (melody[step % melody.length] / 12) });
        }
        elapsed -= frameMs;
      }
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    const pause = () => store().pauseGame();
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", pause);
    };
  }, [phase]);
}

export function jumpOrDouble() {
  const { gameState, jump, doubleJump } = store();
  if (gameState.isJumping) doubleJump();
  else jump();
}

export function move(x: number, y: number) {
  const { setCrawling, setDirection, setInputAxes } = store();
  setInputAxes({ x, y });
  setCrawling(!!(x || y));
  if (x || y)
    setDirection(Math.abs(x) >= Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up");
}

export function useControls() {
  const phase = useGameStore((s) => s.gameState.gamePhase);
  useEffect(() => {
    if (phase !== "playing" && phase !== "paused") return;
    const keys = new Set<string>();
    let hold: number | undefined;
    const steer = () => {
      const speed = isShiftHeld(keys) ? GAME_CONFIG.spider.runSpeed : GAME_CONFIG.spider.baseSpeed;
      const axes = axesFromKeys(keys, speed);
      move(axes.x, axes.y);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.repeat) {
        if (phase === "playing") store().pauseGame();
        else store().resumeGame();
        return;
      }
      if (phase !== "playing" || e.repeat || e.metaKey || e.ctrlKey) return;
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (e.key === " ") {
        e.preventDefault();
        jumpOrDouble();
      } else if (e.code === "KeyF") store().pluck();
      else {
        keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        steer();
      }
    };
    const keyUp = (e: KeyboardEvent) => {
      if (keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)) steer();
    };
    const aim = (e: PointerEvent) => {
      if (phase === "playing" && e.pointerType !== "touch")
        store().setMousePosition({ x: e.clientX, y: e.clientY });
    };
    const release = () => {
      window.clearTimeout(hold);
      if (store().gameState.swing) store().swing(null);
    };
    const press = (e: PointerEvent) => {
      if (
        phase !== "playing" ||
        !(e.target instanceof Element) ||
        e.target.closest("button, [data-ui], a")
      )
        return;
      const target = { x: e.clientX, y: e.clientY };
      release();
      if (e.button === 2 || e.shiftKey) return store().zipTo(target);
      if (e.button !== 0) return;
      const before = store().webs;
      store().shootWeb(target);
      const strand = store().webs.at(-1);
      if (strand && !before.includes(strand)) {
        hold = window.setTimeout(() => {
          if (store().webs.includes(strand)) store().swing(target);
        }, hunt.swingHoldMs);
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("pointermove", aim);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      release();
      move(0, 0);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("pointermove", aim);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [phase]);
}
