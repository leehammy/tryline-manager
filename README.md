# Tryline Manager — prototype 0.2.0

An independent rugby league career game inspired by the speed and management depth of late-1990s Championship Manager. All simulation runs locally. No server, ads, external assets, or accounts.

## Play
- Choose a real 2027 club or the fictional test league.
- **Calculate round** resolves every match in the round using one engine. **Watch / manage our match** offers commentary or a simple optional 2D view. Background games have no rendering.
- Team selection, captain, kicker, tactics, substitutions, training, contract expiry, bans, player and club records, transfer bids, loan requests, personal terms, delayed responses, shortlist, scout reports, sale offers, renewal/release, wages, board, manager points/reputation and season-break job moves and season history. Individual points, season average ratings and match reports. Real stadium names and sourced capacity, simulated attendance-based gate income, commercial income, wages, operating costs, ticket pricing and board expansion requests.
- Real edition follows the 2027 Super League structure: 15 clubs, 29 regular rounds, 202 fixtures, Magic Weekend, bye points (London receives its extra Magic bye), 7-team playoffs and Grand Final. Normal fixtures are a generated equivalent slate, **not the exact published calendar**; 13 home and 13 away per club plus Magic. Future seasons reuse this format until rules are updated.
- Golden Point, additional extra-time interchanges, 2027 two-point long drop goals, six-again restarts, cards and injuries are modelled; not every competition rule is covered.
- Installable offline PWA, hashed asset reuse and version prompt, local save/export/import. Match rendering pauses when not visible.

## Simulation
Independent implementation informed by public CM97/98 match-engine research and the original English manual. Hidden current/potential ability, morale, consistency, occasion, team cohesion, captaincy and positional fit feed 24 original rugby action profiles; live fatigue and territorial/possession context resolve player-on-player contests. Tactics change participants, actions, risks and outcomes. Potential affects development, not current match performance. Signed players settle over games; retired players produce fictional youth successors. No original CM game code, binary, graphics or soundtrack included.

## Data and attribution
Real roster pack: 15 clubs, 474 listed players, 341 sourced dates of birth, 352 sourced club-career records and the full 2026 team standings. Wigan's 2027 list was not yet published in the source; its squad is an explicitly dated provisional 2026 fallback. Factual history may be incomplete or stale. The starting attributes and wages are simulated; team strength and limited player history inform estimates, not official player ratings. Generated players are labelled. [Data licence and source revisions](data/DATA-LICENSE.md) and [stadium/attendance sources](data/STADIUM-DATA-LICENSE.md): CC BY-SA 4.0 adaptation of Wikipedia contributors, CC0 Wikidata additions. The code is separate from the data licence. No club logos included.

## Public research references
- [2027 RFL Operational Rules](https://www.rugby-league.com/uploads/docs/Operational%20Rules%20T1-3%202027.pdf) (A1:11, B2:6, B2:7, B2:10)
- [2027 laws changes](https://www.rugby-league.com/article/65354/rfl-board-approves-law-changes-for-2027-season-)
- [2027 Magic Weekend fixtures](https://www.superleague.co.uk/article/6784/2027-magic-wknd-title-sponsor-and-fixtures-confirmed-)
- [CM97/98 match-engine research](https://johnnorthknowstoomuch.wordpress.com/2026/10/02/cm-97-98-faq-what-matters-more-attributes-or-current-ability/)
- [CM97/98 transfer AI research](https://johnnorthknowstoomuch.wordpress.com/2026/09/18/cm-97-98-faq-transfer-ai-the-clever-bit-and-recruitment-logic/)
- [Expected value of possession in rugby league](https://pubmed.ncbi.nlm.nih.gov/26190116/) and [Super League 2019 possession model](https://pubmed.ncbi.nlm.nih.gov/34767602/)

## Tests
`node test.js` · `node test-v2.js` · `node data/test-roster.cjs`. Also run node test-finance.js and node test-management.js. Browser tests verified both modes, transfer and scout flows, mobile viewports and offline play. Start locally using `python -m http.server 8765`. The root can be served with GitHub Pages. Regenerate the offline asset hashes after any change: `node build-sw.js`.

## Known gaps
Not licensed by any club or competition. Exact fixture calendar, Challenge Cup, Championship/NRL, promotion, mid-season manager vacancies/dismissals, staff and fully researched individual season-by-season stats are future work. Simple 2D schematic is optional and not a physics simulation. The engine is an independent rugby adaptation, not a verbatim CM executable port.

