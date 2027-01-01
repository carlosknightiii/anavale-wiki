# Supabase usage (egress): what happened, what was fixed, what to watch

Written 2026-12-27. The rules that follow from this are in CLAUDE.md section 9 ("Egress rules"). The rules are current; the numbers below are a record of that date.

## What happened
- Free plan limit: 5 GB cached egress per billing cycle. Cycle 05 Dec 2026 to 05 Jan 2027 reached 12.92 GB (258%). Regular (uncached) egress was 0.75 GB (15%).
- Supabase grace period ends 22 Jan 2027. After that, a project still over quota can have requests refused (HTTP 402).
- All of it was the anavale project.

| Chart day | Cached egress | Database data (uncached) | Commits on main (UTC day) |
|---|---|---|---|
| Dec 19 | 0.51 GB | 12 MB | 4 |
| Dec 20 | 1.13 GB | 68 MB | 12 |
| Dec 21 | 1.84 GB | 161 MB | 42 |
| Dec 22 | none shown | none shown | 0 |
| Dec 23 | 6.84 GB | 256 MB | 101 |
| Dec 24 | 0.96 GB | 14 MB | 3 |

These six days are 11.3 GB of the 12.9 GB. The chart days appear to be UTC (the commit pattern matches).

## Cause
**Most likely, not proven:** heavy build and test work re-downloading pictures.
- Cached egress is very probably pictures: database answers are not normally served from cache.
- Test screenshots from Dec 23 show local test builds full of real art. A fresh test browser has an empty cache, so each run can download every picture again. An earlier note that tests could not reach Supabase does not hold for these runs.
- At the time, pictures were larger, browsers kept them for only an hour, and lists loaded full size pictures.

**Could not be determined:** which files, how many times, or whose browser. The free plan keeps request records for 1 day only.

## What was fixed
| Fix | Where |
|---|---|
| Player photos are shrunk before upload | commit 2aed050 |
| New uploads are kept by browsers for a year | 2aed050 |
| Database pictures in most lists load only when near the screen | 2aed050 |
| DM Tools no longer fetches the same table twice at startup | 2aed050 |
| Small thumbnails (t1-thumb/) for list pictures | 8c2f381 |
| New uploads are WebP on every browser, including Safari (js/vendor/webp/) | b7234f6 |
| 358 existing pictures re-saved as WebP with thumbnails (37.6 MB to 20.4 MB; the 3 player photos about 5.5 MB to 0.2 MB). Database links switched. Originals kept, old links saved in the image_link_backup table | one-time job, then removed |
| Both storage buckets accept only images, 5 MB maximum (tested with real uploads) | Supabase bucket settings |
| 77 pictures that ship with the site (species and background portraits, calendar, town tiles, sheet icons) now load as WebP, 20.5 MB down to 2.4 MB | 2026-12-27 |
| Test browsers use placeholder pictures | CLAUDE.md, PR 177 |
| The 6 old picture links in maps/gobblewump-crossing.html now use the small WebP copies | 2026-12-27 |

## Looked at and not done
- **Asking for fewer columns:** a player wiki visit pulls about 410 KB of table data (compressed), so 5 GB is roughly 12,000 visits. Not worth the risk of blank spots.
- **Splitting long lists into pages:** could break search, little gain.
- **Supabase image resizing:** paid plan only.
- **Moving pictures to another provider:** not worth it at this size.

## Known gaps
- The PNG and JPG originals of pictures that ship with the site are kept in assets/. The pages load the WebP copies. A new site picture should be added as WebP.
- Original pictures are still in storage. Nothing in the database points at them.
- scripts/bulk-image-upload.mjs makes no thumbnails.
- A 1 pixel test file sits at character-photos/_limit-test/ok.png (the site key cannot delete it; remove it from the Supabase Storage page).

## How to check
1. Supabase dashboard, organization Usage page, "Cached Egress per day". Tap a bar for the date and size.
2. If a day is high, look **the same day** at the project's Observability, Storage report (last 24 hours) to see which files were requested. After a day those records are gone.
3. After 05 Jan 2027 the count restarts. Check a few days later.

## Picture size audit, 2027-01-01
Every page was loaded in a test browser that answered picture requests with grey stand-ins of the real dimensions (read from the first 64 bytes of each file, about 70 KB in all), and each picture's file size was compared with the box it fills.
- Fixed: DM Tools, character sheets (including the inventory) and the party hub now use the 400px copy wherever a picture shows at about 110px or less. In the test browser, unique storage bytes went from 10.2 to 3.1 MB on the sheets, 6.8 to 3.1 MB in DM Tools and 3.8 to 1.2 MB in the inventory.
- Fixed (DM, 2027-01-01): large wiki cards load an 800px copy from `t1-mid/`, through `anvMid()`. Page headers still load the 1200px file.
- Open: some pictures shipped with the site are larger than shown. GitHub Pages serves them, so they cost no Supabase egress.
- For a new place that shows a database picture small: wrap the address in `anvThumb()`.

## Pictures served by GitHub Pages
Why (DM, 2027-01-01): Supabase's free plan allows 5 GB of cached egress a month; GitHub Pages allows about 100 GB (soft limit), with a 1 GB published-site limit.

Database pictures live in `media/` on the website, so showing them costs no Supabase egress. Supabase keeps the originals of the older ones.
- **Adding a picture (Claude):** `python3 scripts/add-picture.py <file> <folder> <entry id>`, commit and publish, confirm the printed address loads, then set it on the row. Every version gets a new name.
- Web pages (DM Tools entry pictures and battle maps, player portraits) still upload to Supabase and keep working. The DM does not use the DM Tools upload.
- To move pictures that were uploaded from a web page: `node scripts/mirror-pictures.mjs copy`, publish, then `switch`. Hidden pictures are copied too (DM, 2027-01-01). Player portraits stay in Supabase.
- After `mirror-pictures.mjs copy`, run `python3 scripts/make-mid.py` for the 800px card copies. A missing one falls back to the full picture.
- `node scripts/mirror-pictures.mjs check` confirms every linked picture is in `media/`.
- If a website copy fails to load, `js/img-thumb.js` shows the Supabase picture when there is one.
