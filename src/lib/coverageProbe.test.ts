import { describe, expect, it } from 'vitest';
import { nearestCoveredPixel, tilesAround } from './coverageProbe';

/** A transparent probe square with the given pixels (relative to its centre) painted. */
function probe(radius: number, painted: { x: number; y: number; alpha?: number }[] = []) {
    const side = 2 * radius + 1;
    const rgba = new Uint8ClampedArray(side * side * 4);
    for (const { x, y, alpha = 255 } of painted) {
        rgba[((y + radius) * side + (x + radius)) * 4 + 3] = alpha;
    }
    return rgba;
}

describe('nearestCoveredPixel', () => {
    it('finds nothing in an empty tile', () => {
        // What Google and Bing serve over open sea: a real image, fully transparent.
        expect(nearestCoveredPixel(probe(10), 10)).toBeNull();
    });

    it('finds coverage exactly under the click', () => {
        expect(nearestCoveredPixel(probe(10, [{ x: 0, y: 0 }]), 10)).toEqual({ x: 0, y: 0 });
    });

    it('returns the nearest of several pixels', () => {
        const rgba = probe(10, [
            { x: -7, y: 0 },
            { x: 2, y: 3 },
            { x: 0, y: 9 },
        ]);
        expect(nearestCoveredPixel(rgba, 10)).toEqual({ x: 2, y: 3 });
    });

    it('measures a circle, so the corners of the square do not count', () => {
        expect(nearestCoveredPixel(probe(10, [{ x: 10, y: 0 }]), 10)).toEqual({ x: 10, y: 0 });
        expect(nearestCoveredPixel(probe(10, [{ x: 9, y: 9 }]), 10)).toBeNull();
    });

    it('ignores the faint edge of an anti-aliased line', () => {
        expect(nearestCoveredPixel(probe(10, [{ x: 1, y: 1, alpha: 10 }]), 10)).toBeNull();
    });
});

describe('tilesAround', () => {
    it('needs one tile in the middle of it', () => {
        expect(tilesAround({ x: 256 * 5 + 128, y: 256 * 3 + 100 }, 10, 256)).toEqual([
            { x: 5, y: 3, left: -118, top: -90 },
        ]);
    });

    it('needs the neighbour when the click is next to an edge', () => {
        const tiles = tilesAround({ x: 256 * 5 + 2, y: 256 * 3 + 100 }, 10, 256);
        expect(tiles.map(({ x, y }) => [x, y])).toEqual([
            [4, 3],
            [5, 3],
        ]);
        // Tile 5 starts 8 pixels into the probe, right after the last pixels of tile 4.
        expect(tiles.map(({ left }) => left)).toEqual([-248, 8]);
    });

    it('needs four at a corner', () => {
        expect(tilesAround({ x: 512, y: 512 }, 10, 256)).toHaveLength(4);
    });

    it('works west of the antimeridian, where world pixels are negative', () => {
        expect(tilesAround({ x: -128, y: 100 }, 10, 256).map(({ x }) => x)).toEqual([-1]);
    });
});
