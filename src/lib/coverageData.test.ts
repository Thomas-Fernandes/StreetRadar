import { afterEach, describe, expect, it, vi } from 'vitest';
import stats from '../../public/data/coverage_stats.json';
import {
    formatCountry,
    formatNumber,
    monthKey,
    monthlyTotals,
    total,
    totalsBy,
    type CoverageEntry,
} from './coverageData';

const originalTimezone = process.env.TZ;
afterEach(() => {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
});

describe('monthKey', () => {
    it.each(['Europe/Paris', 'Asia/Seoul', 'America/New_York', 'UTC'])(
        'keeps the month it was given in %s',
        (timezone) => {
            process.env.TZ = timezone;
            expect(monthKey(2018, 6)).toBe('2018-06');
            expect(monthKey(2025, 1)).toBe('2025-01');
        }
    );

    it('sorts chronologically as text', () => {
        const keys = [monthKey(2019, 10), monthKey(2019, 2), monthKey(2018, 12)];
        expect(keys.sort()).toEqual(['2018-12', '2019-02', '2019-10']);
    });
});

describe('formatCountry', () => {
    it('capitalises ordinary names', () => {
        expect(formatCountry('france')).toBe('France');
    });

    it('separates the names the data runs together', () => {
        expect(formatCountry('czechrepublic')).toBe('Czech Republic');
        expect(formatCountry('newzealand')).toBe('New Zealand');
        expect(formatCountry('hongkong')).toBe('Hong Kong');
        expect(formatCountry('usa')).toBe('USA');
    });

    it('gives every country in the data a distinct name', () => {
        const countries = [...new Set(stats.map((entry) => entry.country))];
        expect(new Set(countries.map(formatCountry)).size).toBe(countries.length);
    });
});

const entry = (
    country: string,
    continent: string,
    year: number,
    month: number,
    km_traces: number,
    panorama_count: number
): CoverageEntry => ({
    country,
    continent,
    year,
    month,
    km_traces,
    panorama_count,
    trace_count: 1,
});

const sample = [
    entry('france', 'Europe', 2020, 2, 10, 5),
    entry('france', 'Europe', 2019, 11, 20, 1),
    entry('italy', 'Europe', 2020, 2, 5, 50),
    entry('japan', 'Asia', 2019, 11, 40, 2),
];

describe('totals', () => {
    it('adds up either metric', () => {
        expect(total(sample, 'distance')).toBe(75);
        expect(total(sample, 'panoramas')).toBe(58);
    });

    it('groups and sorts, largest first', () => {
        expect(totalsBy(sample, 'country', 'distance')).toEqual([
            { name: 'japan', total: 40 },
            { name: 'france', total: 30 },
            { name: 'italy', total: 5 },
        ]);
        expect(totalsBy(sample, 'continent', 'panoramas')).toEqual([
            { name: 'Europe', total: 56 },
            { name: 'Asia', total: 2 },
        ]);
    });

    it('runs through the months in order', () => {
        expect(monthlyTotals(sample, 'distance')).toEqual([
            { month: '2019-11', added: 60, cumulative: 60 },
            { month: '2020-02', added: 15, cumulative: 75 },
        ]);
    });
});

describe('formatNumber', () => {
    it('groups thousands and drops an empty decimal', () => {
        expect(formatNumber(1156080.94, 1)).toBe('1 156 080.9');
        expect(formatNumber(5237267, 1)).toBe('5 237 267');
        expect(formatNumber(985523405)).toBe('985 523 405');
        expect(formatNumber(73.7, 1)).toBe('73.7');
    });
});

describe('loadCoverageData', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetModules();
    });

    it('fetches once however many callers there are', async () => {
        const fetch = vi.fn(async () => Response.json(sample));
        vi.stubGlobal('fetch', fetch);
        const { loadCoverageData } = await import('./coverageData');
        const results = await Promise.all([loadCoverageData(), loadCoverageData()]);
        await loadCoverageData();
        expect(results[0]).toEqual(sample);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('tries again after a failure', async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(new Response(null, { status: 503 }))
            .mockResolvedValueOnce(Response.json(sample));
        vi.stubGlobal('fetch', fetch);
        const { loadCoverageData } = await import('./coverageData');
        await expect(loadCoverageData()).rejects.toThrow('503');
        await expect(loadCoverageData()).resolves.toEqual(sample);
    });
});
