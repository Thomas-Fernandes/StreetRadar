/**
 * TimelineChart.tsx
 *
 * Coverage over time as two lines: the running total, and what each month added.
 */

'use client';

import { useMemo } from 'react';
import type { ChartData, ChartOptions } from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
    formatCountry,
    monthDate,
    monthlyTotals,
    type CoverageEntry,
    type Metric,
} from '@/lib/coverageData';
import { CHART_COLORS, chartFont, lineChartDefaults } from './chartSetup';

interface TimelineChartProps {
    data: CoverageEntry[];
    metric: Metric;
    /** Country as written in the data, or '' for all of them. */
    country: string;
}

function buildData(
    data: CoverageEntry[],
    metric: Metric,
    country: string
): ChartData<'line', number[], Date> {
    const months = monthlyTotals(
        country ? data.filter((entry) => entry.country === country) : data,
        metric
    );
    const prefix = country ? `${formatCountry(country)} - ` : '';
    const isPanoramas = metric === 'panoramas';

    return {
        labels: months.map(({ month }) => monthDate(month)),
        datasets: [
            {
                label: `${prefix}${isPanoramas ? 'Total Panoramas' : 'Total Coverage'}`,
                data: months.map(({ cumulative }) => cumulative),
                borderColor: CHART_COLORS.primary,
                backgroundColor: 'rgba(155, 68, 52, 0.3)',
                fill: 'origin',
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 8,
                pointBackgroundColor: CHART_COLORS.background,
                pointBorderColor: CHART_COLORS.primary,
                pointBorderWidth: 2,
                pointHoverBackgroundColor: CHART_COLORS.primary,
                pointHoverBorderColor: CHART_COLORS.background,
                pointHoverBorderWidth: 3,
            },
            {
                label: `${prefix}${isPanoramas ? 'Monthly Panoramas' : 'Monthly Addition'}`,
                data: months.map(({ added }) => added),
                borderColor: CHART_COLORS.secondary,
                backgroundColor: 'rgba(51, 123, 129, 0.1)',
                fill: false,
                tension: 0.4,
                borderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: CHART_COLORS.background,
                pointBorderColor: CHART_COLORS.secondary,
                pointBorderWidth: 2,
                borderDash: [5, 5],
            },
        ],
    };
}

function buildOptions(metric: Metric): ChartOptions<'line'> {
    const unit = metric === 'panoramas' ? '' : ' km';
    const grid = { color: CHART_COLORS.axis };
    const border = { color: CHART_COLORS.axis };
    const ticks = { font: chartFont(11), color: CHART_COLORS.textLight };

    return {
        ...lineChartDefaults,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: {
                    font: chartFont(12),
                    color: CHART_COLORS.text,
                    padding: 15,
                    usePointStyle: true,
                    pointStyle: 'circle',
                },
            },
            tooltip: {
                backgroundColor: CHART_COLORS.background,
                titleColor: CHART_COLORS.primary,
                bodyColor: CHART_COLORS.text,
                borderColor: CHART_COLORS.primary,
                borderWidth: 1,
                cornerRadius: 8,
                titleFont: chartFont(14, 'bold'),
                bodyFont: chartFont(12),
                callbacks: {
                    title: ([item]) =>
                        new Date(item.parsed.x ?? 0).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                        }),
                    label: ({ dataset, parsed }) =>
                        `${dataset.label}: ${(parsed.y ?? 0).toLocaleString()}${unit}`,
                },
            },
        },
        scales: {
            x: {
                type: 'time',
                time: { unit: 'month', displayFormats: { month: 'MMM yyyy' } },
                grid,
                border,
                ticks: { ...ticks, maxTicksLimit: 10 },
            },
            y: {
                beginAtZero: true,
                grid,
                border,
                ticks: { ...ticks, callback: (value) => value.toLocaleString() + unit },
            },
        },
    };
}

export default function TimelineChart({ data, metric, country }: TimelineChartProps) {
    const chartData = useMemo(() => buildData(data, metric, country), [data, metric, country]);
    const options = useMemo(() => buildOptions(metric), [metric]);

    return (
        <div className="relative h-[calc(100%-50px)] w-full overflow-hidden py-2.5">
            <Line
                data={chartData}
                options={options}
                aria-label="Line chart of coverage over time, cumulative and per month"
            />
        </div>
    );
}
