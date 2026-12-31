/**
 * chunkedSource.ts
 *
 * Lets the pmtiles library read an archive that is stored as fixed-size chunks.
 * See tileArchives.ts for why the archives are cut up in the first place.
 */

import { FetchSource, type RangeResponse, type Source } from 'pmtiles';
import { CHUNK_BYTES, TILES_ORIGIN, type TileArchive, chunkKey } from './tileArchives';

export interface ChunkRange {
    index: number;
    /** Offset within the chunk, not within the archive. */
    offset: number;
    length: number;
}

/**
 * Translate a byte range of the archive into the chunk ranges that cover it.
 *
 * Almost always one. A tile that happens to sit across a boundary needs two.
 */
export function chunkRanges(archive: TileArchive, offset: number, length: number): ChunkRange[] {
    // The library opens every archive by asking for a fixed 16 KiB, without
    // knowing the size, so a range may legitimately run past the end.
    const end = Math.min(offset + length, archive.size);
    const ranges: ChunkRange[] = [];

    for (let position = offset; position < end; ) {
        const index = Math.floor(position / CHUNK_BYTES);
        const chunkEnd = Math.min((index + 1) * CHUNK_BYTES, end);
        ranges.push({
            index,
            offset: position - index * CHUNK_BYTES,
            length: chunkEnd - position,
        });
        position = chunkEnd;
    }

    return ranges;
}

export class ChunkedSource implements Source {
    constructor(private readonly archive: TileArchive) {}

    getKey(): string {
        return `${TILES_ORIGIN}/c/${this.archive.id}`;
    }

    // The library also passes the archive's ETag, to notice a file replaced
    // mid-session. Each chunk has its own ETag and is never replaced, so it is
    // left out here.
    async getBytes(offset: number, length: number, signal?: AbortSignal): Promise<RangeResponse> {
        const parts = await Promise.all(
            chunkRanges(this.archive, offset, length).map((range) => this.fetchRange(range, signal))
        );

        if (parts.length === 1) return { data: parts[0] };

        const data = new Uint8Array(parts.reduce((total, part) => total + part.byteLength, 0));
        let position = 0;
        for (const part of parts) {
            data.set(new Uint8Array(part), position);
            position += part.byteLength;
        }
        return { data: data.buffer };
    }

    /**
     * FetchSource rather than a bare fetch: it carries the library's workaround
     * for Chrome on Windows mishandling cached range responses.
     */
    private async fetchRange(range: ChunkRange, signal?: AbortSignal): Promise<ArrayBuffer> {
        const url = `${TILES_ORIGIN}/${chunkKey(this.archive, range.index)}`;
        const { data } = await new FetchSource(url).getBytes(range.offset, range.length, signal);

        // A short read would decode as a corrupt tile, or shift everything after
        // it when two chunks are joined.
        if (data.byteLength !== range.length) {
            throw new Error(`${url}: expected ${range.length} bytes, got ${data.byteLength}`);
        }
        return data;
    }
}
