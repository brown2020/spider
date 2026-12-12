'use client';

import { memo } from "react";
import styles from "./PixelSpider.module.css";

// Coordinates on the left half of the sprite. Each lower leg rotates
// independently around its knee, inside the hip's moving coordinate space.
const joints = [
  { x: 11, y: 8, reach: 10 },
  { x: 6, y: 17, reach: 12 },
  { x: 8, y: 26, reach: 10 },
  { x: 14, y: 33, reach: 8 },
];

export const SpiderLeg = memo(function SpiderLeg({ index, right }: { index: number; right: boolean }) {
  const { x, y, reach } = joints[index];
  const alternating = (index % 2 === 0) !== right;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        className={`${styles.hip} ${alternating ? styles.alternate : ""}`}
        style={{ transformOrigin: `${reach}px 5px` }}
      >
        <path fill="#080821" d="M-2 -2H3V-1H5V1H8V2H11V3H13V7H8V6H5V5H3V4H-2Z" />
        <path fill="#363764" d="M0 -1H3V0H5V2H8V3H11V4H12V5H8V4H5V3H3V2H0Z" />
        <path fill="currentColor" d="M0 -1H3V0H5V2H8V3H5V2H3V1H0Z" />
        <g className={styles.knee}>
          <path fill="#080821" d="M-2 -2H2V3H0V6H-2V9H-5V8H-6V4H-5V2H-4V0H-2Z" />
          <path fill="#484680" d="M-2 -1H1V2H-1V4H-3V7H-5V4H-4V2H-3V1H-2Z" />
          <path fill="currentColor" d="M-2 -1H2V1H-2V2H-3V4H-4V2H-3V1H-2ZM-5 5H-4V7H-5Z" />
          <path fill="#f5faff" d="M-2 -1H0V0H-2Z" />
        </g>
      </g>
    </g>
  );
});
