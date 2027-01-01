/**
 * coverageData.ts
 *
 * Loads coverage_stats.json and holds the sums the charts are made of.
 */

/** One month of new coverage in one country. */
export interface CoverageEntry {
    month: number;
    year: number;
    country: string;
    continent: string;
    km_traces: number;
    trace_count: number;
    panorama_count: number;
}

export type Metric = 'distance' | 'panoramas';

let pending: Promise<CoverageEntry[]> | null = null;

/** The coverage data, fetched once however many charts ask for it. */
export function loadCoverageData(): Promise<CoverageEntry[]> {
    pending ??= fetch('/data/coverage_stats.json')
        .then((response) => {
            if (!response.ok) throw new Error(`Coverage data: HTTP ${response.status}`);
            return response.json() as Promise<CoverageEntry[]>;
        })
        .catch((error) => {
            // Let the next caller try again.
            pending = null;
            throw error;
        });
    return pending;
}

function metricValue(entry: CoverageEntry, metric: Metric): number {
    return metric === 'panoramas' ? entry.panorama_count : entry.km_traces;
}

export function total(entries: CoverageEntry[], metric: Metric): number {
    return entries.reduce((sum, entry) => sum + metricValue(entry, metric), 0);
}

/** Totals per country or continent, largest first. */
export function totalsBy(
    entries: CoverageEntry[],
    field: 'country' | 'continent',
    metric: Metric
): { name: string; total: number }[] {
    const totals = new Map<string, number>();
    for (const entry of entries) {
        totals.set(entry[field], (totals.get(entry[field]) ?? 0) + metricValue(entry, metric));
    }
    return [...totals].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}

/** Totals per month, in chronological order, with the running total. */
export function monthlyTotals(
    entries: CoverageEntry[],
    metric: Metric
): { month: string; added: number; cumulative: number }[] {
    const added = new Map<string, number>();
    for (const entry of entries) {
        const month = monthKey(entry.year, entry.month);
        added.set(month, (added.get(month) ?? 0) + metricValue(entry, metric));
    }

    let cumulative = 0;
    return [...added.keys()].sort().map((month) => {
        cumulative += added.get(month)!;
        return { month, added: added.get(month)!, cumulative };
    });
}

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

/** The start of a month in local time, which is what Chart.js displays. */
export function monthDate(key: string): Date {
    const [year, month] = key.split('-').map(Number);
    return new Date(year, month - 1, 1);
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

/** `1156080.94` -> `1 156 080.9`; `decimals` is dropped when it is zero. */
export function formatNumber(value: number, decimals = 0): string {
    const [whole, fraction = ''] = value.toFixed(decimals).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return Number(fraction) ? `${grouped}.${fraction}` : grouped;
}
