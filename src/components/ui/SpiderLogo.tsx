import { useId } from "react";

// The counters and chamfers share the same one-unit grid as the bevels.
const lettering = [
  // S
  "M6 2H24V3H26V7H11V8H10V9H11V10H23V11H25V13H26V21H25V23H23V24H4V23H2V19H17V18H18V17H17V16H5V15H3V13H2V5H3V3H6Z",
  // P
  "M29 2H49V3H51V5H53V14H51V16H49V17H37V24H29Z M37 7V12H44V11H45V8H44V7Z",
  // I
  "M56 2H71V8H68V18H71V24H56V18H59V8H56Z",
  // D
  "M74 2H93V3H95V5H97V7H99V19H97V21H95V23H93V24H74Z M82 8V18H89V16H91V10H89V8Z",
  // E
  "M102 2H124V7H110V10H122V16H110V19H124V24H102Z",
  // R
  "M127 2H148V3H150V5H152V12H150V14H147V16H149V18H151V20H152V24H142V22H141V20H139V18H137V16H135V24H127Z M135 7V11H143V10H144V8H143V7Z",
].join(" ");

const glints = [
  [5, 18],
  [49, 3],
  [94, 22],
  [119, 18],
  [150, 5],
];

export function SpiderLogo() {
  const id = useId();
  const glyphs = `#${id}-glyphs`;
  return (
    <svg
      role="img"
      aria-label="Spider"
      viewBox="0 0 154 32"
      width="100%"
      height="auto"
      style={{ display: "block" }}
      shapeRendering="crispEdges"
    >
      <defs>
        <path id={`${id}-glyphs`} d={lettering} fillRule="evenodd" />
        <linearGradient id={`${id}-face`} x2="0" y2="100%">
          <stop stopColor="#fffef2" />
          <stop offset=".35" stopColor="#f4f6ff" />
          <stop offset=".5" stopColor="#e5eaff" />
          <stop offset=".5" stopColor="#d0d7ff" />
          <stop offset=".85" stopColor="#b2bcff" />
          <stop offset="1" stopColor="#9994ff" />
        </linearGradient>
        <linearGradient id={`${id}-edge`} x2="0" y2="100%">
          <stop stopColor="#fff" />
          <stop offset=".48" stopColor="#f1faff" />
          <stop offset="1" stopColor="#8a80ef" />
        </linearGradient>
        <clipPath id={`${id}-bevel`}>
          <use href={glyphs} />
        </clipPath>
        <clipPath id={`${id}-baseline`}>
          <rect y="21" width="154" height="7" />
        </clipPath>
      </defs>

      <g stroke="#09082a" strokeWidth="4" fill="#09082a">
        <use href={glyphs} y="6" />
        <use href={glyphs} y="3" />
        <use href={glyphs} />
      </g>
      <g clipPath={`url(#${id}-baseline)`}>
        <use href={glyphs} y="4" fill="#4b2a96" />
        <use href={glyphs} y="3" fill="#8954d9" />
        <use href={glyphs} y="2" fill="#ae79fa" />
      </g>
      <use href={glyphs} y="1" fill="#492c8b" />
      <use href={glyphs} fill="#817cf0" />
      <g clipPath={`url(#${id}-bevel)`}>
        <use href={glyphs} x="-1" y="-2" fill={`url(#${id}-face)`} />
        <use href={glyphs} fill="none" stroke={`url(#${id}-edge)`} strokeWidth="2" />
      </g>
      <path fill="#afa5ff" d="M4 26h9v1H4zM30 26h4v1h-4zM76 26h8v1h-8zM104 26h7v1h-7zM143 26h4v1h-4z" />
      <path fill="#c6faff" d="M8 15h1v1H8zM46 6h1v1h-1zM91 19h1v1h-1zM122 15h1v1h-1zM147 8h1v1h-1z" />
      {glints.map(([x, y]) => (
        <path
          key={x}
          fill="white"
          transform={`translate(${x} ${y})`}
          d="M0 -3H1V-1H2V0H4V1H2V2H1V4H0V2H-1V1H-3V0H-1V-1H0Z"
        />
      ))}
    </svg>
  );
}
