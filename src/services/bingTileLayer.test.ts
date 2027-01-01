import { expect, it, vi } from 'vitest';

// Leaflet needs a browser just to be imported.
vi.mock('leaflet', () => ({ default: { TileLayer: class {} } }));

import { quadKey } from './bingTileLayer';

it('names tiles the way Bing does', () => {
    // The example in Microsoft's documentation of the tile system.
    expect(quadKey(3, 5, 3)).toBe('213');
    expect(quadKey(0, 0, 1)).toBe('0');
    expect(quadKey(1, 1, 1)).toBe('3');
    expect(quadKey(2074, 1409, 12)).toHaveLength(12);
});
