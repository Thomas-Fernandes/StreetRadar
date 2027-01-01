/**
 * vectorPMTilesLayer.ts
 *
 * Leaflet layer for the coverage we host as lines (Apple Look Around), read from
 * a PMTiles archive stored in chunks and drawn on a canvas.
 */

import L from 'leaflet';
import { PMTiles, type RangeResponse } from 'pmtiles';
import { ChunkedSource } from './chunkedSource';
import type { TileArchive } from './tileArchives';

/** Tiles kept to draw the zoom levels the archive does not have. */
const MAX_PARENT_TILES = 16;

/** Side of a vector tile, in its own units. */
const TILE_EXTENT = 4096;

/** The vector tile feature type for lines. */
const LINE = 2;

export interface LineStyle {
    color: string;
    width: number;
    opacity: number;
}

export class VectorPMTilesLayer extends L.GridLayer {
    private readonly pmtiles: PMTiles;
    private readonly parentTiles = new Map<string, Promise<RangeResponse | undefined>>();

    constructor(
        private readonly archive: TileArchive,
        private readonly lineStyle: LineStyle,
        options?: L.GridLayerOptions
    ) {
        super(options);
        this.pmtiles = new PMTiles(new ChunkedSource(archive));
    }

    createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
        const tile = document.createElement('canvas');
        tile.width = this.getTileSize().x;
        tile.height = this.getTileSize().y;

        this.drawTile(tile, coords).then(
            () => done(undefined, tile),
            (error) => {
                console.error('Error loading coverage tile:', error);
                done(error, tile);
            }
        );
        return tile;
    }

    /** Leaves the canvas empty where the archive has no tile. */
    private async drawTile(canvas: HTMLCanvasElement, coords: L.Coords): Promise<void> {
        // Past the archive's last zoom level, draw the matching part of the
        // tile that contains this one. Leaflet's maxNativeZoom would stretch
        // the finished image instead, and the lines would get very thick.
        const overzoom = Math.max(0, coords.z - this.archive.maxZoom);
        const result = overzoom
            ? await this.getParentTile(coords, overzoom)
            : await this.pmtiles.getZxy(coords.z, coords.x, coords.y);
        const context = canvas.getContext('2d');
        if (!result || !context) return;

        const [{ VectorTile }, { default: Pbf }] = await Promise.all([
            import('@mapbox/vector-tile'),
            import('pbf'),
        ]);
        const { layers } = new VectorTile(new Pbf(result.data));

        context.strokeStyle = this.lineStyle.color;
        context.lineWidth = this.lineStyle.width;
        context.globalAlpha = this.lineStyle.opacity;
        context.lineCap = 'round';
        context.lineJoin = 'round';

        const tilesPerParent = 2 ** overzoom;
        const scale = (canvas.width * tilesPerParent) / TILE_EXTENT;
        const left = (coords.x % tilesPerParent) * canvas.width;
        const top = (coords.y % tilesPerParent) * canvas.height;

        for (const layer of Object.values(layers)) {
            for (let i = 0; i < layer.length; i++) {
                const feature = layer.feature(i);
                if (feature.type !== LINE) continue;

                for (const line of feature.loadGeometry()) {
                    if (line.length < 2) continue;
                    context.beginPath();
                    for (const { x, y } of line) context.lineTo(x * scale - left, y * scale - top);
                    context.stroke();
                }
            }
        }
    }

    /**
     * The archive tile that contains `coords`, `overzoom` levels up.
     *
     * A whole screen is drawn from one or two of them, so they are kept rather
     * than fetched again for every tile.
     */
    private getParentTile(coords: L.Coords, overzoom: number) {
        const z = coords.z - overzoom;
        const x = coords.x >> overzoom;
        const y = coords.y >> overzoom;
        const key = `${z}/${x}/${y}`;

        let parent = this.parentTiles.get(key);
        if (!parent) {
            parent = this.pmtiles.getZxy(z, x, y);
            this.parentTiles.set(key, parent);
            // A failed request must not be remembered as the tile's content.
            parent.catch(() => this.parentTiles.delete(key));
            if (this.parentTiles.size > MAX_PARENT_TILES) {
                this.parentTiles.delete(this.parentTiles.keys().next().value!);
            }
        }
        return parent;
    }
}
