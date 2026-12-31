/**
 * NaverStreetViewService.ts
 *
 * Builds links to Naver Maps for a position.
 *
 * These are search links, not direct panorama links: finding the panorama needs
 * a call to Naver's API, which browsers block (CORS).
 */

export class NaverStreetViewService {
    /**
     * Builds a fallback search URL for when no panorama is found
     *
     * @param lat Latitude
     * @param lon Longitude
     * @returns Naver Maps search URL
     */
    private static buildFallbackSearchUrl(lat: number, lon: number): string {
        return `https://map.naver.com/v5/search/${lat.toFixed(6)},${lon.toFixed(6)}`;
    }

    /**
     * Validates if coordinates are within South Korea (where Naver Street View is available)
     *
     * @param lat Latitude
     * @param lon Longitude
     * @returns boolean True if coordinates are likely in South Korea
     */
    static isInSouthKorea(lat: number, lon: number): boolean {
        // Rough bounding box for South Korea
        return lat >= 33.0 && lat <= 38.6 && lon >= 124.5 && lon <= 131.9;
    }

    /**
     * Generates an optimized Naver Street View link with fallback logic
     *
     * @param lat Latitude
     * @param lon Longitude
     * @returns Promise<string> Best available link for the location
     */
    static async buildOptimizedNaverLink(lat: number, lon: number): Promise<string> {
        // Due to CORS restrictions, we'll use an enhanced search URL
        // that's more likely to show Street View if available

        if (this.isInSouthKorea(lat, lon)) {
            // For South Korea, use a more specific URL format that encourages Street View
            return this.buildEnhancedSearchUrl(lat, lon);
        } else {
            // For locations outside South Korea, use standard search URL
            return this.buildFallbackSearchUrl(lat, lon);
        }
    }

    /**
     * Builds an enhanced search URL that's more likely to trigger Street View
     *
     * @param lat Latitude
     * @param lon Longitude
     * @returns Enhanced Naver Maps URL
     */
    private static buildEnhancedSearchUrl(lat: number, lon: number): string {
        // Use a format that's more likely to trigger Street View mode
        // This URL format includes specific parameters that encourage panorama mode
        const baseUrl = 'https://map.naver.com/v5/search';
        const coords = `${lat.toFixed(6)},${lon.toFixed(6)}`;

        // Add parameters to encourage Street View opening
        const params = new URLSearchParams({
            c: `${lat.toFixed(6)},${lon.toFixed(6)},15,0,0,0,dh`, // Location with zoom and direction
            type: '0', // Map type
        });

        return `${baseUrl}/${coords}?${params.toString()}`;
    }
}
