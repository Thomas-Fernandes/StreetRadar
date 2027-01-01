/**
 * bingTileLayer.ts
 *
 * Leaflet layer for Bing Maps, which names its tiles by quadkey rather than by
 * x, y and z.
 */

import L from 'leaflet';

/**
 * The quadkey of a tile: one digit from 0 to 3 per zoom level, each naming a
 * quarter of the previous one.
 */
export function quadKey(x: number, y: number, z: number): string {
    let key = '';
    for (let level = z - 1; level >= 0; level--) {
        key += ((x >> level) & 1) + 2 * ((y >> level) & 1);
    }
    return key;
}

/** Takes a URL with `{q}` where the quadkey goes. */
export class BingTileLayer extends L.TileLayer {
    constructor(
        private readonly urlTemplate: string,
        options?: L.TileLayerOptions
    ) {
        super(urlTemplate, options);
    }

    getTileUrl({ x, y, z }: L.Coords): string {
        return this.urlTemplate.replace('{q}', quadKey(x, y, z));
    }
}
