/**
 * streetViewDetectionCanvas.ts
 *
 * Answers "which providers have a panorama here?" by looking at the coverage
 * tiles already on the map.
 *
 * A tile being there proves nothing: Google and Bing serve a blank image over
 * open sea, and the layers we host are on the map whether or not they cover the
 * place. So this reads the pixels under the click. That requires the tiles to be
 * loaded with CORS (`crossOrigin` in streetViewLayer.tsx); without it the browser
 * refuses to hand the pixels over.
 */

import type L from 'leaflet';
import { nearestCoveredPixel, tilesAround } from '@/lib/coverageProbe';
import type { LayerSlug } from '@/lib/mapUrlState';

export interface StreetViewDetectionResult {
    provider: LayerSlug;
    available: boolean;
    /** The covered point nearest to the click. */
    closestPoint?: L.LatLng;
}

/** A coverage layer, labelled with its provider by streetViewLayer.tsx. */
export type CoverageLayer = L.GridLayer & { provider?: LayerSlug };

/** The parts of a layer Leaflet keeps to itself. */
type LayerInternals = CoverageLayer & {
    _tileZoom?: number;
    _tiles: Record<string, { el: HTMLElement; loaded?: number } | undefined>;
};

/** How far from a line a click still counts as being on it, in screen pixels. */
const CLICK_TOLERANCE_PX = 10;

/** How long to wait for tiles that are still loading when the user clicks. */
const TILE_WAIT_MS = 3000;

export class StreetViewDetectionCanvas {
    static async detectStreetViewAt(
        map: L.Map,
        latlng: L.LatLng,
        activeProviders: LayerSlug[]
    ): Promise<StreetViewDetectionResult[]> {
        return Promise.all(
            activeProviders.map(async (provider) => {
                try {
                    const layer = findLayer(map, provider);
                    const closestPoint = layer && (await findCoverage(map, layer, latlng));
                    return closestPoint
                        ? { provider, available: true, closestPoint }
                        : { provider, available: false };
                } catch (error) {
                    console.error(`Error during detection for ${provider}:`, error);
                    return { provider, available: false };
                }
            })
        );
    }
}

function findLayer(map: L.Map, provider: LayerSlug): LayerInternals | null {
    let found: LayerInternals | null = null;
    map.eachLayer((layer) => {
        if ((layer as CoverageLayer).provider === provider) found = layer as LayerInternals;
    });
    return found;
}

async function findCoverage(
    map: L.Map,
    layer: LayerInternals,
    latlng: L.LatLng
): Promise<L.LatLng | null> {
    if (!probeAt(map, layer, latlng)?.tiles.every((tile) => tile.loaded)) {
        await whenLoaded(layer);
    }

    // Worked out again: the map may have been zoomed while the tiles loaded.
    const probe = probeAt(map, layer, latlng);
    if (!probe) return null;
    const { zoom, center, radius, tileSize, tiles } = probe;

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2 * radius + 1;
    const context = canvas.getContext('2d');
    if (!context) return null;

    for (const { el, left, top } of tiles) {
        // An image with no content, which is how an empty tile of ours ends up,
        // would make drawImage throw.
        if (el instanceof HTMLImageElement ? el.naturalWidth > 0 : el instanceof HTMLCanvasElement)
            context.drawImage(el as CanvasImageSource, left, top, tileSize, tileSize);
    }

    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const offset = nearestCoveredPixel(pixels, radius);
    return offset && map.unproject(center.add([offset.x, offset.y]), zoom);
}

/** The square to inspect around a click, and the layer's tiles that overlap it. */
function probeAt(map: L.Map, layer: LayerInternals, latlng: L.LatLng) {
    const zoom = layer._tileZoom;
    if (zoom === undefined) return null;

    const tileSize = layer.getTileSize().x;
    const center = map.project(latlng, zoom).floor();
    // Past its last zoom level a layer is stretched, so that one of its pixels
    // covers several on screen.
    const radius = Math.max(
        1,
        Math.round(CLICK_TOLERANCE_PX * map.getZoomScale(zoom, map.getZoom()))
    );

    const tiles = tilesAround(center, radius, tileSize).flatMap(({ x, y, left, top }) => {
        const tile = layer._tiles[`${x}:${y}:${zoom}`];
        return tile ? [{ ...tile, left, top }] : [];
    });

    return { zoom, tileSize, center, radius, tiles };
}

/** Resolves once the layer has nothing left to load, or after TILE_WAIT_MS. */
function whenLoaded(layer: L.GridLayer): Promise<void> {
    if (!layer.isLoading()) return Promise.resolve();

    return new Promise((resolve) => {
        const finish = () => {
            clearTimeout(timer);
            layer.off('load', finish);
            resolve();
        };
        const timer = setTimeout(finish, TILE_WAIT_MS);
        layer.on('load', finish);
    });
}
