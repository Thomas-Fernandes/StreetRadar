/**
 * chartSetup.ts
 *
 * Registers the parts of Chart.js the line charts use, and the styles they have
 * in common. Importing this file is what pulls Chart.js into a page, so nothing
 * that is always on screen in the map should.
 */

import {
    Chart,
    Filler,
    Legend,
    LinearScale,
    LineElement,
    PointElement,
    TimeScale,
    Tooltip,
} from 'chart.js';
import 'chartjs-adapter-date-fns';

Chart.register(Filler, Legend, LinearScale, LineElement, PointElement, TimeScale, Tooltip);

/** The palette of globals.css. A canvas cannot read CSS variables. */
export const CHART_COLORS = {
    primary: '#9b4434',
    secondary: '#337b81',
    background: '#fefbf1',
    text: '#333333',
    textLight: '#666666',
    axis: 'rgba(0, 0, 0, 0.1)',
};

export function chartFont(size: number, weight: 'normal' | 'bold' = 'normal') {
    return { family: 'var(--font-geist-sans, sans-serif)', size, weight };
}

export const lineChartDefaults = {
    responsive: true,
    elements: {
        line: { borderJoinStyle: 'round', borderCapStyle: 'round' },
    },
} as const;
