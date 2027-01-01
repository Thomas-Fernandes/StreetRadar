/**
 * coverageProbe.ts
 *
 * The arithmetic behind "is there coverage where the user clicked?".
 *
 * Coverage tiles are transparent wherever a provider has nothing, so the answer
 * is in the pixels: copy a small square around the click, and look for the
 * nearest one that is not transparent. The copying needs a browser and lives in
 * streetViewDetectionCanvas.ts; everything that can be tested without one is here.
 */

/** Below this a pixel is the faint edge of an anti-aliased line, not coverage. */
const MIN_ALPHA = 32;

export interface TileSlice {
    /** Tile coordinates. */
    x: number;
    y: number;
    /** Where the tile's top-left corner falls in the probe square. */
    left: number;
    top: number;
}

/**
 * The tiles a probe square overlaps: one, or up to four when the click is close
 * to an edge.
 *
 * `center` is in world pixels at the zoom level of the tiles.
 */
export function tilesAround(
    center: { x: number; y: number },
    radius: number,
    tileSize: number
): TileSlice[] {
    const left = center.x - radius;
    const top = center.y - radius;
    const slices: TileSlice[] = [];

    for (let y = Math.floor(top / tileSize); y * tileSize <= center.y + radius; y++) {
        for (let x = Math.floor(left / tileSize); x * tileSize <= center.x + radius; x++) {
            slices.push({ x, y, left: x * tileSize - left, top: y * tileSize - top });
        }
    }

    return slices;
}

/**
 * Offset from the centre of the probe to the nearest covered pixel, or null if
 * there is none within `radius`.
 *
 * `rgba` is the content of a square of side `2 * radius + 1`.
 */
export function nearestCoveredPixel(
    rgba: ArrayLike<number>,
    radius: number
): { x: number; y: number } | null {
    const side = 2 * radius + 1;
    let nearest: { x: number; y: number } | null = null;
    let nearestDistance = radius * radius;

    for (let y = -radius; y <= radius; y++) {
        for (let x = -radius; x <= radius; x++) {
            const distance = x * x + y * y;
            if (distance > nearestDistance || (nearest && distance === nearestDistance)) continue;

            const alpha = rgba[((y + radius) * side + (x + radius)) * 4 + 3];
            if (alpha < MIN_ALPHA) continue;

            nearest = { x, y };
            nearestDistance = distance;
        }
    }

    return nearest;
}
