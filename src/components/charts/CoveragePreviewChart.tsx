/**
 * CoveragePreviewChart.tsx
 *
 * Small area chart of the ten countries with the most coverage, for the map's
 * statistics panel. Not interactive: clicking it opens the full charts.
 */

'use client';

import { useMemo } from 'react';
import type { ChartData, ChartOptions } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useCoverageData } from '@/hooks/useCoverageData';
import {
    formatCountry,
    monthDate,
    monthKey,
    totalsBy,
    type CoverageEntry,
} from '@/lib/coverageData';
import { CHART_COLORS, chartFont, lineChartDefaults } from './chartSetup';
import ChartStatus from './ChartStatus';

const COUNTRY_COLORS = [
    '155, 68, 52', // primary
    '51, 123, 129', // secondary
    '102, 102, 102', // grey
    '231, 76, 60', // red
    '52, 152, 219', // blue
    '46, 204, 113', // green
    '155, 89, 182', // purple
    '241, 196, 15', // yellow
];

function buildData(data: CoverageEntry[]): ChartData<'line', number[], Date> {
    const months = [...new Set(data.map((entry) => monthKey(entry.year, entry.month)))].sort();

    return {
        labels: months.map(monthDate),
        datasets: totalsBy(data, 'country', 'distance')
            .slice(0, 10)
            .map(({ name }, index) => {
                const entries = data.filter((entry) => entry.country === name);
                const color = COUNTRY_COLORS[Math.min(index, COUNTRY_COLORS.length - 1)];
                return {
                    label: formatCountry(name),
                    data: months.map((month) =>
                        entries
                            .filter((entry) => monthKey(entry.year, entry.month) <= month)
                            .reduce((sum, entry) => sum + entry.km_traces, 0)
                    ),
                    backgroundColor: `rgba(${color}, 0.8)`,
                    borderColor: `rgba(${color}, 1)`,
                    borderWidth: 2,
                    fill: index === 0 ? 'origin' : `-${index}`,
                    tension: 0.4,
                    pointRadius: 0,
                };
            }),
    };
}

const ticks = { font: chartFont(11), color: CHART_COLORS.textLight };
const border = { color: CHART_COLORS.axis };

const options: ChartOptions<'line'> = {
    ...lineChartDefaults,
    events: [],
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    scales: {
        x: {
            type: 'time',
            time: { unit: 'month', displayFormats: { month: 'MMM yyyy' } },
            grid: { display: false },
            border,
            ticks: { ...ticks, maxTicksLimit: 8 },
        },
        y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: 'rgba(0, 0, 0, 0.05)' },
            border,
            ticks: { ...ticks, callback: (value) => `${value.toLocaleString()} km` },
        },
    },
};

export default function CoveragePreviewChart() {
    const { data, failed } = useCoverageData();
    const chartData = useMemo(() => data && buildData(data), [data]);

    return (
        <div className="h-[120px] w-full">
            {chartData ? (
                <Line
                    data={chartData}
                    options={options}
                    aria-label="Area chart of coverage over time, by country"
                />
            ) : (
                <ChartStatus failed={failed} />
            )}
        </div>
    );
}
