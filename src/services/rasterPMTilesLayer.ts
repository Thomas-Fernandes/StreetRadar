/**
 * rasterPMTilesLayer.ts
 *
 * Leaflet layer for the coverage we host as images (Naver and Já 360), read from
 * a PMTiles archive stored in chunks.
 */

import L from 'leaflet';
import { PMTiles } from 'pmtiles';
import { ChunkedSource } from './chunkedSource';
import type { TileArchive } from './tileArchives';

export class RasterPMTilesLayer extends L.TileLayer {
    private readonly pmtiles: PMTiles;

    constructor(archive: TileArchive, options?: L.TileLayerOptions) {
        // Without maxNativeZoom the layer vanishes past the archive's last zoom level.
        super('', { maxNativeZoom: archive.maxZoom, ...options });
        this.pmtiles = new PMTiles(new ChunkedSource(archive));
    }

    createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
        const tile = document.createElement('img');
        this.loadTile(tile, coords).then(
            () => done(undefined, tile),
            (error) => {
                console.error('Error loading coverage tile:', error);
                done(error, tile);
            }
        );
        return tile;
    }

    private async loadTile(tile: HTMLImageElement, coords: L.Coords): Promise<void> {
        const result = await this.pmtiles.getZxy(coords.z, coords.x, coords.y);
        if (!result) {
            // Nothing there. An image without a source would show as a grey frame.
            tile.src = L.Util.emptyImageUrl;
            return;
        }

        const url = URL.createObjectURL(new Blob([result.data], { type: 'image/png' }));
        try {
            await new Promise<void>((resolve, reject) => {
                tile.onload = () => resolve();
                tile.onerror = () => reject(new Error('Failed to load tile image'));
                tile.src = url;
            });
        } finally {
            URL.revokeObjectURL(url);
        }
    }
}
