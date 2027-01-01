/**
 * panoramaUrl.ts
 *
 * Links that open a provider's own viewer at a given point.
 */

import type { LayerSlug } from '@/lib/mapUrlState';

export function panoramaUrl(provider: LayerSlug, position: { lat: number; lng: number }): string {
    const lat = position.lat.toFixed(6);
    const lng = position.lng.toFixed(6);

    switch (provider) {
        case 'google':
            return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
        case 'bing':
            return `https://www.bing.com/maps?cp=${lat}~${lng}&lvl=19&style=x`;
        case 'yandex':
            return `https://yandex.com/maps/?panorama%5Bpoint%5D=${lng}%2C${lat}&l=stv`;
        case 'apple':
            // Apple has no documented link to a panorama. Satellite view, as close
            // as it goes, is where Maps offers Look Around most readily.
            return `https://maps.apple.com/?ll=${lat},${lng}&spn=0.0001%2C0.0001&t=s&z=19`;
        case 'naver':
            // A search link: finding the panorama itself needs a call to Naver's
            // API, which browsers block (CORS).
            return `https://map.naver.com/v5/search/${lat},${lng}?c=${lat}%2C${lng}%2C15%2C0%2C0%2C0%2Cdh&type=0`;
        case 'ja':
            return `https://ja.is/kort/#${lat},${lng}`;
    }
}
