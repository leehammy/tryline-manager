# Tryline Manager — prototype 0.1.0

Independent, CM97/98-inspired rugby league career game. Open index.html (local), or serve the root with any static server / GitHub Pages. No dependencies or API keys.

## Implemented
- 12 fictional clubs, 312 club players and 28 free agents generated reproducibly.
- Full 22-round double round-robin, standings and career seasons; development, retirement, contracts, basic finances and AI recruitment.
- 13 starters + 4 interchange players, role-specific attributes (1–20), fit, fatigue, morale, player selection, training, transfers, player cards and season stats.
- Shared seeded tackle-by-tackle match engine. Instant, commentary, and schematic 2D playback. Tactics and interchanges during match. Match statistics and persistent save.
- Local storage, import/export, installable offline PWA. No ad or server requests during gameplay.

## Limits / next steps
Fictional roster and economy; no licensed real clubs, player records or original CM assets/code. No cups/playoffs/other leagues just yet. Rules model is simplified; no exact 2027 Super League competition rule claim. Pitch display is a schematic of the event state, not a full physics simulation. Rebalance using permitted real data and Andy's playtests. Add staff, scouting uncertainty, youth academy, playoffs/cups, more leagues and detailed disciplinary rules after first feedback.

## Research
- CM97/98 third-party reverse-engineering notes: https://johnnorthknowstoomuch.wordpress.com/2026/10/02/cm-97-98-faq-what-matters-more-attributes-or-current-ability/
- Recruitment: https://johnnorthknowstoomuch.wordpress.com/2026/09/18/cm-97-98-faq-transfer-ai-the-clever-bit-and-recruitment-logic/
- Rugby expected possession value paper: https://pubmed.ncbi.nlm.nih.gov/26190116/
- Rugby League Project and nrlR are candidate factual data sources; redistribution permission needs checking independently. Original engine code and extracted game content are not included.

Run `node test.js` for deterministic match and season checks. Run `python -m http.server 8765` and visit http://localhost:8765/ for local browser testing.

