import { Shovel, Tractor, Truck } from "lucide-react";

/**
 * Decorative background pattern for the equipment market (FE-8.2, plan §3.8 /
 * decision UI14): line-art equipment icons in the "Join AgriConnect" green
 * (green-600) at 75% opacity, small and sparse, placed at seeded-random positions
 * and rotations inside a repeating SVG pattern tile. The eight spots cycle three
 * Lucide icons — Tractor, Truck and Shovel. Same construction as ProducePattern.
 *
 * Purely decorative: aria-hidden, pointer-events-none and behind all content (-z-10
 * inside the page's own stacking context, so the canvas colour still shows through).
 * Plain texts on the canvas (header title/subtitle, loading-more / no-more / empty
 * messages) carry a bg-canvas mask in EquipmentPage, so icons never sit under them.
 * Light mode: green-600 (the Join button green) at 75% opacity. Dark mode keeps the
 * same canvas colour and pattern; the icons switch to the bright green-700 dark shade
 * (#4ade80 via the .dark token override) so they pop out against the dark canvas.
 */
const TILE_WIDTH = 520;
const TILE_HEIGHT = 400;
const EDGE = 30; // px kept free at the tile edge so rotated icons never clip
const MIN_GAP = 76; // px between icon centres — keeps the pattern sparse
const SPOT_COUNT = 8;

// Each tile cycles Tractor, Truck and Shovel across its eight spots.
const ICONS = [Tractor, Truck, Shovel];

// Seeded PRNG (mulberry32): the "random" layout is stable across renders and tests.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Jittered placement: icons get random positions inside the tile, at least MIN_GAP
// apart (the gap relaxes a little if an attempt is crowded), 18–26 px large and
// rotated within ±42°. Own seed 0x0e8417 keeps the layout different from ProducePattern.
function buildTileIcons() {
  const random = createRandom(0x0e8417);
  const placed = [];

  for (let index = 0; index < SPOT_COUNT; index += 1) {
    const Icon = ICONS[index % ICONS.length];
    let spot = null;
    for (let attempt = 0; attempt < 60 && !spot; attempt += 1) {
      const size = 18 + Math.round(random() * 8);
      const x = Math.round(EDGE + random() * (TILE_WIDTH - EDGE * 2));
      const y = Math.round(EDGE + random() * (TILE_HEIGHT - EDGE * 2));
      const rotate = Math.round((random() - 0.5) * 84);
      const gap = Math.max(MIN_GAP - attempt, 34);
      if (placed.every((other) => Math.hypot(other.x - x, other.y - y) >= gap)) {
        spot = { Icon, x, y, size, rotate };
      }
    }
    placed.push(spot ?? { Icon, x: EDGE, y: EDGE, size: 22, rotate: 0 });
  }

  return placed;
}

const TILE_ICONS = buildTileIcons();

export default function EquipmentPattern() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-green-600 opacity-75 dark:text-green-700"
    >
      <defs>
        <pattern id="equipment-market-pattern" width={TILE_WIDTH} height={TILE_HEIGHT} patternUnits="userSpaceOnUse">
          {TILE_ICONS.map((spot, index) => (
            // Lint's no-unused-vars misses a destructured JSX component; a member expression
            // (spot.Icon, like ProducePattern) is seen by it.
            <spot.Icon
              key={index}
              x={spot.x - spot.size / 2}
              y={spot.y - spot.size / 2}
              width={spot.size}
              height={spot.size}
              strokeWidth={1.75}
              transform={`rotate(${spot.rotate} ${spot.x} ${spot.y})`}
            />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#equipment-market-pattern)" />
    </svg>
  );
}
