# Tryline Manager - 0.3.1

An independent rugby league career game inspired by late-1990s football management games. Runs entirely in your browser, including offline. No accounts, ads or server-side simulation.

## Play
- Manage a 2027 Super League club or a fictional test club. Continue from the club advances to dated news or results and stops on matchday. Select Match, confirm 17 players, then calculate instantly or watch commentary/optional 2D. Results lead to the league table or Cup status, then back to the club without advancing time. Other matches are calculated on their scheduled dates.
- Team selection, captain and kicker, tactics, substitutions, training, injuries, bans, match reports, league tables, player records, stadium gates, wages, finances and board confidence. Resign, take a holiday, apply for another job or retire.
- Transfer searches, five scouts, staff hiring and release, scouting reports, asking prices, club bids and counter-offers, part exchanges, personal terms, renewals, performance bonuses, conditional release clauses, configurable loans and recalls, completed transfer history.
- Published 2027 Super League calendar: 15 clubs, 202 regular fixtures, actual Magic Weekend and byes, seven-team playoffs and Grand Final.
- Challenge Cup: official 2027 entrant groups, opening draw and round weekends; 60 ties. Later Cup draws, lower-tier squads, subsequent seasons, rearranged dates and finances are simulated. New careers start with the dated calendar; old saves keep their own fixture schedule.
- Installable PWA with version checking, changed-file updates, local save/export/import, no background rendering or server polling during play.

## Simulation
Independent rugby event model. Hidden current/potential ability, form, morale, consistency, occasion, positional fit, tactics, live fatigue and territory influence individual actions. All teams use the same match engine; background games have no rendering. Player ratings, staff, fees, contracts, attendance and results are game estimates. Lower-league opponents have generated squads, not real roster records. No licensed club logos.

## Data and attribution
Real roster pack: 15 clubs, 474 listed players, 341 sourced dates of birth, 352 sourced club-career records and 2026 team standings. Wigan has a dated provisional 2026 roster. Records may be incomplete. [Data licence and sources](data/DATA-LICENSE.md) and [stadium/attendance sources](data/STADIUM-DATA-LICENSE.md): CC BY-SA 4.0 adaptation of Wikipedia contributors and CC0 Wikidata additions. Source attribution and factual fixture references are in the data files.

## Tests and development
Run `node test.js`, `node test-v2.js`, `node test-calendar.js`, `node test-management.js`, `node test-finance.js`, `node test-career.js`, `node test-friendlies.js`, `node test-published-calendar.js`, `node test-cup.js`, `node test-cup-career.js`, `node test-staff-contracts.js`, and `node data/test-roster.cjs`. Mobile-sized browser tests exercise management, matches, offline saves and update migration. To serve locally: `python -m http.server 8765`. Rebuild offline hashes using `node build-sw.js`.

## Limits
Prototype: lower leagues are cup opponents rather than full playable careers, no international/NRL management, and not every rugby or contract rule is included. The optional 2D schematic is not yet a physical simulation. Not affiliated with the clubs, competitions or any other game.
