import { afterEach, describe, expect, it, vi } from 'vitest';
import wafRules from '../../cloudflare/tiles-waf.json';
import { ChunkedSource, chunkRanges } from './chunkedSource';
import { CHUNK_BYTES, TILE_ARCHIVES, type TileArchive, chunkCount, chunkKey } from './tileArchives';

/** Two full chunks and a short one. */
const archive: TileArchive = {
    id: 'test0-0000',
    sourceKey: 'test.pmtiles',
    size: 2 * CHUNK_BYTES + 100,
};

/** A byte whose value depends on its position in the archive. */
const byteAt = (position: number) => (position * 31 + Math.floor(position / 251)) % 256;

const expectedBytes = (offset: number, length: number) =>
    Uint8Array.from({ length }, (_, i) => byteAt(offset + i));

/** Stands in for the tile host: serves ranges of chunks, and records the URLs. */
function serveChunks(respond?: (body: Uint8Array<ArrayBuffer>) => Response) {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
        urls.push(url);
        const index = Number(/(\d{4})\.bin$/.exec(url)![1]);
        const [, from, to] = /bytes=(\d+)-(\d+)/.exec(new Headers(init.headers).get('range')!)!;
        const chunkEnd = Math.min((index + 1) * CHUNK_BYTES, archive.size);
        const start = index * CHUNK_BYTES + Number(from);
        const end = Math.min(index * CHUNK_BYTES + Number(to) + 1, chunkEnd);
        const body = expectedBytes(start, end - start);
        return respond ? respond(body) : new Response(body, { status: 206 });
    });
    return urls;
}

afterEach(() => vi.unstubAllGlobals());

describe('chunkRanges', () => {
    it('maps a range inside one chunk to that chunk', () => {
        expect(chunkRanges(archive, CHUNK_BYTES + 5, 10)).toEqual([
            { index: 1, offset: 5, length: 10 },
        ]);
    });

    it('does not touch the next chunk when a range ends exactly on the boundary', () => {
        expect(chunkRanges(archive, CHUNK_BYTES - 10, 10)).toEqual([
            { index: 0, offset: CHUNK_BYTES - 10, length: 10 },
        ]);
    });

    it('splits a range that crosses a boundary', () => {
        expect(chunkRanges(archive, CHUNK_BYTES - 3, 10)).toEqual([
            { index: 0, offset: CHUNK_BYTES - 3, length: 3 },
            { index: 1, offset: 0, length: 7 },
        ]);
    });

    it('covers every chunk of a range longer than one', () => {
        expect(chunkRanges(archive, 0, archive.size).map((r) => r.length)).toEqual([
            CHUNK_BYTES,
            CHUNK_BYTES,
            100,
        ]);
    });

    it('stops at the end of the archive', () => {
        expect(chunkRanges(archive, 2 * CHUNK_BYTES, 16384)).toEqual([
            { index: 2, offset: 0, length: 100 },
        ]);
    });
});

describe('ChunkedSource', () => {
    it('reads one chunk for a range that fits in it', async () => {
        const urls = serveChunks();
        const { data } = await new ChunkedSource(archive).getBytes(1000, 50);

        expect(new Uint8Array(data)).toEqual(expectedBytes(1000, 50));
        expect(urls).toEqual(['https://tiles.streetradar.app/c/test0-0000/0000.bin']);
    });

    it('joins the pieces in order across a boundary', async () => {
        const urls = serveChunks();
        const { data } = await new ChunkedSource(archive).getBytes(CHUNK_BYTES - 20, 50);

        expect(new Uint8Array(data)).toEqual(expectedBytes(CHUNK_BYTES - 20, 50));
        expect(urls).toHaveLength(2);
    });

    it('rejects a short response instead of returning a corrupt tile', async () => {
        serveChunks((body) => new Response(body.slice(1), { status: 206 }));
        await expect(new ChunkedSource(archive).getBytes(0, 50)).rejects.toThrow('expected 50');
    });

    it('rejects when the chunk is missing', async () => {
        serveChunks(() => new Response('not found', { status: 404 }));
        await expect(new ChunkedSource(archive).getBytes(0, 50)).rejects.toThrow('404');
    });
});

describe('published archives', () => {
    // The WAF rule lists the ids and matches paths by position. A path it does not
    // expect would be blocked in production and nowhere else.
    it.each(Object.values(TILE_ARCHIVES))('$id fits the path the WAF rule allows', (published) => {
        expect(published.id).toHaveLength(10);
        const last = chunkCount(published) - 1;
        expect(last).toBeLessThan(2000);
        expect(`/${chunkKey(published, last)}`).toMatch(/^\/c\/[a-z0-9-]{10}\/[01]\d{3}\.bin$/);
        expect(wafRules.rules[0].expression).toContain(`"/c/${published.id}/"`);
    });
});
