/**
 * yandexTileLayer.ts
 *
 * Leaflet layer for Yandex Panoramas, whose tiles use another projection than
 * the map. See yandexProjection.ts.
 */

import L from 'leaflet';
import { yandexStrip } from '@/lib/yandexProjection';

/** Enough for a large screen, so that neighbours share what they have in common. */
const MAX_KEPT_TILES = 150;

/** Takes a URL with `{x}`, `{y}` and `{z}` in Yandex's grid. */
export class YandexTileLayer extends L.GridLayer {
    private readonly tiles = new Map<string, Promise<ImageBitmap | null>>();

    constructor(
        private readonly urlTemplate: string,
        options?: L.GridLayerOptions
    ) {
        super(options);
    }

    createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
        const tile = document.createElement('canvas');
        tile.width = this.getTileSize().x;
        tile.height = this.getTileSize().y;

        this.drawTile(tile, coords).then(
            () => done(undefined, tile),
            (error) => {
                console.error('Error loading Yandex tile:', error);
                done(error, tile);
            }
        );
        return tile;
    }

    private async drawTile(canvas: HTMLCanvasElement, { x, y, z }: L.Coords): Promise<void> {
        const size = canvas.width;
        const { rows, top, height } = yandexStrip(y, z, size);
        const images = await Promise.all(rows.map((row) => this.getYandexTile(x, row, z)));
        if (images.every((image) => image === null)) return;

        // Put Yandex's tiles together first, then cut the strip out in one go:
        // drawn separately, they would leave a faint line where they meet.
        const column = document.createElement('canvas');
        column.width = size;
        column.height = size * rows.length;
        const columnContext = column.getContext('2d');
        images.forEach((image, i) => {
            if (image) columnContext?.drawImage(image, 0, i * size, size, size);
        });

        canvas.getContext('2d')?.drawImage(column, 0, top, size, height, 0, 0, size, size);
    }

    /** One of Yandex's own tiles, or null where it has none. */
    private getYandexTile(x: number, y: number, z: number): Promise<ImageBitmap | null> {
        if (y < 0 || y >= 2 ** z) return Promise.resolve(null);

        const url = L.Util.template(this.urlTemplate, { x, y, z });
        let tile = this.tiles.get(url);
        if (!tile) {
            tile = fetchImage(url);
            this.tiles.set(url, tile);
            // A failed request must not be remembered as the tile's content.
            tile.catch(() => this.tiles.delete(url));
            if (this.tiles.size > MAX_KEPT_TILES) {
                this.tiles.delete(this.tiles.keys().next().value!);
            }
        }
        return tile;
    }
}

async function fetchImage(url: string): Promise<ImageBitmap | null> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // Yandex answers 204 No Content where there is no coverage.
    return response.status === 204 ? null : createImageBitmap(await response.blob());
}
