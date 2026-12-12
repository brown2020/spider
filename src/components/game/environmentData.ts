// Generate the same lights on the server and client, independently of game RNG.
function lights(count: number, sky: boolean) {
  let seed = sky ? 42 : 99;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  return Array.from({ length: count }, (_, id) => {
    // Keep fireflies near the tree trunks and away from the menu.
    const edge = 3 + random() * 30;
    const x = sky ? 12 + random() * 76 : id % 2 ? edge : 100 - edge;
    const y = sky ? 3 + random() * 36 : 37 + random() * 54;
    return {
      id,
      style: {
        left: `${x}%`,
        top: `${y}%`,
        fontSize: `${(sky ? 1 : 1.5) + random() * 2}px`,
        animationDelay: `${-random() * 14}s`,
        animationDuration: `${(sky ? 3 : 8) + random() * 6}s`,
      },
    };
  });
}

export const stars = lights(24, true);
export const fireflies = lights(28, false);
