/**
 * CoverageChartWithControls.tsx
 *
 * The coverage statistics as a whole: the filters, the coverage by region, and
 * how it has grown over time. Shown on /analytics and in the map's chart dialog.
 */

'use client';

import { useState } from 'react';
import { useCoverageData } from '@/hooks/useCoverageData';
import { formatCountry } from '@/lib/coverageData';
import ChartControls, { type ChartFilters } from './ChartControls';
import ChartStatus from './ChartStatus';
import RegionCharts from './RegionCharts';
import TimelineChart from './TimelineChart';

export default function CoverageChartWithControls() {
    const { data, failed } = useCoverageData();
    const [filters, setFilters] = useState<ChartFilters>({
        provider: 'apple',
        metric: 'distance',
    });
    /** As written in the data, or '' for all of them. */
    const [country, setCountry] = useState('');

    return (
        <div className="charts-container">
            <ChartControls filters={filters} onFiltersChange={setFilters} />

            <div className="charts-row">
                <div className="chart-section">
                    <h3 className="chart-section-title">Coverage by Region</h3>
                    <div className="chart-section-content">
                        {data ? (
                            <RegionCharts
                                data={data}
                                metric={filters.metric}
                                selectedCountry={country}
                                onCountrySelect={setCountry}
                            />
                        ) : (
                            <ChartStatus failed={failed} />
                        )}
                    </div>
                </div>
            </div>

            <div className="timeline-chart-section">
                <h3 className="chart-section-title">
                    {country
                        ? `${formatCountry(country)} - Coverage Evolution Over Time`
                        : 'Coverage Evolution Over Time'}
                </h3>
                {data ? (
                    <TimelineChart data={data} metric={filters.metric} country={country} />
                ) : (
                    <ChartStatus failed={failed} />
                )}
            </div>
        </div>
    );
}
