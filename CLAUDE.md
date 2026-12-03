# Cricket Time Machine · T20 World

One self-contained web page (men's and women's T20 from Cricsheet). Published as a Claude artifact; this folder lets you keep working on it in Claude Code.

## Layout
- `site/` – the built site. `index.html` holds the page, inlined data chunks and the app script. Lazy data shards sit beside it: `ps/` (stats, ranking, planner, records, fastest-50/100 `e`, records `c`), `p/` + `wp/` (player profiles), `sc/` + `wsc/` (scorecards), `xi/` + `wxi/` (playing XI ratings).
- `src/app.js` – ALL app code (≈480 KB, one closure; functions are not on `window`). The `/* ---- uiNN */` markers show where each feature block begins. `src/blocks/` has the original source of the newest blocks (ui14–ui20) for reference; **edit `src/app.js` only**.
- `build.py` – splices `src/app.js` into `site/index.html` (the last `<script>` block). Run `python build.py`, then `cd site; python -m http.server 8765` (on this Windows machine the command is `python`, not `python3`; elsewhere use `python3`). It reads/writes UTF-8 with LF endings, so it is safe on Windows.
- `pipeline_scripts/` – Python that produced the data shards from the Cricsheet zip (`all_json.zip`, not included): `ap/qwar.py` (quality-adjusted WAR), `ap/xi.py` (playing-XI ratings), `ap/build.py` (IPL planner shard incl. last-season unretained `pool`), `ap/rec.py` (records, birthdays, fastest 50/100), `ap/squads.py` (IPL 2027 squads). Needs the raw data to re-run; most UI work does not. The scripts hard-code the original sandbox paths (`/mnt/user-data/...`) and depend on intermediate `.pkl`/`.npz` files that were not exported, so treat them as reference. `ap/squads_old.py` is superseded by `ap/squads.py`; `ap/splice.py` is the old sandbox splicer that `build.py` replaced.

## Main features and where they live (search app.js for these names)
Matches centre (`rMatches`, `mxCard`), Stories (`rStories`, `rOTD`, `rBday`), Teams, Players (`rPStats` boards `BOARDS.ps`, `PDEFS`), Venues, More (`rMore`: compare, overseas, **auction planner `rPlan`**, simulator, officials, match fingerprints `rFP`).
Auction planner: `apLoad`, `apCalc`, `apCands`, `apXIBuild` (auto XI), `apXIRate`, **`apXIBoth`** (auto XI left, build-your-own right: `apMineHTML`, `apPlans`, `apSuggest`, `apSugHTML`), `apScoreAll` (squad score).

## Conventions / gotchas
- Data shards load with `ldPSF(kind)` from `ps/<m|w><kind>.txt` (base64 gzip JSON).
- `window._apdbg()` and `window._xdbg()` expose planner internals for tests.
- localStorage keys are versioned (`ap3|…`, `apmy3|…`); bump the number when squad data changes, or users keep a stale squad.
- Colours use CSS variables (`--card`, `--ink`, `--line`, `--accent`); dark mode via `prefers-color-scheme`. Keep native `<select>` backgrounds explicit.
- Python file I/O must pass `encoding='utf-8'` (Windows defaults to cp1252 and fails on this HTML).
- Test with Playwright (Chromium is preinstalled in Claude Code cloud sessions); Google Fonts are blocked offline and that is harmless.
- Rules the owner set: no new IPL squad inventions (use `ap/squads.py`); No. 3 slot = top-order batter; XI = 7 batters/all-rounders + 4 main bowlers, max 4 overseas.

## Open ideas
Record watch, clutch/chase profile, team DNA over time, matchup scouting, auction value per crore, streaks, shareable daily story card. UI/UX polish is the next job: use the frontend-design skill on the planner XI builder, Stories (On this day, Birthdays) and the stats boards.
