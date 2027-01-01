import { expect, it } from 'vitest';
import { panoramaUrl } from './panoramaUrl';

it.each([
    [
        'google',
        'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=37.566500,126.978000',
    ],
    ['bing', 'https://www.bing.com/maps?cp=37.566500~126.978000&lvl=19&style=x'],
    // Yandex takes the longitude first.
    ['yandex', 'https://yandex.com/maps/?panorama%5Bpoint%5D=126.978000%2C37.566500&l=stv'],
    ['apple', 'https://maps.apple.com/?ll=37.566500,126.978000&spn=0.0001%2C0.0001&t=s&z=19'],
    [
        'naver',
        'https://map.naver.com/v5/search/37.566500,126.978000?c=37.566500%2C126.978000%2C15%2C0%2C0%2C0%2Cdh&type=0',
    ],
    ['ja', 'https://ja.is/kort/#37.566500,126.978000'],
] as const)('links to %s', (provider, url) => {
    expect(panoramaUrl(provider, { lat: 37.5665, lng: 126.978 })).toBe(url);
});
