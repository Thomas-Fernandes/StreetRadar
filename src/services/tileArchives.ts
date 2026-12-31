/**
 * tileArchives.ts
 *
 * The PMTiles archives we host, and how each one is cut into chunks on R2.
 *
 * Cloudflare only caches files up to 512 MB, and all three archives are larger.
 * Served whole, every tile is a billable R2 read. Cut into 8 MiB files they are
 * cacheable, so the number of reads is bounded by the number of chunks rather
 * than by the number of requests anyone cares to send.
 *
 * Shared by the map and by scripts/publish-tile-chunks.mjs, which runs this file
 * directly in Node: keep it to type annotations that can simply be stripped.
 */

export const TILES_ORIGIN = 'https://tiles.streetradar.app';

/** Changing this means republishing every archive under a new id. */
export const CHUNK_BYTES = 8 * 1024 * 1024;

export interface TileArchive {
    /**
     * Folder name on R2: provider and data month. Chunks are cached for a year,
     * so new data needs a new id, never an overwrite.
     *
     * The WAF rule on the tile host lists these ids and relies on them being
     * exactly 10 characters. See docs/RUNBOOK-tiles.md before adding one.
     */
    id: string;
    /** The original archive in the bucket, which the chunks are cut from. */
    sourceKey: string;
    /** Size of the original archive in bytes. */
    size: number;
}

export const TILE_ARCHIVES = {
    apple: { id: 'apple-2506', sourceKey: 'tiles.pmtiles', size: 6_221_493_285 },
    naver: { id: 'naver-2509', sourceKey: 'naver.pmtiles', size: 9_252_567_760 },
    ja: { id: 'ja360-2509', sourceKey: 'ja360.pmtiles', size: 884_115_233 },
} satisfies Record<string, TileArchive>;

export function chunkCount(archive: TileArchive): number {
    return Math.ceil(archive.size / CHUNK_BYTES);
}

/** R2 object key of one chunk, e.g. `c/apple-2506/0042.bin`. */
export function chunkKey(archive: TileArchive, index: number): string {
    return `c/${archive.id}/${String(index).padStart(4, '0')}.bin`;
}
