# Kill Switch

**Can your game be switched off?**

Lots of games need someone else's servers to sign you in, keep your saves or let you play online. When those servers go, that part of the game goes with them. Kill Switch looks inside a game's folder and shows which online services it's built to use, and who can switch them off.

**Use it here: https://lifeboatlabs.github.io/kill-switch/**

![Kill Switch: can your game be switched off? A breaker panel with switches labelled PlayFab, GameSpy and Photon.](og-image.png)

## How to use it

1. Open the page in Chrome, Edge or Firefox on your computer.
2. Drag a game's folder onto the box, or click **Choose a folder** and pick it. To check every Steam game at once, pick your `steamapps\common` folder.
3. Read what it found. Each service shows up as a switch, with who holds it and where in the game's files it was found.

Not sure where your game is? The page explains how to open a game's folder from Steam, Epic, GOG Galaxy and the Xbox app.

## What it looks for

| Service | Run by | What we say about it |
|---|---|---|
| GameSpy | Glu Mobile | Switched off on 31 May 2014 |
| GameSparks | Amazon | Switched off in 2022 |
| Hathora | Hathora | Stopped supporting games on 5 May 2026, after an AI company bought it |
| Unity Multiplay | Unity | Unity stopped running it on 31 March 2026 |
| PlayFab | Microsoft | The game's developer and Microsoft can switch it off |
| Epic Online Services | Epic Games | The game's developer and Epic Games can switch it off |
| Unity Gaming Services | Unity | The game's developer and Unity can switch it off |
| Photon | Exit Games | The game's developer and Exit Games can switch it off |
| Firebase | Google | The game's developer and Google can switch it off |
| Ubisoft Connect | Ubisoft | Ubisoft can switch it off |
| EA online services | Electronic Arts | EA can switch it off |
| Amazon Web Services, Microsoft Azure, Google Cloud | Amazon, Microsoft, Google | Servers the developer rents |
| Steam | Valve | A store's own features |

Every fact on the page links to its source. It also lists any other web addresses it finds, so you can see servers it doesn't know by name, such as a developer's own.

## What it can't tell you

- **A switch doesn't always mean the game will stop working.** It means the game carries that service's address. The game might use it for a leaderboard, or for signing in.
- **"No switches found" is a good sign, not a promise.** Some games pack their files so they can't be read, and some reach their servers in ways this can't see.

## Private by design

Everything happens in your browser. The page's security settings block every connection (`connect-src 'none'`), so it can't send anything anywhere, and it only asks for read-only access to the folder you pick. Your browser may still say "upload" when you pick a folder: nothing is uploaded.

## Help build the list

After a check, click **Tell us about this game**. It opens a GitHub issue with the game's name and what Kill Switch found, nothing else, and you can change it before you send it. We'll gather them into a public list of what games depend on.

Know a service we're missing? [Open an issue](https://github.com/LifeboatLabs/kill-switch/issues/new) with a link to an official page about it.

## If your game depends on a service

- [Save Your Game](https://lifeboatlabs.github.io/save-your-game/) writes a request for a copy of your account and character data before the servers go.
- [Keep Playing](https://github.com/LifeboatLabs/keep-playing) is a free server that answers PlayFab calls on your own PC, for games whose servers have gone.
- [Stop Killing Games](https://www.stopkillinggames.com/) is the campaign for laws so games you've paid for keep working.

## For developers

Plain browser JavaScript, no build step, no dependencies.

- `core.js`: the services, the scanner and the summaries. No browser APIs, so the tests run it in Node.
- `app.js`: reading the folder (folder picker, drag and drop, or a file input) and drawing the results.
- `index.html`, `styles.css`: the page.
- `tests/unit.test.js`: `node tests/unit.test.js`
- `tests/e2e.py`: `python3 tests/e2e.py` (Playwright and Chrome). Both use a pretend Steam library made by `tests/make-fixtures.js`.

It reads programs (`.exe`, `.dll`, `.so`, `.dylib`), settings files and a few Unity data files, in pieces, and looks for web addresses written in them as plain text or UTF-16. Other addresses only count when they're written as a web address (`https://...`).

## Part of Lifeboat Labs

[Lifeboat Labs](https://lifeboatlabs.github.io) makes free, open-source tools for when something you rely on shuts down. Not connected with any company named here.

This project was built with help from Claude, an AI made by Anthropic. Every fact about a service was checked against the sources linked on the page, and the tests are public.

Code: MIT licence. Fonts: Atkinson Hyperlegible Next and Big Shoulders Stencil, both under the SIL Open Font License (see the licence files).
