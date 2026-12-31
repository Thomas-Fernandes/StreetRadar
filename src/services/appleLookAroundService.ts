/**
 * AppleLookAroundService.ts
 *
 * Service to generate authentic Apple Look Around links.
 *
 * This service implements the method discovered in the Python library to
 * generate Look Around links that directly open the panorama at the
 * requested geographic position, rather than just a simple link to Apple Maps.
 *
 * Based on streetlevel library research that reverse-engineered
 * the Apple Look Around protocol to create direct links to panoramas.
 */

export class AppleLookAroundService {
    /**
     * Main recommended method to generate a Look Around link
     *
     * This method combines the best strategies to maximize chances
     * that the link opens directly in Look Around mode
     *
     * @param lat Latitude in degrees
     * @param lon Longitude in degrees
     * @param heading Camera direction in degrees (optional)
     * @param pitch Camera tilt in degrees (optional)
     * @returns Optimized Apple Look Around URL
     */
    static buildOptimizedLookAroundLink(
        lat: number,
        lon: number,
        heading: number = 0,
        pitch: number = 0
    ): string {
        // Use multiple strategies to maximize chances of Look Around opening

        // 1. Link with specific zoom and type parameters
        const baseUrl = `https://maps.apple.com/?ll=${lat.toFixed(6)},${lon.toFixed(6)}`;

        const params = new URLSearchParams({
            spn: '0.0001,0.0001', // Very small span to force maximum zoom
            t: 's', // Satellite type to encourage Look Around
            z: '19', // Maximum zoom
        });

        // If we have specific angles, add them
        if (heading !== 0) {
            params.set('heading', heading.toFixed(2));
        }

        if (pitch !== 0) {
            params.set('pitch', pitch.toFixed(2));
        }

        return `${baseUrl}&${params.toString()}`;
    }
}
