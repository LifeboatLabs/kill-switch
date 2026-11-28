// Makes a pretend Steam library of five small games, for the tests. Run: node tests/make-fixtures.js <folder>
// The files are random bytes with a few addresses written into them, the way real games carry them:
// plain text in programs and settings files, UTF-16 inside .NET assemblies and Unreal programs.
'use strict';
const fs = require('fs');
const path = require('path');

function junk(n, seed) {
  const b = Buffer.alloc(n);
  let x = seed >>> 0;
  for (let i = 0; i < n; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    // Bytes from 128 up, plus zeros: never letters, digits, dots or slashes, so the only addresses are the ones we add.
    b[i] = (x >>> 16) & 1 ? 0 : 128 + ((x >>> 8) & 127);
  }
  return b;
}
const ascii = (s) => Buffer.from('\0' + s + '\0', 'latin1');
const utf16 = (s) => Buffer.concat([Buffer.from([0, 0]), Buffer.from(s, 'utf16le'), Buffer.from([0, 0])]);

function file(root, rel, parts, seed) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const pieces = [junk(3000, seed)];
  (parts || []).forEach((p, i) => { pieces.push(p, junk(2000 + i * 777, seed + i + 1)); });
  fs.writeFileSync(full, Buffer.concat(pieces));
}

function text(root, rel, s) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, s);
}

function make(root) {
  const lib = path.join(root, 'common');
  fs.rmSync(lib, { recursive: true, force: true });

  // A Unity game on PlayFab and its own servers, with Steam.
  file(lib, 'Sky Racers/SkyRacers.exe', [ascii('UnityPlayer.dll')], 1);
  file(lib, 'Sky Racers/SkyRacers_Data/Managed/Assembly-CSharp.dll', [
    utf16('.playfabapi.com'), utf16('https://api.skyracers-game.com/v2/login'), utf16('http://www.w3.org/2001/XMLSchema')
  ], 2);
  file(lib, 'Sky Racers/SkyRacers_Data/Managed/UnityEngine.CoreModule.dll', [ascii('https://should-not-be-read.skipped-game.com/')], 3);
  file(lib, 'Sky Racers/SkyRacers_Data/Plugins/x86_64/steam_api64.dll', [], 4);
  text(lib, 'Sky Racers/SkyRacers_Data/StreamingAssets/settings.json', '{ "content": "https://cdn.skyracers-game.com/content/" }\n');
  text(lib, 'Sky Racers/readme.txt', 'Visit https://www.not-a-service-readme.com for help.\n');

  // An old game that used GameSpy.
  file(lib, 'Old Arena/OldArena.exe', [ascii('%s.master.gamespy.com'), ascii('http://crl.verisign.com/pca3.crl')], 5);

  // An offline game.
  file(lib, 'Quiet Garden/QuietGarden.exe', [ascii('http://www.w3.org/2001/XMLSchema')], 6);
  file(lib, 'Quiet Garden/QuietGarden_Data/level0', [], 7);

  // A game on GameSparks and Photon.
  file(lib, 'Bee League/BeeLeague.exe', [], 8);
  file(lib, 'Bee League/BeeLeague_Data/Managed/Photon3Unity3D.dll', [], 9);
  file(lib, 'Bee League/BeeLeague_Data/Managed/Assembly-CSharp.dll', [utf16('wss://{0}.ws.gamesparks.net/ws/device/')], 10);

  // An Unreal game on Epic Online Services and Amazon.
  file(lib, 'Star Haul/StarHaul.exe', [], 11);
  file(lib, 'Star Haul/StarHaul/Binaries/Win64/StarHaul-Win64-Shipping.exe', [
    utf16('https://k3x9q2.execute-api.eu-west-1.amazonaws.com/prod/profile'), ascii('api.epicgames.dev')
  ], 12);
  file(lib, 'Star Haul/Engine/Binaries/ThirdParty/EOSSDK/Win64/EOSSDK-Win64-Shipping.dll', [], 13);
  return lib;
}

if (require.main === module) {
  const out = process.argv[2];
  if (!out) { console.error('Usage: node tests/make-fixtures.js <folder>'); process.exit(1); }
  console.log(make(path.resolve(out)));
}
module.exports = { make, junk, ascii, utf16 };
