# Full rebuild of the derived data (profiles, stats boards, ratings, WAR, records, XI, planner)

Done on 2026-12-06 after the Cricsheet update (to 2026-12-02). It reruns the original
`pipeline_scripts/` on the full match set, while keeping every player's existing id `g`
(planner squads, `mauc`, saved squads all depend on it).

Inputs: the tools/update work dirs (`cs_work/m`, `cs_work/w2`; women must be extracted with the
current `extract.py`, which also keeps the 17 `wi_*.json` WCPL/T20 Blaze matches under their site ids).

1. `python -I tools/rebuild/setup.py m` and `python -I tools/rebuild/setup.py w <cs_work/w2>`
   rebuilds compact/maps/names in `D:/Claude/rb/<g>` with the player order the site used: first-appearance
   order without the new matches (= old pmeta order; only renames differ, site spellings kept), then new players.
   Because profile.py's `g` is the rank among batters/bowlers/non-strikers, P index == g for every player.
2. In each dir run `pipeline_scripts/t20_packs.py`; move m to `rb/out/pipeline`, w to `rb/out/wpipe`
   (hard-link every `t20_*` as `w20_*` there).
3. `python -I tools/rebuild/mksty.py` (from `rb/`): styles_m/w.pkl rebuilt from the site's own `ps/ms.txt`,
   `ps/ws.txt` (hand, bowling type, role, country, DOB). The original players.pkl/styles inputs were never exported;
   new players therefore have no style.
4. `bash tools/rebuild/prepare.sh <repo> D:/Claude/rb "D:/Download/all_json (2).zip"`
5. Per gender: scout (women: `pipeline_scripts/scout_w.py`, lower thresholds that reproduce the original
   women's counts; rename to `wscout_b64.txt`), `t20_ratings.py`, `ap/qwar.py <t20|w20> <dir> prof/<g>/rk_b64.txt`,
   `profile.py <g>`, then `bash tools/rebuild/runall.sh <g>` (ps, dna, extra, pq, mu, vn, mx, rec, xi, lab, w2, ext;
   women use `world2_w.py` with women's home leagues). Planner: `ap/build.py` in `rb/out/pipeline`
   (squad ids pinned to the live `ps/ma.txt`). Officials: `off_all.py` in `cs_work/m` and `cs_work/w2`.
6. Check: `cmp_p.py <g>` (every old innings row must survive; only the win-prob swing, team index and newly
   known fielders may differ), `cmp_all.py <g>` (same shape as live), then `python -I tools/rebuild/install.py`
   and `audit_p.py <g>` (career runs/balls/innings/wickets vs raw JSON for every player in the new matches).
7. `node tools/profile/build_bench.mjs` from the repo: benchmarks for the profile's Strengths & weaknesses tab
   (`site/ps/msw.txt`, `wsw.txt`).

`ps/mx.txt` stays as written by tools/update/merge.py (same rows). Win-probability swings shift slightly
on old matches because t20_wp.py refits the model on the larger set.
