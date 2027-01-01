/**
 * StatisticsPanel.tsx
 *
 * Component for displaying coverage statistics on the map.
 * Shows total coverage, provider breakdown, and filtering options.
 */

'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import ChartStatus from '@/components/charts/ChartStatus';
import { useCoverageData } from '@/hooks/useCoverageData';
import { formatNumber, total } from '@/lib/coverageData';

// Chart.js is only worth downloading once someone opens the panel.
const loading = () => <ChartStatus />;
const CoveragePreviewChart = dynamic(() => import('@/components/charts/CoveragePreviewChart'), {
    ssr: false,
    loading,
});
const CoverageChartWithControls = dynamic(
    () => import('@/components/charts/CoverageChartWithControls'),
    { ssr: false, loading }
);

/** The data covers Apple only, so the others have nothing to show yet. */
const PROVIDERS = [
    { id: 'google', name: 'Google' },
    { id: 'bing', name: 'Bing' },
    { id: 'apple', name: 'Apple' },
    { id: 'yandex', name: 'Yandex' },
];

interface StatisticsPanelProps {
    isOpen: boolean;
    onToggle: () => void;
}

/** Totals, loaded when the panel opens. */
function CoverageTotals() {
    const { data, failed } = useCoverageData();
    const waiting = failed ? 'Error' : 'Loading...';
    const kilometers = data ? `${formatNumber(total(data, 'distance'))} km` : waiting;
    const panoramas = data ? formatNumber(total(data, 'panoramas')) : waiting;

    return (
        <>
            <div className="stats-section">
                <h3 className="stats-section-title">Total Coverage</h3>
                <div className="stats-metrics">
                    <div className="stat-item">
                        <span className="stat-label">Total Kilometers</span>
                        <span className="stat-value">{kilometers}</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-label">Panorama Count</span>
                        <span className="stat-value">{panoramas}</span>
                    </div>
                </div>
            </div>

            <div className="stats-section">
                <h3 className="stats-section-title">Provider Breakdown</h3>
                <div className="provider-stats">
                    {PROVIDERS.map(({ id, name }) => (
                        <div key={id} className="provider-stat-item">
                            <div className="provider-stat-header">
                                <span className={`provider-color-indicator ${id}`}></span>
                                <span className="provider-stat-name">{name}</span>
                            </div>
                            <span className="provider-stat-value">
                                {id === 'apple' ? kilometers : 'Coming Soon'}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

/**
 * Statistics panel component that displays coverage metrics and analytics
 */
export default function StatisticsPanel({ isOpen, onToggle }: StatisticsPanelProps) {
    const [isChartModalOpen, setIsChartModalOpen] = useState<boolean>(false);
    const [isModalClosing, setIsModalClosing] = useState<boolean>(false);

    // Toggle chart modal
    const toggleChartsExpansion = () => {
        if (isChartModalOpen) {
            // Start closing animation
            setIsModalClosing(true);
            // After animation duration, actually close the modal
            setTimeout(() => {
                setIsChartModalOpen(false);
                setIsModalClosing(false);
            }, 300); // Match the CSS animation duration
        } else {
            setIsChartModalOpen(true);
        }
    };

    // Add/remove body class when chart modal opens/closes
    useEffect(() => {
        if (isChartModalOpen) {
            document.body.classList.add('chart-modal-open');
        } else {
            document.body.classList.remove('chart-modal-open');
        }

        // Cleanup on unmount
        return () => {
            document.body.classList.remove('chart-modal-open');
        };
    }, [isChartModalOpen]);

    return (
        <>
            {/* Statistics button - shows when panel is closed */}
            {!isOpen && (
                <div className="statistics-button-container">
                    <button
                        className="statistics-button"
                        onClick={onToggle}
                        title="Open Statistics Panel"
                    >
                        📊
                    </button>
                    <div className="statistics-button-tooltip">Statistics</div>
                </div>
            )}

            {/* Statistics panel */}
            <div className={`statistics-panel ${isOpen ? 'open' : ''}`}>
                <div
                    className={`statistics-panel-header ${isOpen ? '' : 'collapsed'}`}
                    onClick={onToggle}
                >
                    <div className="header-icon-container">
                        <span className="header-stats-icon">📊</span>
                        <span>Statistics</span>
                    </div>
                    <span className={`arrow-icon ${isOpen ? '' : 'collapsed'}`}></span>
                </div>

                {isOpen && (
                    <div className="statistics-container">
                        <CoverageTotals />

                        {/* Charts Section */}
                        <div className="stats-section charts-section">
                            <h3 className="stats-section-title">Coverage Trends</h3>
                            <div
                                className="chart-preview"
                                onClick={toggleChartsExpansion}
                                title="Click to view chart in full screen"
                            >
                                <div className="chart-preview-content">
                                    <CoveragePreviewChart />
                                    <div className="chart-expand-hint">Click to expand</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Chart Modal */}
                {isChartModalOpen && (
                    <div
                        className={`chart-modal-overlay ${isModalClosing ? 'closing' : ''}`}
                        onClick={toggleChartsExpansion}
                    >
                        <div
                            className={`chart-modal-content ${isModalClosing ? 'closing' : ''}`}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="chart-modal-header">
                                <h2 className="chart-modal-title">Coverage Trends</h2>
                                <button
                                    className="chart-modal-close"
                                    onClick={toggleChartsExpansion}
                                    title="Close chart"
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="chart-modal-body">
                                <div
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        minHeight: 0,
                                    }}
                                >
                                    <CoverageChartWithControls />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
