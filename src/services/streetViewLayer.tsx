/**
 * StreetViewLayer.tsx
 *
 * React component to manage the display of Street View coverage layers on the map.
 *
 * This component is responsible for adding and removing tile layers
 * representing Street View coverage from different providers (Google, Apple, etc.)
 * on the Leaflet map. It manages layer visibility state and handles cleaning up
 * resources when properties change or when the component is unmounted.
 *
 * It has no visual rendering of its own (returns null) as it directly manipulates
 * the Leaflet map instance through its effects.
 */

'use client';

import { useEffect } from 'react';
import type { LayerSlug } from '@/lib/mapUrlState';
import L from 'leaflet';
import { StreetViewService } from '@/services/streetViewService';
import { createBingTileLayer } from './bingTileLayer';
import { createYandexTileLayer } from './yandexTileLayer';
import { createJaPMTilesLayer } from './jaPMTilesLayer';
import { createApplePMTilesLayer } from './applePMTilesLayerNew';
import { createNaverPMTilesLayer } from './naverPMTilesLayerNew';
import type { CoverageLayer } from './streetViewDetectionCanvas';

/**
 * Properties for the StreetViewLayer component
 * @property map - The Leaflet map instance
 * @property provider - The Street View provider to display
 * @property visible - Whether the layer should be visible or not
 */
interface StreetViewLayerProps {
    map: L.Map | null;
    provider: LayerSlug;
    visible: boolean;
}

/**
 * Gets the appropriate attribution for each provider
 * @param provider - The Street View provider
 * @returns The HTML attribution string
 */
const getAttribution = (provider: string): string => {
    switch (provider) {
        case 'google':
            return '&copy; <a href="https://www.google.com/streetview/" target="_blank" rel="noopener noreferrer">Google Street View</a>';
        case 'bing':
            return '&copy; <a href="https://www.bing.com/maps/streetside" target="_blank" rel="noopener noreferrer">Microsoft Bing Streetside</a>';
        case 'yandex':
            return '&copy; <a href="https://yandex.com/maps/" target="_blank" rel="noopener noreferrer">Yandex Panoramas</a>';
        case 'apple':
            return '&copy; <a href="https://maps.apple.com" target="_blank" rel="noopener noreferrer">Apple Look Around</a>';
        case 'naver':
            return '&copy; <a href="https://map.naver.com" target="_blank" rel="noopener noreferrer">Naver Street View</a>';
        case 'ja':
            return '&copy; <a href="https://ja.is" target="_blank" rel="noopener noreferrer">Já 360</a>';
        default:
            return '';
    }
};

/**
 * Component that adds a tile layer representing Street View coverage
 * from a specific provider to the Leaflet map.
 */
const StreetViewLayer: React.FC<StreetViewLayerProps> = ({ map, provider, visible }) => {
    useEffect(() => {
        // Do nothing if the map is not initialized
        if (!map) return;

        // Variable to store the reference to the created layer
        let tileLayer: CoverageLayer | null = null;

        // Get attribution for this provider
        const attribution = getAttribution(provider);

        // Select appropriate URL based on provider
        if (visible) {
            switch (provider) {
                case 'google':
                    // crossOrigin on the three remote layers: click detection reads
                    // the tiles' pixels, which needs them loaded with CORS.
                    tileLayer = L.tileLayer(StreetViewService.getGoogleStreetViewTileUrl(), {
                        crossOrigin: true,
                        maxZoom: 19,
                        opacity: 0.9,
                        pane: 'overlayPane',
                        attribution: attribution,
                    });
                    break;
                case 'bing':
                    // Use our custom TileLayer for Bing that handles quadkeys
                    tileLayer = createBingTileLayer(StreetViewService.getBingStreetsideTileUrl(), {
                        crossOrigin: true,
                        maxZoom: 19,
                        opacity: 0.9,
                        pane: 'overlayPane',
                        attribution: attribution,
                    });
                    break;
                case 'yandex':
                    tileLayer = createYandexTileLayer(
                        StreetViewService.getYandexPanoramasTileUrl(),
                        {
                            crossOrigin: true,
                            maxZoom: 19,
                            opacity: 0.9,
                            pane: 'overlayPane',
                            attribution: attribution,
                        }
                    );
                    break;
                // Braces around the bodies below: a `const` in a bare case is
                // scoped to the whole switch, so a sibling case can reach it in
                // its temporal dead zone and throw at runtime.
                case 'apple': {
                    // Use custom PMTiles layer for Apple
                    const appleUrl = StreetViewService.getAppleLookAroundTileUrl();
                    if (appleUrl === 'APPLE_PMTILES_LAYER') {
                        tileLayer = createApplePMTilesLayer({
                            opacity: 0.9,
                            pane: 'overlayPane',
                            attribution: attribution,
                            style: {
                                color: '#e74c3c',
                                weight: 2,
                                opacity: 0.8,
                            },
                        });
                    }
                    break;
                }
                case 'naver': {
                    // Use custom PMTiles layer for Naver
                    const naverUrl = StreetViewService.getNaverStreetViewTileUrl();
                    if (naverUrl === 'NAVER_PMTILES_LAYER') {
                        tileLayer = createNaverPMTilesLayer({
                            opacity: 0.9,
                            pane: 'overlayPane',
                            attribution: attribution,
                        });
                    }
                    break;
                }
                case 'ja': {
                    // Use custom PMTiles layer for ja.is
                    const jaUrl = StreetViewService.getJaIsTileUrl();
                    if (jaUrl === 'JA_PMTILES_LAYER') {
                        tileLayer = createJaPMTilesLayer({
                            opacity: 0.9,
                            pane: 'overlayPane',
                            attribution: attribution,
                        });
                    }
                    break;
                }
            }

            // Add layer to map if it was created
            if (tileLayer) {
                // Lets click detection find this provider's tiles.
                tileLayer.provider = provider;
                tileLayer.addTo(map);
            }
        }

        // Cleanup function executed on unmount or dependency changes
        return () => {
            // Remove layer from map if it exists
            if (tileLayer && map.hasLayer(tileLayer)) {
                map.removeLayer(tileLayer);
            }
        };
    }, [map, provider, visible]); // Effect dependencies

    // This component renders nothing directly in the DOM
    return null;
};

export default StreetViewLayer;
