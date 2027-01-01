import { describe, expect, it } from 'vitest';
import { toYandexRow, yandexStrip } from './yandexProjection';

/** Vertical position of a latitude in our grid, in tiles. */
const rowOf = (latitude: number, zoom: number) =>
    2 ** zoom * (0.5 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / (2 * Math.PI));

const CIRCUMFERENCE = 2 * Math.PI * 6378137;

describe('toYandexRow', () => {
    // Northings in EPSG:3395, computed with proj4.
    it.each([
        ['Moscow', 55.7558, 7474605.282],
        ['Istanbul', 41.0082, 4985507.468],
        ['Cape Town', -33.9, -3991551.39],
        ['the equator', 0, 0],
    ])('puts %s where EPSG:3395 does', (_, latitude, northing) => {
        const row = toYandexRow(rowOf(latitude, 16), 16);
        const meters = (0.5 - row / 2 ** 16) * CIRCUMFERENCE;
        expect(meters).toBeCloseTo(northing, 2);
    });
});

describe('yandexStrip', () => {
    it('crosses two tiles in Moscow', () => {
        const row = Math.floor(rowOf(55.7558, 16));
        const { rows, top, height } = yandexStrip(row, 16, 256);
        expect(rows).toEqual([20543, 20544]);
        expect(top).toBe(207);
        expect(height).toBeGreaterThanOrEqual(255);
    });

    it('leaves no gap and no overlap between tiles', () => {
        for (let row = 20400; row < 20500; row++) {
            const upper = yandexStrip(row, 16, 256);
            const lower = yandexStrip(row + 1, 16, 256);
            const end = upper.rows[0] * 256 + upper.top + upper.height;
            expect(lower.rows[0] * 256 + lower.top).toBe(end);
        }
    });

    it('covers the same world at zoom 0', () => {
        expect(yandexStrip(0, 0, 256).rows).toContain(0);
    });
});
