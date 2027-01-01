/**
 * yandexProjection.ts
 *
 * Where a tile of our map falls in Yandex's tile grid.
 *
 * Yandex projects the Earth as an ellipsoid (EPSG:3395), everyone else as a
 * sphere (EPSG:3857). Columns are the same in both, but rows are not: around
 * Moscow the same street is 57 tiles further down at zoom 16, and never a whole
 * number of them. A tile of ours therefore overlaps two of theirs.
 */

/** Eccentricity of the WGS84 ellipsoid. */
const ECCENTRICITY = 0.0818191908426215;

/** Converts a vertical position, in tiles from the top of the map, to Yandex's grid. */
export function toYandexRow(row: number, zoom: number): number {
    const rows = 2 ** zoom;
    const sinLatitude = Math.tanh(Math.PI * (1 - (2 * row) / rows));
    const northing =
        Math.atanh(sinLatitude) - ECCENTRICITY * Math.atanh(ECCENTRICITY * sinLatitude);
    return rows * (0.5 - northing / (2 * Math.PI));
}

/**
 * The strip of Yandex's map that a tile of ours shows: the rows of tiles it
 * crosses, and where it starts and ends in pixels from the top of the first.
 *
 * Rounded to whole pixels of the world, so that the strips of two tiles one
 * above the other meet exactly.
 */
export function yandexStrip(
    row: number,
    zoom: number,
    tileSize: number
): { rows: number[]; top: number; height: number } {
    const start = Math.round(toYandexRow(row, zoom) * tileSize);
    const end = Math.round(toYandexRow(row + 1, zoom) * tileSize);
    const first = Math.floor(start / tileSize);
    const last = Math.floor((end - 1) / tileSize);

    return {
        rows: Array.from({ length: last - first + 1 }, (_, i) => first + i),
        top: start - first * tileSize,
        height: end - start,
    };
}
