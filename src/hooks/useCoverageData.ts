/**
 * useCoverageData.ts
 *
 * The coverage data, for components that draw it. See loadCoverageData.
 */

'use client';

import { useEffect, useState } from 'react';
import { loadCoverageData, type CoverageEntry } from '@/lib/coverageData';

export function useCoverageData(): { data: CoverageEntry[] | null; failed: boolean } {
    const [data, setData] = useState<CoverageEntry[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let unmounted = false;
        loadCoverageData().then(
            (entries) => {
                if (!unmounted) setData(entries);
            },
            (error) => {
                console.error('Error loading coverage data:', error);
                if (!unmounted) setFailed(true);
            }
        );
        return () => {
            unmounted = true;
        };
    }, []);

    return { data, failed };
}
