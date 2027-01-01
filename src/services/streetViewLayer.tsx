/**
 * StreetViewLayer.tsx
 *
 * Puts one provider's coverage on the map while it is visible, and takes it off
 * afterwards. Renders nothing itself.
 */

'use client';

import { useEffect } from 'react';
import L from 'leaflet';
import type { LayerSlug } from '@/lib/mapUrlState';
import { BingTileLayer } from './bingTileLayer';
import { RasterPMTilesLayer } from './rasterPMTilesLayer';
import type { CoverageLayer } from './streetViewDetectionCanvas';
import { TILE_ARCHIVES } from './tileArchives';
import { VectorPMTilesLayer } from './vectorPMTilesLayer';
import { YandexTileLayer } from './yandexTileLayer';

// Requested from the providers themselves. These addresses come from watching
// what their own maps load.
const GOOGLE_URL =
    'https://maps.googleapis.com/maps/vt?pb=!1m7!8m6!1m3!1i{z}!2i{x}!3i{y}!2i9!3x1!2m8!1e2!2ssvv!4m2!1scc!2s*211m3*211e2*212b1*213e2*212b1*214b1!4m2!1ssvl!2s*211b0*212b1!3m8!2sen!3sus!5e1105!12m4!1e68!2m2!1sset!2sRoadmap!4e0!5m4!1e0!8m2!1e1!1e1!6m6!1e12!2i2!11e0!39b0!44e0!50e0';
const BING_URL =
    'https://t.ssl.ak.dynamic.tiles.virtualearth.net/comp/ch/{q}?mkt=fr-FR&it=Z,HC&n=t&og=2651&sv=9.36';
const YANDEX_URL =
    'https://04.core-stv-renderer.maps.yandex.net/2.x/tiles?l=stv,sta&x={x}&y={y}&z={z}&scale=1&v=2025.04.14.22.49-1_25.04.11-0-24374&lang=en_UA&format=png&client_id=yandex-web-maps';

const credit = (url: string, name: string) =>
    `&copy; <a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;

const shared = { maxZoom: 19, opacity: 0.9, pane: 'overlayPane' };

// Click detection reads the tiles' pixels, which needs the images loaded from
// another site to be requested with CORS.
const remote = { ...shared, crossOrigin: true };

const createLayer: Record<LayerSlug, () => CoverageLayer> = {
    google: () =>
        L.tileLayer(GOOGLE_URL, {
            ...remote,
            attribution: credit('https://www.google.com/streetview/', 'Google Street View'),
        }),
    bing: () =>
        new BingTileLayer(BING_URL, {
            ...remote,
            attribution: credit(
                'https://www.bing.com/maps/streetside',
                'Microsoft Bing Streetside'
            ),
        }),
    yandex: () =>
        new YandexTileLayer(YANDEX_URL, {
            ...shared,
            attribution: credit('https://yandex.com/maps/', 'Yandex Panoramas'),
        }),
    apple: () =>
        new VectorPMTilesLayer(
            TILE_ARCHIVES.apple,
            { color: '#e74c3c', width: 2, opacity: 0.8 },
            { ...shared, attribution: credit('https://maps.apple.com', 'Apple Look Around') }
        ),
    naver: () =>
        new RasterPMTilesLayer(TILE_ARCHIVES.naver, {
            ...shared,
            attribution: credit('https://map.naver.com', 'Naver Street View'),
        }),
    ja: () =>
        new RasterPMTilesLayer(TILE_ARCHIVES.ja, {
            ...shared,
            attribution: credit('https://ja.is', 'Já 360'),
        }),
};

interface StreetViewLayerProps {
    map: L.Map;
    provider: LayerSlug;
    visible: boolean;
}

export default function StreetViewLayer({ map, provider, visible }: StreetViewLayerProps) {
    useEffect(() => {
        if (!visible) return;

        const layer = createLayer[provider]();
        // Lets click detection find this provider's tiles.
        layer.provider = provider;
        layer.addTo(map);

        return () => {
            layer.remove();
        };
    }, [map, provider, visible]);

    return null;
}
