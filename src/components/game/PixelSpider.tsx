'use client';

import { memo } from "react";
import { SpiderLeg } from "./SpiderLeg";
import styles from "./PixelSpider.module.css";

interface PixelSpiderProps {
  size: number;
  color?: string;
  eyeX?: number;
  eyeY?: number;
  moving?: boolean;
  paused?: boolean;
}

const Legs = memo(function Legs() {
  return (
    <>
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? "translate(64 0) scale(-1 1)" : undefined}>
          {[0, 1, 2, 3].map((index) => (
            <SpiderLeg key={index} index={index} right={right} />
          ))}
        </g>
      ))}
    </>
  );
});

const Fur = memo(function Fur() {
  return (
    <>
      {/* Silhouette, rim light and indigo undercoat */}
      <path fill="#080821" d="M22 3H26V1H30V2H32V1H34V0H38V3H42V4H46V7H49V10H51V14H53V17H54V19H53V22H55V24H54V27H52V30H50V33H47V35H44V37H39V39H25V37H20V35H17V33H14V30H12V27H10V24H9V22H11V19H10V17H11V14H13V10H15V7H18V4H22Z" />
      <path fill="currentColor" d="M22 5H28V3H30V4H33V3H35V2H36V5H42V6H45V8H47V11H49V14H51V18H52V20H50V24H53V25H51V28H49V31H46V33H43V35H38V36H26V35H21V33H18V31H15V28H13V25H11V24H14V20H12V17H13V14H15V11H17V8H19V6H22Z" />
      <path fill="#52528e" d="M23 6H28V5H31V6H33V5H35V6H40V7H43V9H46V12H48V15H50V19H51V22H50V25H51V28H49V31H46V33H43V35H38V37H26V35H21V33H18V31H15V28H13V25H14V22H13V19H14V15H16V12H18V10H20V8H23Z" />
      <path fill="#2a2c58" d="M23 9H26V8H31V9H34V8H40V10H44V12H46V14H48V17H49V23H50V27H48V30H45V32H42V34H37V36H27V34H22V32H19V30H16V27H14V23H15V17H16V14H18V12H21V11H23Z" />
      <path fill="#151735" d="M20 13H25V12H28V13H30V15H34V13H36V12H39V13H44V16H46V19H48V23H49V28H47V30H44V32H41V34H37V35H27V34H23V32H20V30H17V28H15V23H16V19H18V16H20Z" />

      {/* Broken highlights follow the tufts across the crown */}
      <path fill="currentColor" d="M21 8H24V7H28V8H26V9H23V10H21ZM29 8H31V9H29ZM36 9H40V10H36ZM16 14H18V16H16ZM46 14H48V16H46Z" />
      <path fill="#f4faff" d="M22 5H26V6H22ZM18 9H20V10H18ZM14 15H15V17H14ZM35 2H36V4H35Z" />
      <path fill="#8d84d1" d="M13 25H15V27H13ZM49 25H51V27H49ZM16 29H17V30H16ZM47 29H48V30H47Z" />

      {/* Blush and little fangs */}
      <path fill="#fc7d96" d="M17 27H22V29H17ZM42 27H47V29H42Z" />
      <path fill="#ffc0bc" d="M18 27H20V28H18ZM44 27H46V28H44Z" />
      <path fill="#07081c" d="M28 28H30V29H34V28H36V31H34V32H30V31H28Z" />
      <path fill="#eef1ff" d="M28 29H30V32H29V31H28ZM34 29H36V31H35V32H34Z" />
      <path fill="#ff89a1" d="M31 31H33V32H31Z" />

      {/* A pair of fluffy palps tucked under the chin */}
      <path fill="#090a25" d="M23 33H28V34H30V39H29V40H23V39H21V35H23ZM36 33H41V35H43V39H41V40H35V39H34V34H36Z" />
      <path fill="#383665" d="M23 35H28V38H27V39H24V38H23ZM36 35H41V38H40V39H37V38H36Z" />
      <path fill="currentColor" d="M24 34H27V35H24V36H23V35H24ZM37 34H40V35H37V36H36V35H37Z" />
    </>
  );
});

function Eye({ x, eyeX, eyeY }: { x: number; eyeX: number; eyeY: number }) {
  return (
    <g transform={`translate(${x} 13)`}>
      <path fill="#070821" d="M3 -1H10V0H13V2H14V4H15V11H14V13H12V15H9V16H4V15H1V13H-1V10H-2V4H-1V2H0V1H3Z" />
      <path fill="#c6dafa" d="M4 0H9V1H11V2H13V4H14V10H13V12H12V13H10V14H4V13H2V12H1V10H0V4H1V2H2V1H4Z" />
      <path fill="#fff" d="M4 0H9V1H11V2H13V4H14V9H13V11H11V12H9V13H5V12H3V11H1V9H0V4H1V2H2V1H4Z" />
      <g transform={`translate(${eyeX} ${eyeY})`}>
        <path fill="#0c1031" d="M5 2H10V3H11V4H12V10H11V11H10V12H5V11H4V10H3V4H4V3H5Z" />
        <path fill="#424889" d="M4 8H5V9H7V10H10V9H11V11H10V12H5V11H4Z" />
        <path fill="currentColor" d="M6 10H9V11H6Z" />
        <path fill="#fff" d="M5 3H8V6H5ZM9 7H11V9H9Z" />
      </g>
    </g>
  );
}

export const PixelSpider = memo(function PixelSpider({
  size,
  color = "#bbabff",
  eyeX = 0,
  eyeY = 0,
  moving = false,
  paused = false,
}: PixelSpiderProps) {
  return (
    <svg
      aria-hidden="true"
      className={`${styles.sprite} ${moving ? styles.running : ""} ${paused ? styles.paused : ""}`}
      viewBox="0 0 64 42"
      width={size}
      height={size * 42 / 64}
      color={color}
      shapeRendering="crispEdges"
    >
      <Legs />
      <Fur />
      <g className={styles.eyes}>
        <Eye x={17} eyeX={eyeX} eyeY={eyeY} />
        <Eye x={33} eyeX={eyeX - 1} eyeY={eyeY} />
      </g>
    </svg>
  );
});
