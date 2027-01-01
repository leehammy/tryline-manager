# Rugby League factual data pack — 2027 provisional pre-season

## What may be redistributed

- **roster-pack.json** and **roster-pack.js** are the same factual database adaptation. This data adaptation is licensed under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**, https://creativecommons.org/licenses/by-sa/4.0/ (legal code: https://creativecommons.org/licenses/by-sa/4.0/legalcode).
- Authors: contributors to English Wikipedia, credited through each club/source page's revision links and each player career source revision (see the data). This is an adaptation into machine-readable JSON with normalised fields, filtered rows and separate historical statistics. Redistribution must preserve attribution, change notice, and the same licence for the data adaptation.
- Wikimedia's own reuse guidance: https://foundation.wikimedia.org/wiki/Legal:Wikimedia_Developer_App_Guidelines/en
- Wikidata structured facts (where a Wikidata ID/source is included) are **CC0 1.0 Universal**: https://www.wikidata.org/wiki/Wikidata:Licensing and https://creativecommons.org/publicdomain/zero/1.0/. They are attributed as a courtesy. No logo, photograph, article prose, commentary, player portrait, game asset or licensed third-party performance feed is included.
- This data licence applies only to these roster/data files and adaptations of them, not independently authored game code. The game should provide an About/credits link to this file and the data licence; do not imply endorsement, affiliation with any rugby league organisation, club or Wikimedia.
- Do not use league logos/club crests from Wikipedia: they may not be free artwork. Name references identify clubs and people for simulation only. Verify trademark and game distribution requirements separately before any wider commercial publication.
- Official Super League pages used only to cross-check factual team identities, prior standings, and calibration; no scrape or copy of a proprietary performance database into this pack. See https://www.superleague.co.uk/about and https://www.superleague.co.uk/. Rugby League Project and Stats Perform rich player feeds are valuable but their redistribution rights were not confirmed; they were not imported directly.

## Provenance and accuracy

Snapshot retrieved 31 December 2026. Club membership is the announced 15-club 2027 Super League (official About page). Fourteen squad tables are labelled 2027; Wigan Warriors' source was an intentionally empty 2027 template pending confirmation, so a specifically labelled 2026 squad fallback is included. The player records are **provisional**, not an official registration list. Templates with no date or source are not independently confirmed. A source revision timestamp is not necessarily the squad's as-of date.

For current player identity, squad number, position(s), and sporting country, each club has its exact source revision permalink; positions are converted to the standard game codes, and nationality means sporting affiliation/flag from the template, not citizenship. No blank squad number or unknown position is invented. Duplicates spanning clubs are reconciled only when a 2027 membership supersedes Wigan's 2026 fallback; conflicting simultaneous claims are withheld and recorded in membershipConflicts.

Date of birth and age: from exact Wikidata dates where available (CC0); where player biography infobox supplies an exact birthday, that is attributed as CC BY-SA with the biography revision. Age is calculated at 1 January 2027 and null if unavailable. No inferred age, value, wage, personality, potential, fitness, injury status or game ability is part of the data.

Historical player statistics: Wikimedia biography infoboxes, only numeric explicitly reported club stints. These may be incomplete/stale: dates from the infobox's explicit update field are preserved if available, source revision timestamp separately. Do not present as a verified full or current player season total. ReportedCareerAppearances is a labelled calculated sum of reported club stints with known appearances, not a separately verified official career total. ReportedClubAppearances similarly sums matching known club stints. No missing stat is zero-filled. The rare Wikidata clubAppearances qualifier may represent historical membership totals, not necessarily the latest season. Game ability and progression remain simulated; actual records are historical information, not confidential real-player traits.

The 2026 regular-season club table is adapted from https://en.wikipedia.org/wiki/2026_Super_League_season#Table (CC BY-SA 4.0, contributors), updated for results through 12 September 2026; rank, points differential and league points cross-checked against the official Super League standings at https://www.superleague.co.uk/. London Broncos is a 2027 entrant, so prior Super League performance is null. The 14 clubs' results reconcile (189 matches; sum of points for = sum of points against = 8,807; average total 46.5978836 per match). No unlicensed raw results feed is included.

## Rebuild

The initial generated facts are built using the Python standard library and Wikimedia APIs only. Run `python refresh-rosters.py`, then `python enrich-wikidata.py`, then `python add-2026-standing.py`, then `python enrich-career.py`. Respect API limits; these are development-time steps, never runtime requests. Updated source pages may differ. Check a regenerated pack against the official club roster and verify the relevant licence before public release. `node test-roster.cjs` validates the generated pack and browser/Node parity.

Integration: include `data/roster-pack.js` before the game engine or use `require('./data/roster-pack.js')`. Variable `TrylineRosterPack` is a factual data source; retain the separate licence file with any distribution. Load it from offline cache with the game. Generate synthetic/career ratings, wages, play traits or missing data separately, label them as simulation, and mark any fictional filler player explicitly.


### 2027 competition schedules
- Public factual fixture data: Super League match centre (https://www.superleague.co.uk/match-centre); RFL competition announcement (https://www.rugby-league.com/article/6787/).
- Challenge Cup: RFL published format (https://www.rugby-league.com/article/65357/challenge-cup-returns-with-new-identity-and-format-for-2027-), first draw (https://www.rugby-league.com/article/65366/lime-challenge-cup-first-round-draw), Championship fixture announcement (https://www.rugby-league.com/article/65361/2027-championship-fixtures-confirmed). Championship 2026 results: https://leagueunlimited.com/news/44627-results-2026-betfred-championship-round-26/ .
- Only factual fixture/club/date/score data is used; no original site layouts, logos or protected artwork. Later draws, team ratings, lower-tier players, future fixtures and financial outcomes are independently simulated, not real-life player statistics.
