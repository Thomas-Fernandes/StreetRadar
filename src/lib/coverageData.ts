/**
 * coverageData.ts
 *
 * Small helpers for reading coverage_stats.json, shared by the charts.
 */

/**
 * Sortable key for a month, e.g. `2018-06`.
 *
 * Built from the numbers rather than through a Date: `new Date(2018, 5, 1)` is
 * local midnight, and toISOString() converts it to UTC, which is still May for
 * anyone east of Greenwich. Every month on the charts was one too early there.
 */
export function monthKey(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`;
}

/** Names the data writes in one word, or that are not simply capitalised. */
const COUNTRY_NAMES: Record<string, string> = {
    czechrepublic: 'Czech Republic',
    hongkong: 'Hong Kong',
    newzealand: 'New Zealand',
    usa: 'USA',
};

/** Display name for a country as it is written in the data (`france`, `newzealand`). */
export function formatCountry(country: string): string {
    return (
        COUNTRY_NAMES[country.toLowerCase()] ?? country.charAt(0).toUpperCase() + country.slice(1)
    );
}
