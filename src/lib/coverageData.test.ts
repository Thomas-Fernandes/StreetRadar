import { afterEach, describe, expect, it } from 'vitest';
import stats from '../../public/data/coverage_stats.json';
import { formatCountry, monthKey } from './coverageData';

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
