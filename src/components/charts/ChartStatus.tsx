/**
 * ChartStatus.tsx
 *
 * What a chart shows while its data loads, or when it could not be loaded.
 */

interface ChartStatusProps {
    failed?: boolean;
}

export default function ChartStatus({ failed = false }: ChartStatusProps) {
    return (
        <div
            role="status"
            className={`flex h-full min-h-[120px] flex-col items-center justify-center rounded-xl border-2 border-dashed text-sm font-medium ${
                failed
                    ? 'border-[#e74c3c]/30 bg-[#e74c3c]/10 text-[#e74c3c]'
                    : 'border-primary/20 text-ink-light bg-white/30'
            }`}
        >
            {failed ? (
                '❌ Failed to load coverage data'
            ) : (
                <>
                    <span className="border-primary/20 border-t-primary mb-4 h-8 w-8 animate-spin rounded-full border-3" />
                    Loading data...
                </>
            )}
        </div>
    );
}
