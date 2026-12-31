# Runbook — the tile host, and why nobody can run up the R2 bill

## How it works

R2 bills every read. Cloudflare's cache absorbs repeated reads, but only for
files up to 512 MB, and the Apple, Naver and Já archives are 6.2 GB, 9.3 GB and
884 MB. Served whole, each request for a tile was a billable read.

So each archive is cut into 8 MiB chunks, 1,951 in total, named
`c/<archive id>/<4 digits>.bin`. The map asks for byte ranges of chunks
(`src/services/chunkedSource.ts`), and Cloudflare answers from its cache.

Three settings on the zone make that hold:

| Setting            | Where                         | What it does                                                           |
| ------------------ | ----------------------------- | ---------------------------------------------------------------------- |
| Cache rule         | `cloudflare/tiles-cache.json` | Keeps chunks for a year, and "not found" answers for a day             |
| WAF rule           | `cloudflare/tiles-waf.json`   | Blocks everything except plain requests for a chunk                    |
| Smart Tiered Cache | Zone setting                  | Data centers ask one shared cache before R2, instead of each asking R2 |

**The cache alone is not enough.** Cloudflare stores a separate copy for each
query string, each `Origin` header and each of a few `X-Forwarded-*` style
headers, so varying any of them forces a new R2 read every time. The Free plan
cannot change that. The WAF rule refuses those requests before they reach the
cache. Forging the allowed `Origin` gains nothing: it leads to the cached copy.

Only `GET` is allowed, because Cloudflare never caches `HEAD` or `OPTIONS` here
and each one reaches R2. Browsers do not need them: since Chrome 99, Firefox 117
and Safari 16, a simple `Range` request is sent without a preflight.

There is no rate limit on purpose. Fast browsing on a 4K screen was measured at
1,937 requests in 10 seconds, so a limit low enough to matter would block real
visitors.

This bounds the cost; it is not a hard spending cap, which Cloudflare does not
offer for R2. Cloudflare may drop a chunk from its cache early and read it
again, so keep the billing alert on.

## Setting it up

Order matters. A request for a chunk that is not uploaded yet gets its "not
found" answer cached for a day, so upload first. And the WAF rule blocks the
original archives, which the site uses until the new front end is live.

1.  Upload the chunks:

        node scripts/publish-tile-chunks.mjs apple
        node scripts/publish-tile-chunks.mjs naver
        node scripts/publish-tile-chunks.mjs ja

2.  Turn on the cache:

        cf rulesets create --zone streetradar.app --body "$(cat cloudflare/tiles-cache.json)"
        cf argo tiered-caching edit --zone streetradar.app --value on
        cf cache settings smart-tiered-cache edit --zone streetradar.app --value on

3.  Run this twice. The second answer must say `cf-cache-status: HIT`:

        curl -s -o /dev/null -D - -r 0-99 -H 'Origin: https://streetradar.app' \
            https://tiles.streetradar.app/c/apple-2506/0000.bin

4.  Deploy the front end and check the three layers on `/map`.

5.  Turn on the WAF rule. Tabs opened before step 4 lose the three layers until
    they are reloaded.

        cf rulesets create --zone streetradar.app --body "$(cat cloudflare/tiles-waf.json)"

6.  Check it. The command from step 3 must still return `206`. Each of these must
    return `403`: the same command with `-I` added, with `?x=1` added to the URL, with another
    `Origin`, with `-H 'X-Forwarded-Host: x'` added, and for `/tiles.pmtiles`.

`cf rulesets create` fails if the zone already has a rule of the same type. Add
the rule to the existing ruleset with `cf rulesets rules create` instead.

## Side effects of the WAF rule

- The three layers work on `streetradar.app` and `http://localhost:3000` only,
  not on Vercel preview URLs. Do not allow `*.vercel.app`: every made-up
  subdomain would be a new way around the cache.
- `latest.json` and `tiles/<provider>/…` are blocked on the public host as well.
  Reading them through the R2 API still works.

## Publishing new data

Chunks are cached for a year, so never overwrite them. In
`src/services/tileArchives.ts`, give the archive a new id of exactly 10
characters (`naver-2608`) with its new size, add that id to
`cloudflare/tiles-waf.json`, and update the live WAF rule. Then upload with
`--file <local archive>`, deploy, and delete the old chunks once nobody uses them.

The chunks of an archive, joined in order, are the archive itself:
`cat 0000.bin 0001.bin … > apple.pmtiles`.
