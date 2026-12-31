/**
 * Cut a PMTiles archive into chunks and upload them to R2.
 *
 *     node scripts/publish-tile-chunks.mjs <apple|naver|ja> [--file <archive>] [--dry-run]
 *
 * Without --file, the archive is read from the tile host. That stops working
 * once the WAF rule in docs/RUNBOOK-tiles.md is on, since the rule blocks the
 * original archives; pass a local copy instead.
 *
 * Safe to interrupt: running it again uploads only what is missing. Needs the
 * `cf` CLI, signed in, and Node 22.18 or later.
 */

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import {
    CHUNK_BYTES,
    TILES_ORIGIN,
    TILE_ARCHIVES,
    chunkCount,
    chunkKey,
} from '../src/services/tileArchives.ts';

const BUCKET = 'streetradar-tiles';

// The Cloudflare API allows 4 requests per second. Each upload takes longer than
// a second, so four at a time stays under it.
const CONCURRENCY = 4;
const ATTEMPTS = 3;

const run = promisify(execFile);
const log = (line) => process.stdout.write(`${line}\n`);

async function cf(...args) {
    const { stdout } = await run('cf', args, { maxBuffer: 64 * 1024 * 1024 });
    return JSON.parse(stdout);
}

/** Sizes of the chunks already in the bucket, by key. */
async function listPublished(archive) {
    const published = new Map();
    const prefix = `c/${archive.id}/`;
    let startAfter = prefix;
    for (;;) {
        const page = await cf(
            ...['r2', 'objects', 'list', '--bucket-name', BUCKET, '--prefix', prefix],
            ...['--per-page', '1000', '--start-after', startAfter]
        );
        if (page.length === 0) return published;
        for (const object of page) published.set(object.key, object.size);
        startAfter = page.at(-1).key;
    }
}

async function openFile(path, archive) {
    const file = await open(path);
    const { size } = await file.stat();
    if (size !== archive.size) {
        throw new Error(`${path} is ${size} bytes, tileArchives.ts says ${archive.size}`);
    }
    return async (offset, length) => {
        const { buffer, bytesRead } = await file.read(Buffer.alloc(length), 0, length, offset);
        return buffer.subarray(0, bytesRead);
    };
}

function openRemote(archive) {
    const url = `${TILES_ORIGIN}/${archive.sourceKey}`;
    return async (offset, length) => {
        const response = await fetch(url, {
            headers: { range: `bytes=${offset}-${offset + length - 1}` },
        });
        const expected = `bytes ${offset}-${offset + length - 1}/${archive.size}`;
        const actual = response.headers.get('content-range');
        if (response.status !== 206 || actual !== expected) {
            await response.body?.cancel();
            throw new Error(`${url}: HTTP ${response.status}, range ${actual} (want ${expected})`);
        }
        return Buffer.from(await response.arrayBuffer());
    };
}

async function publishChunk(archive, index, read, directory) {
    const offset = index * CHUNK_BYTES;
    const length = Math.min(CHUNK_BYTES, archive.size - offset);
    const body = await read(offset, length);
    if (body.length !== length) throw new Error(`read ${body.length} bytes, want ${length}`);

    const path = join(directory, `${index}.bin`);
    await writeFile(path, body);
    try {
        const uploaded = await cf(
            ...['r2', 'objects', 'put', chunkKey(archive, index), '--bucket-name', BUCKET],
            ...['--content-type', 'application/octet-stream', '--file', path]
        );
        // For a single-part upload, the ETag is the MD5 of what R2 stored.
        const md5 = createHash('md5').update(body).digest('hex');
        if (uploaded.etag?.replaceAll('"', '') !== md5) {
            throw new Error(`stored ETag ${uploaded.etag} does not match MD5 ${md5}`);
        }
    } finally {
        await rm(path, { force: true });
    }
}

async function withRetries(label, task) {
    for (let attempt = 1; ; attempt++) {
        try {
            return await task();
        } catch (error) {
            if (attempt === ATTEMPTS) throw new Error(`${label}: ${error.message}`);
            await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
        }
    }
}

const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { file: { type: 'string' }, 'dry-run': { type: 'boolean' } },
});
const archive = Object.hasOwn(TILE_ARCHIVES, positionals[0] ?? '')
    ? TILE_ARCHIVES[positionals[0]]
    : null;
if (!archive || positionals.length !== 1) {
    console.error(
        `Usage: publish-tile-chunks.mjs <${Object.keys(TILE_ARCHIVES).join('|')}> [--file <archive>] [--dry-run]`
    );
    process.exit(1);
}

const published = await listPublished(archive);
const total = chunkCount(archive);
const missing = [];
for (let index = 0; index < total; index++) {
    const size = Math.min(CHUNK_BYTES, archive.size - index * CHUNK_BYTES);
    if (published.get(chunkKey(archive, index)) !== size) missing.push(index);
}
log(`${archive.id}: ${total} chunks, ${total - missing.length} already on R2`);

if (!values['dry-run'] && missing.length > 0) {
    const read = values.file ? await openFile(values.file, archive) : openRemote(archive);
    const directory = await mkdtemp(join(tmpdir(), 'tile-chunks-'));
    const queue = missing.values();
    let done = 0;
    try {
        await Promise.all(
            Array.from({ length: CONCURRENCY }, async () => {
                for (const index of queue) {
                    await withRetries(chunkKey(archive, index), () =>
                        publishChunk(archive, index, read, directory)
                    );
                    done++;
                    if (done % 25 === 0 || done === missing.length) {
                        log(`${done}/${missing.length} uploaded`);
                    }
                }
            })
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
}
