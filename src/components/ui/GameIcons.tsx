import { useState } from "react";
import { playSound, soundManager } from "@/lib/utils/sound";

const paths = {
  sound:
    "M1 6h3V5h1V4h1V3h1V2h2v12H7v-1H6v-1H5v-1H4v-1H1zM10 6h2v4h-2zM12 3h2v2h-2zM14 5h2v6h-2zM12 11h2v2h-2z",
  muted:
    "M1 6h3V5h1V4h1V3h1V2h2v12H7v-1H6v-1H5v-1H4v-1H1zM10 5h2v2h-2zM14 5h2v2h-2zM12 7h2v2h-2zM10 9h2v2h-2zM14 9h2v2h-2z",
  book: "M1 2h5v1h1v1h2V3h1V2h5v12h-5v1H6v-1H1zM3 4v8h3v1h1V5H6V4zM13 4h-3v1H9v8h1v-1h3z",
  help: "M4 1h8v1h2v5h-2v1h-2v2H6V7h2V6h2V4H6v2H2V2h2zM6 12h4v3H6z",
  play: "M3 1h2v1h2v2h3v2h3v1h2v2h-2v1h-3v2H7v2H5v1H3z",
  pause: "M2 2h4v12H2zM10 2h4v12h-4z",
  right: "M4 1h3v2h2v2h2v2h2v2h-2v2H9v2H7v2H4v-3h2v-2h2V6H6V4H4z",
  trophy: "M4 1h8v1h4v5h-2v2h-3v1H9v3h3v2H4v-2h3v-3H5V9H2V7H0V2h4zM2 4v2h1v1h1V4zm10 0v3h1V6h1V4z",
  full: "M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM9 13h4V9h2v6H9z",
  close: "M1 3L3 1L8 6L13 1L15 3L10 8L15 13L13 15L8 10L3 15L1 13L6 8Z",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d={paths[name]} fillRule="evenodd" />
    </svg>
  );
}

export function SoundButton() {
  const [on, setOn] = useState(() => soundManager.isEnabled());
  return (
    <button
      className="square"
      aria-label={on ? "Mute sound" : "Enable sound"}
      onClick={(e) => {
        e.currentTarget.blur();
        setOn(soundManager.toggle());
        playSound("menuClick");
      }}
    >
      <Icon name={on ? "sound" : "muted"} size={21} />
    </button>
  );
}
