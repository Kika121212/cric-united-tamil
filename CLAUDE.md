# Cric United Tamil · T20 Universe
(Formerly "Cricket Time Machine"; renamed with the repo on 2026-12-03, so links to the old `cricket-time-machine` Pages address no longer work.)

One self-contained web page (men's and women's T20 from Cricsheet). Originally a Claude artifact; now a static website (deploy `site/` as-is, see Deploy).

## Layout
- `site/` – the built site. `index.html` (~620 KB) holds the page, the two small `core` chunks and the app script. All other data chunks live in `site/ch/<name>.bin` (raw gzip; `ld()` fetches them on first use and caches them). If you ever add a new inline `<script type="text/plain" id="ch-…">`, run `python tools/split_chunks.py` to move it out. Lazy data shards sit beside it: `ps/` (stats, ranking, planner, records, fastest-50/100 `e`, records `c`), `p/` + `wp/` (player profiles), `sc/` + `wsc/` (scorecards), `xi/` + `wxi/` (playing XI ratings).
- `src/app.js` – ALL app code (≈480 KB, one closure; functions are not on `window`). The `/* ---- uiNN */` markers show where each feature block begins. `src/blocks/` has the original source of the newest blocks (ui14–ui21) for reference; **edit `src/app.js` only**.
- `build.py` – splices `src/app.js` into `site/index.html` (the last `<script>` block). Run `python build.py` (on this Windows machine the command is `python`, not `python3`), then serve with `node tools/serve.mjs` (http://localhost:8765; also the `site` entry in `.claude/launch.json`). Don't use `python -m http.server` on Windows: it drops the connection near the end of the 9 MB index.html and the app hangs on "Loading…". build.py reads/writes UTF-8 with LF endings. `index.html` `<head>` (meta tags, favicon, manifest, theme pre-paint script) is edited in place; build.py only replaces the last `<script>`.
- `pipeline_scripts/` – Python that produced the data shards from the Cricsheet zip (`all_json.zip`, not included): `ap/qwar.py` (quality-adjusted WAR), `ap/xi.py` (playing-XI ratings), `ap/build.py` (IPL planner shard incl. last-season unretained `pool`), `ap/rec.py` (records, birthdays, fastest 50/100), `ap/squads.py` (IPL 2027 squads). Needs the raw data to re-run; most UI work does not. The scripts hard-code the original sandbox paths (`/mnt/user-data/...`) and depend on intermediate `.pkl`/`.npz` files that were not exported, so treat them as reference. `ap/squads_old.py` is superseded by `ap/squads.py`; `ap/splice.py` is the old sandbox splicer that `build.py` replaced.

## Main features and where they live (search app.js for these names)
Matches centre (`rMatches`, `mxCard`), Stories (`rStories`, `rOTD`, `rBday`), Teams, Players (`rPStats` boards `BOARDS.ps`, `PDEFS`), Venues, More (`rMore`: compare, overseas, **auction planner `rPlan`**, simulator, officials, match fingerprints `rFP`).
**IPL 2027 auction list rule (owner):** in the IPL planner, every suggestion (Who to buy, auto-fill, XI gap filler, Rising stars, Bargain radar, associate finds) must come only from the official auction list, in the role it gives. Data: `site/ps/mauc.txt` (`AUC`/`AUCM`, `apInAuc`, `apAucHTML`), built by `tools/auction/match_auction.py` from `tools/auction/ipl2027_auction_list.json` (extracted from the PDF with pdfplumber). Matching is by date of birth + surname; check `tools/auction/match_report.txt` after a new list. Reserve price is the floor for estimated prices.
Auction planner: `apLoad`, `apCalc`, `apCands`, `apXIBuild` (auto XI), `apXIRate`, **`apXIBoth`** (auto XI left, build-your-own right: `apMineHTML`, `apPlans`, `apSuggest`, `apSugHTML`), `apScoreAll` (squad score).

## Conventions / gotchas
- Data shards load with `ldPSF(kind)` from `ps/<m|w><kind>.txt` (base64 gzip JSON).
- `window._apdbg()` and `window._xdbg()` expose planner internals for tests.
- localStorage keys are versioned (`ap4|…`, `apmy4|…`); bump the number when squad data changes, or users keep a stale squad.
- **Design system lives in ui21** (`#ds21` stylesheet, kept last in `<head>` by a MutationObserver so it overrides the per-feature sheets). Theme "Stadium Night": floodlight indigo base, `--brand` cricket-ball crimson for actions/active states, `--accent` trophy gold for data highlights (bars, scores), `--night1/2/3` for the broadcast banner gradient (`.hbn`, `.pfh`, `.sb`). Other tokens: `--bg --card --card2 --ink --mute --line --brand-ink --accent-ink --gold --ring`. The top bar and footer are dark in both themes. Change tokens there rather than adding hex colours in features.
- **Fonts are variables**: `--fd` (Bebas Neue, display, one weight; `font-synthesis-weight:none` stops fake bold) and `--fb` (Source Sans 3). Every feature style uses `var(--fd)` / `var(--fb)`; don't write font names directly.
- **Team colours are data, not theme**: `BRAND` (team-name regex → colour), `bcol`, `pairCols`, `--t1/--t2`, `--tc`. Never recolour these. Gold `#F2B705` also means "six" in charts, so don't blanket-replace hexes.
- Theme: follows the OS; the header toggle stores `ctm_theme` and sets `html[data-theme]`.
- Layout: phone = bottom tab bar (`#bnav` in `<body>`); ≥1024px = `#bnav` moved into the top bar by `placeNav()` as broadcast tabs. `.subnav` is the full-width "Leagues" ticker. Content up to 1240px. Banner icons are SVG (`MENUS[v][0]`); emoji on section tabs are switched off.
- Routing: `#/players`, `#/women/stories`. ui21 wraps `open()` to push history, so back/forward work; default landing view is Matches.
- Python file I/O must pass `encoding='utf-8'` (Windows defaults to cp1252 and fails on this HTML).
- Test with Playwright (Chromium is preinstalled in Claude Code cloud sessions); Google Fonts are blocked offline and that is harmless.
- Rules the owner set: no new IPL squad inventions (use `ap/squads.py`); No. 3 slot = top-order batter; XI = 7 batters/all-rounders + 4 main bowlers, max 4 overseas.

## Adding new matches (Cricsheet update)
`tools/update/` appends matches from a newer Cricsheet `all_json.zip` without touching what is already on the site (last run 2026-12-04: +257 matches, data to 2026-12-02). Unzip to its own folder (e.g. `D:\Claude\cs_new`), then per gender (`m`, `w`) in a scratch work dir outside the repo:
1. `python -I tools/update/extract.py <json dir> <work dir> <m|w> site` (league keys learned from the site's own chunks; writes `new_ids.json`)
2. in the work dir run `pipeline_scripts/t20_build.py`, `t20_compact.py`, `t20_wp.py`, `t20_packs.py` (unchanged originals, relative paths)
3. `python -I tools/update/merge.py <work dir> <m|w> site [refresh_ids.json]` (run m then w, never in parallel: both rewrite `index.html`; the optional list replaces matches already on the site with the rerun version)
It updates the league chunks `ch/[w_]c_*.bin`, the inline core chunk, `ps/[m|w]x.txt` and `sc|wsc/`. Players are matched by Cricsheet registry id to the name the site already shows (Cricsheet renames players, e.g. Salil Arora → S Arora). **Not updated** (their pipeline inputs were never exported): player profiles `p/ wp/`, stats boards/ratings/WAR/records in `ps/`, XI ratings `xi/ wxi/`, `pmeta`, `grid`, `scout`, `lab`, `w2`, `ext`. New matches show "No team sheet is recorded" in Playing XI.

## Deploy
**Live:** https://kika121212.github.io/cric-united-tamil/ (GitHub Pages, repo `Kika121212/cric-united-tamil`). Every push to `main` redeploys via `.github/workflows/pages.yml`. This clone uses `http.sslBackend=schannel` (OpenSSL can't find the CA on this PC) and the noreply commit email; keep it that way so the personal email stays out of public history.
`site/` is the whole website; no build step on the host. Config ready for: GitHub Pages (`.github/workflows/pages.yml`, set Settings → Pages → Source: GitHub Actions), Netlify (`netlify.toml`), Vercel (`vercel.json`), Cloudflare Pages (output dir `site`). `site/_headers` sets cache and security headers on Netlify/Cloudflare. Data attribution to Cricsheet (ODC-BY) is in the footer and must stay. Social preview: `site/og.png` (1200×630, Cric United Tamil card) is rendered from `tools/og.html` with headless Edge (`msedge --headless=new --window-size=1200,630 --screenshot=… file:///…/tools/og.html`); og/twitter meta in `<head>` use absolute live URLs, so update them if the site address changes.

## Open ideas
Record watch, clutch/chase profile, team DNA over time, matchup scouting, auction value per crore, streaks, shareable daily story card. UI/UX polish is the next job: use the frontend-design skill on the planner XI builder, Stories (On this day, Birthdays) and the stats boards.
