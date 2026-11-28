# Kill Switch: notes for Claude

A free web page that looks inside a game's folder and shows which online services it's built to use, and who can
switch them off. Live at https://lifeboatlabs.github.io/kill-switch/ (GitHub Pages, `main` branch). Part of Lifeboat Labs
(https://lifeboatlabs.github.io), same family as Save Your Game, Keep Playing, Done With To Do, Done With Windows 10 and
Done With Publisher.

## Files
- `index.html`: the page. Its CSP has `connect-src 'none'`: the page never talks to anything. Keep it that way (both tests check).
- `core.js`: `SERVICES` (what to look for, what we say, sources), the scanner (`scanBytes`, `scanFile`), `groupGames`
  (one game or a library), `summarize`, `shareText`, `reportUrl`. No browser APIs, so `tests/unit.test.js` runs it in Node.
- `app.js`: gets the files (the webkitdirectory input, or drag and drop through webkitGetAsEntry), runs the scan,
  draws the panels. Not showDirectoryPicker: Chrome refuses every folder inside Program Files with it ("contains
  system files"), and Steam and Epic install games there by default. The input makes Chrome ask to "upload": the page
  says to click Upload and why nothing leaves the computer.
- `styles.css`: an electrical panel. Grey enamel page, dark steel panels, breakers with embossing-tape (Dymo) labels,
  hazard stripes only round the drop box. Big Shoulders Stencil for headings, Atkinson Hyperlegible Next for reading.
  The breaker beside the headline switches itself off once on load (not with reduced motion).
- `tests/make-fixtures.js`: a pretend Steam library of five games. `og-image.png` was rendered in Chrome from the page's CSS.

## Rules
- No build step, no dependencies, plain browser JavaScript. No inline scripts or styles (the CSP blocks them).
- When JS or CSS changes, bump `?v=N` in `index.html` and `core.VERSION` together (a unit test checks).
- Every fact shown about a service comes from the pages in its `sources`. When facts are re-checked, update
  `core.CHECKED` and the "Checked on" date in `index.html` together (a unit test checks).
- Say only what was found: "this game carries this address", never "this game will die". A switch can be a leaderboard.
- Other web addresses only count when written as one (`scheme://`). Standard bits of software are in `core.QUIET`.
- Read only; ask the browser for read-only access. Never send anything to a server of ours; there isn't one.
- Write for non-technical people: plain words, say what to do next.

## Adding a service
Add it to `core.SERVICES` with `hosts` (whole domain names, matched on dot boundaries), `markers` or `files`, plain
`what`, `holds` (or `ended` and `status`), and official `sources`. Add a case to the unit tests. Reports from
"Tell us about this game" arrive as GitHub issues titled "Game: ..."; gather them in a GAMES.md when they come in.

## Ideas
- Merge a wrongly split library back into one game.
- More services: GOG Galaxy, Discord, Nakama, AccelByte, Games for Windows Live (find official sources first).
- Godot .pck files and Unreal .pak files are skipped (packed or compressed); say so if people ask.

## Tests
`node tests/unit.test.js` (no dependencies) and `python3 tests/e2e.py` (Playwright, Chrome at
`/usr/bin/google-chrome` or the `CHROME` environment variable). Run both before pushing.

## Commits
Author commits as `LifeboatLabs <361480394+LifeboatLabs@users.noreply.github.com>`.
