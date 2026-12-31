# Rules for this game (read on every task)



- **Game:** Tryline Manager — offline rugby league club management
- **Type:** sports management simulation; club finances, transfers and seasons
- **Plays on phones:** responsive portrait-first, landscape usable
- **Palette:** `style.css`
- **Live site / deploy:** GitHub Pages; push to `main` only with owner approval

Before solving a platform problem, check the owner's other games for the fix. Full guides are in the owner's Building Help folder: `BUILD-FASTER.md` (shortcuts and ready-made tools, read first), `OWNER-PREFERENCES.md`, `UI-RULES.md`, `BUILD-LESSONS.md`. **The owner's word is final,** then `docs/DECISIONS.md`, then the guides. An idea from another game is not a feature for this one. Game notes: `docs/HANDOFF.md`, `docs/DECISIONS.md`, `docs/LEARNINGS.md`.

## Words on screen: hard limits

Every word must help the player decide something now or show what just happened. Otherwise delete it.

| Screen | Most words allowed |
|---|---|
| Home | 10 (game name not counted) |
| Menu row | name + one short line |
| Play screen, solo | no sentences; numbers only |
| Play screen, vs others | one line saying what the opponent did or what to do |
| Results | outcome, numbers, one or two buttons |
| Dialog | one question, two buttons |

Buttons: one to three words naming the action ("Draw", "End turn", "Play again").

## Never add

- Eyebrows (small capitals above a heading), taglines, decorative icons above the title
- A line listing what's behind a button ("Cards · Jokers · Achievements"), subtitles under buttons
- A heading plus a button saying the same thing (make the whole row tappable)
- "View … →", "Learn more", scroll hints, preview-then-Play screens, cards inside cards
- Instructions, legends, toasts ("Saved!"), greetings, "Pro tip", "Good luck", emoji decoration
- Title bars on play screens, full-width button strips
- Developer words: cache, schema, seed, sync, service worker, build, version, debug, prototype, placeholder, beta, raw errors. Version and updates live at the bottom of Settings only.

## Layout

- Back arrow top-left; top-right, the three-line menu button that turns into a cross. Nothing else in the corners.
- Centre anything that stands alone (Play, Play again, dialog buttons). Keep menus in a centred column (about 480 px) on wide screens.
- Play screen near full-screen; main actions bottom-centre, lifted above the home bar; buttons appear only while usable.
- Touch targets at least 44 px. Buttons clear of the iPhone home bar and Android navigation bar.
- iPhone: `apple-mobile-web-app-status-bar-style` is `default` (iOS 27 blurs `black-translucent`), with theme and manifest colours matching the background.

## Play

- Never make a move for the player. Helpers (hints, auto-finish, double-tap) only when the player chooses them.
- Greyed buttons stay tappable and say why in one short line near the top when tapped.
- If the game needs explaining, how to play is a guided first game with a coach over it, offered once on opening, never pages of pictures.
- Before changing a rule, write a test that states the owner's rule in their words; run the whole suite.
- Never reset or rename saves, the app's address or its install identity.

## Before you hand over

1. Screenshot each changed screen at 390×844 (iPhone) and 360×800 (small Android).
2. Put them on one sheet with `look.mjs` (BUILD-FASTER §4). Run the screen-words check on each one and fix every flag.
3. In your report, list every piece of visible text on each changed screen with a reason. Delete anything without one.
4. Report in plain short sentences: what changed, what was tested, what wasn't, what you need.
5. Every deploy bumps the version number, and players see an update nag (a dot on the menu button and an Update button) once it has downloaded. Never ship without both.
6. Idle costs nothing: run `tools/idle-audit.mjs` (Game Battery Audit kit) on each changed screen. A still screen shows 0 rAF, 0 timers, 0 repaints, 0 network requests and about 0% main thread; weather and other ambient motion are CSS `transform` animations with no script per frame; shines play two or three times then rest; nothing endless is too slow to see; no page-wide `:has()`; each picture downloads once. A Battery saver switch in Settings turns every moving decoration off or plain (weather, moving backgrounds, shines, bobbing cards), and the settings it overrides show Off while it's on. Don't freeze what the player is looking at to save power. See BUILD-LESSONS, Performance and battery.
7. Stress-test changed play paths on a crowded late-game scene: no repeat counts for unchanged state or full redraws for local changes. Cancel stale work; check that memory settles after repeated exits, hidden effects sleep (with music off, cues still work), and offline play survives a reload. Report actual phone testing separately from emulation.
