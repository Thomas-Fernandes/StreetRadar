/**
 * CoverageBarList.tsx
 *
 * A scrollable list of horizontal bars, one per continent or country. Clicking
 * one selects it.
 */

import { formatNumber, type Metric } from '@/lib/coverageData';

const BAR_COLORS = [
    '155, 68, 52', // primary
    '51, 123, 129', // secondary
    '102, 102, 102', // grey
    '231, 76, 60', // red
    '52, 152, 219', // blue
    '46, 204, 113', // green
    '155, 89, 182', // purple
    '241, 196, 15', // yellow
];

interface CoverageBarListProps {
    title: string;
    /** What the bars are, in the plural: "continents". */
    unit: string;
    items: { name: string; total: number }[];
    metric: Metric;
    selected: string;
    onSelect: (name: string) => void;
    formatName?: (name: string) => string;
}

export default function CoverageBarList({
    title,
    unit,
    items,
    metric,
    selected,
    onSelect,
    formatName = (name) => name,
}: CoverageBarListProps) {
    // Sorted by total, so the first bar is the full width.
    const largest = items[0]?.total ?? 0;

    return (
        <div className="bg-background border-primary/10 flex h-full w-full flex-col rounded-xl border p-4 font-[family-name:var(--font-geist-sans,sans-serif)] leading-[1.6]">
            <div className="border-primary/10 mb-3 flex items-center justify-between border-b pb-2">
                <h4 className="text-primary text-sm leading-[1.6] font-bold">{title}</h4>
                <span className="text-ink-light text-xs leading-[1.6]">
                    {items.length} {unit}
                </span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 [scrollbar-color:var(--color-primary)_transparent] [scrollbar-width:thin]">
                {items.map(({ name, total }, index) => {
                    const isSelected = name === selected;
                    const color = BAR_COLORS[index % BAR_COLORS.length];

                    return (
                        <button
                            type="button"
                            key={name}
                            aria-pressed={isSelected}
                            onClick={() => onSelect(name)}
                            className={`mb-2 flex w-full cursor-pointer items-center rounded-md p-2 text-left transition-all duration-200 ${
                                isSelected
                                    ? 'bg-primary/10 border-primary/30 text-primary border-2 shadow-[0_2px_8px_rgba(155,68,52,0.2)]'
                                    : 'border-primary/10 text-ink border bg-white/50 hover:bg-white/80 hover:shadow-[0_2px_8px_rgba(155,68,52,0.15)]'
                            }`}
                        >
                            <span className="w-[120px] truncate text-xs leading-[1.6] font-bold">
                                {formatName(name)}
                            </span>
                            <span className="mx-3 h-4 flex-1 overflow-hidden rounded-lg bg-black/5">
                                <span
                                    className="block h-full rounded-lg border transition-all duration-300"
                                    style={{
                                        width: `${(total / largest) * 100}%`,
                                        backgroundColor: isSelected
                                            ? 'var(--color-primary)'
                                            : `rgba(${color}, 0.8)`,
                                        borderColor: isSelected
                                            ? 'var(--color-primary)'
                                            : `rgb(${color})`,
                                    }}
                                />
                            </span>
                            <span
                                className={`w-20 text-right text-[11px] leading-[1.6] ${isSelected ? '' : 'text-ink-light'}`}
                            >
                                {formatNumber(total, 1)}
                                {metric === 'panoramas' ? '' : ' km'}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
