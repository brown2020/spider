import { memo } from "react";

/** Silhouettes between the two forest layers. Draw in a low-resolution grid. */
const Landmarks = memo(function Landmarks({ forest }: { forest: number }) {
  if (!forest) return null;
  return (
    <svg
      className="absolute w-full bottom-0 h-[65%]"
      viewBox="0 0 480 160"
      preserveAspectRatio="xMidYMax slice"
      fill="#121334"
      shapeRendering="crispEdges"
    >
      {forest === 1 && (
        <g stroke="#161740" strokeWidth={3} fill="#888ae04d">
          <path d="M-5 160V76L60 39L128 76V160M352 160V76L420 39L485 76V160" />
          <path d="M0 76H480M15 76L60 39L105 76M375 76L420 39L465 76M60 39V159M420 39V159" />
          <path d="M120 160V83Q120 4 240 4T360 83V160Z" />
          <path
            d="M165 160V83Q165 4 240 4T315 83V160M203 160V83Q203 4 240 4T277 83V160M240 4V160M0 99H480M130 44H350"
            fill="none"
          />
          {Array.from({ length: 21 }, (_, i) => (
            <path key={i} d={`M${i * 24} 76v84`} />
          ))}
        </g>
      )}
      {forest === 2 &&
        Array.from({ length: 23 }, (_, i) => {
          const height = 45 + ((i * 47) % 93);
          return (
            <g key={i} transform={`translate(${i * 21} ${160 - height})`}>
              <path
                d={`M0 ${height}V0H4V-5H11V-13H12V0H20V${height}Z`}
                fill={i % 2 ? "#282657" : "#16143f"}
              />
              <path d="M3 2H17V4H3Z" fill={i % 2 ? "#ff6dfc" : "#77feff"} />
              {Array.from({ length: 10 }, (_, j) => (
                <rect
                  key={j}
                  x={3 + ((j * 7) % 13)}
                  y={8 + j * 6}
                  width={i % 3 ? 2 : 5}
                  height={3}
                  fill={j % 3 ? "#a182ec" : "#ffc587"}
                />
              ))}
            </g>
          );
        })}
      {forest === 3 && (
        <>
          <path d="M100 160V52H94L110 15L126 52H120V67L147 43L182 74V160ZM320 160V90H311L328 52L345 90H337V160" />
          <path d="M107 49h6v10h-6zM143 67h5v13h-5zM326 86h4v8h-4z" fill="#f7c578" />
          <path d="M0 90Q80 58 220 109T480 70V160H0Z" />
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              transform={`translate(${i * 15} ${80 + 32 * Math.sin(i / 10) ** 2}) rotate(${((i * 5) % 17) - 8})`}
              d={i % 3 ? "M0 20V-6H2V-9H9V-6H11V20Z" : "M0 20V-7H-5V-11H0V-16H4V-11H9V-7H4V20Z"}
            />
          ))}
        </>
      )}
    </svg>
  );
});

export default Landmarks;
