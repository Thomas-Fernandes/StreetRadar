# Runbook — a provider asks us to stop, or someone is mirroring the tiles

Two separate situations. The first is urgent and fully automated. The second is
mostly handled already.

---

## 1. A provider asks us to stop

Expected form: a polite email, or a GitHub DMCA notice. Not a lawsuit — across
all 21,668 GitHub DMCA notices from 2013 to 2026 there is not one from Google,
Apple, Microsoft, Mapbox, HERE or TomTom about map scraping. Yandex is the
outlier that has acted before, via an automated brand-monitoring contractor.

**Do this first, before replying.** It takes about a minute and makes the reply
easy to write.

1.  In Vercel → Project → Settings → Environment Variables, set

        NEXT_PUBLIC_DISABLED_PROVIDERS = ja

    Comma-separated for several: `ja,naver`. Valid ids are exactly the `id`
    values in `src/lib/site.ts`: `google`, `apple`, `bing`, `yandex`, `naver`,
    `ja`.

2.  Redeploy (Vercel → Deployments → ⋯ → Redeploy). The variable is inlined into
    the client bundle at build time, so a redeploy is required — restarting is
    not enough.

3.  Confirm. The provider must be gone from all of these:

        curl -s https://streetradar.app/map | grep -c 'Já'          # expect 0
        curl -s https://streetradar.app/     | grep -c 'Já'          # expect 0

    And in a browser on `/map`, the layer control should no longer list it.

What the switch covers, verified in a browser both ways:

- the layer control, and the layer component is not mounted at all — so not one
  tile request can originate from the site
- the click-detection query, filtered separately rather than trusting the layer
  state
- the URL hash: an old shared permalink naming the provider has it stripped, so
  it cannot be switched back on
- the home page and `/map` provider lists
- the meta description, Open Graph card and JSON-LD — the strings that search
  engines and social platforms cache, and therefore outlive the deploy

4. Only then, stop the collector. Nothing in `streetradar-data-engine` runs on a
   schedule, so there is no job to cancel — just do not run
   `scripts/<provider>/collect_data.py` again.

5. The stored data is a separate decision from serving it. Disabling the
   provider stops the site requesting the tiles, but they stay on R2 and remain
   publicly downloadable. If the request was to remove the data, delete the
   archive's chunks (`c/<archive id>/`) from the bucket, then purge `tiles.streetradar.app` from the Cloudflare cache. Without the purge,
   Cloudflare can keep serving the chunks for up to a year.

---

## 2. Someone is mirroring the tiles

The original archives are no longer on R2. The site reads chunks from
`tiles.streetradar.app`, and a WAF rule blocks every other request to that host.
`RUNBOOK-tiles.md` describes the rule and how to change it.

What that does and does not do:

- Other websites cannot embed the tiles: a browser sends their own `Origin`, and
  the rule blocks it.
- It bounds what a mirror can cost us, since repeated reads come from the cache.
- It does **not** stop someone determined. `Origin` is one `-H` flag away from
  forged, and all 1,951 chunks can then be downloaded. The map has to be able to
  read them, so nothing at the edge fully prevents that.
- There is no per-IP rate limit. Fast browsing reached 1,937 requests in 10
  seconds on a 4K screen, so a useful limit would block real visitors.

The bucket's Public Development URL (`pub-<hash>.r2.dev`) must stay **disabled**
in R2 → bucket → Settings. If it is on, it bypasses the cache and the WAF rule
entirely.
