/**
 * RegionCharts.tsx
 *
 * Coverage by continent, next to the countries of the selected continent.
 */

'use client';

import { useState } from 'react';
import { formatCountry, totalsBy, type CoverageEntry, type Metric } from '@/lib/coverageData';
import CoverageBarList from './CoverageBarList';

const CONTINENT_ADJECTIVES: Record<string, string> = {
    Europe: 'European',
    Asia: 'Asian',
    Africa: 'African',
    'North America': 'North American',
    'South America': 'South American',
    Oceania: 'Oceanic',
};

interface RegionChartsProps {
    data: CoverageEntry[];
    metric: Metric;
    /** Country as written in the data, or '' for none. */
    selectedCountry: string;
    onCountrySelect: (country: string) => void;
}

export default function RegionCharts({
    data,
    metric,
    selectedCountry,
    onCountrySelect,
}: RegionChartsProps) {
    // Starts on the continent with the longest coverage, whatever the metric.
    const [continent, setContinent] = useState(
        () => totalsBy(data, 'continent', 'distance')[0]?.name ?? ''
    );

    return (
        <div className="flex h-full min-h-0 gap-3 overflow-hidden">
            <div className="min-w-0 flex-1">
                <CoverageBarList
                    title="Global Coverage by Continent"
                    unit="continents"
                    items={totalsBy(data, 'continent', metric)}
                    metric={metric}
                    selected={continent}
                    onSelect={(name) => {
                        setContinent(name);
                        onCountrySelect('');
                    }}
                />
            </div>
            <div className="min-w-0 flex-1">
                <CoverageBarList
                    title={`${CONTINENT_ADJECTIVES[continent] ?? continent} Countries`}
                    unit="countries"
                    items={totalsBy(
                        data.filter((entry) => entry.continent === continent),
                        'country',
                        metric
                    )}
                    metric={metric}
                    selected={selectedCountry}
                    onSelect={(name) => onCountrySelect(name === selectedCountry ? '' : name)}
                    formatName={formatCountry}
                />
            </div>
        </div>
    );
}
