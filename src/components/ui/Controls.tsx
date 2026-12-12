import { useRef, type PointerEvent } from "react";
import { jumpOrDouble, move } from "@/hooks/useGameLoop";
import { GAME_CONFIG } from "@/lib/constants/gameConfig";
import { distance } from "@/lib/silk";
import { useGameStore } from "@/stores/gameStore";

function targetPrey(zip: boolean) {
  const {
    gameState: { position },
    preyList,
    zipTo,
    shootWeb,
  } = useGameStore.getState();
  const targets = preyList
    .filter((p) => !p.reeling)
    .sort((a, b) => distance(a.position, position) - distance(b.position, position));
  const target = targets.find((p) => p.isTrapped === zip) ?? targets[0];
  if (target) (zip ? zipTo : shootWeb)(target.position);
}

export default function Controls() {
  const hasTouch = useGameStore((s) => s.dimensions.touch);
  const stick = useRef<HTMLSpanElement>(null);
  const trapped = useGameStore((s) => s.preyList.filter((p) => p.isTrapped && !p.reeling).length);
  const prey = useGameStore((s) => s.preyList.length);
  const pluck = () => useGameStore.getState().pluck();
  function steer(e: PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (!el.hasPointerCapture(e.pointerId) || !stick.current) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    const max = rect.width / 3;
    const scale = Math.max(max, Math.hypot(dx, dy));
    const x = dx / scale,
      y = dy / scale;
    stick.current.style.transform = `translate(${x * max}px,${y * max}px)`;
    move(x * GAME_CONFIG.spider.runSpeed, y * GAME_CONFIG.spider.runSpeed);
  }

  if (!hasTouch)
    return (
      <div className="key-strip" data-ui>
        <span>
          <kbd>WASD</kbd> Move
        </span>
        <span>
          <kbd>Click</kbd> Web
        </span>
        <span>
          <kbd>Right click</kbd> Zip
        </span>
        <button className={trapped ? "ready" : ""} onClick={pluck}>
          <kbd>F</kbd> Pluck{trapped ? ` (${trapped})` : ""}
        </button>
      </div>
    );

  return (
    <div data-ui className="touch-pad">
      <div
        className="stick"
        role="application"
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          steer(e);
        }}
        onPointerMove={steer}
        onLostPointerCapture={() => {
          move(0, 0);
          if (stick.current) stick.current.style.transform = "";
        }}
      >
        <span ref={stick} />
      </div>
      <div className="touch-actions">
        <button onClick={jumpOrDouble}>Jump</button>
        <button className={trapped ? "ready" : ""} disabled={!trapped} onClick={pluck}>
          Pluck
        </button>
        <button disabled={!prey} onClick={() => targetPrey(true)}>
          Zip
        </button>
        <button disabled={!prey} onClick={() => targetPrey(false)}>
          Web
        </button>
      </div>
    </div>
  );
}
