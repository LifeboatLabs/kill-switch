// Unit tests for core.js. Run: node tests/unit.test.js (no dependencies).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const core = require('../core.js');
const fixtures = require('./make-fixtures.js');

const ROOT = path.join(__dirname, '..');
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

function scanBuffer(buf, file, piece) {
  const found = core.newFindings();
  return core.scanFile(found, file || 'Game.exe', buf.length, (a, b) => new Uint8Array(buf.subarray(a, b)), null, piece)
    .then(() => found);
}
const hosts = (found) => Object.keys(found.hosts).sort();
const services = (found) => Object.keys(found.services).sort();

// ------------------------------------------------------------------ the services themselves

test('every service is complete, with a source for what we say', () => {
  const ids = new Set();
  core.SERVICES.forEach((s) => {
    assert.ok(/^[a-z]+$/.test(s.id) && !ids.has(s.id), s.id); ids.add(s.id);
    assert.ok(s.name && s.by && s.what, s.id);
    assert.ok(['ended', 'held', 'cloud', 'store'].includes(s.kind), s.id);
    assert.ok((s.hosts && s.hosts.length) || (s.markers && s.markers.length) || (s.files && s.files.length), s.id + ' has nothing to look for');
    if (s.kind === 'ended') assert.ok(s.ended && s.status, s.id + ' says when it ended');
    else assert.ok(s.holds, s.id + ' says who holds the switch');
    assert.ok(s.sources.length >= 1, s.id);
    s.sources.forEach(([label, url]) => assert.ok(label && /^https:\/\/[^ ]+$/.test(url), s.id + ' ' + url));
    (s.next || []).forEach((n) => assert.ok(core.NEXT[n], n));
    (s.hosts || []).forEach((h) => assert.ok(core.isHost(h) && h === h.toLowerCase(), h));
  });
  Object.values(core.NEXT).forEach((n) => assert.ok(/^https:\/\//.test(n.url) && n.label && n.text));
});

test('no service is hidden by the quiet list', () => {
  core.SERVICES.forEach((s) => (s.hosts || []).forEach((h) => {
    // A service's addresses are matched before the quiet list, but they must not be quiet themselves by accident.
    assert.strictEqual(core.serviceFor('x.' + h), s, h);
  }));
});

// ------------------------------------------------------------------ addresses

test('addresses are matched on whole names, not parts of names', () => {
  assert.strictEqual(core.serviceFor('abc12.playfabapi.com').id, 'playfab');
  assert.strictEqual(core.serviceFor('playfabapi.com').id, 'playfab');
  assert.strictEqual(core.serviceFor('gosredirector.ea.com').id, 'ea');
  assert.strictEqual(core.serviceFor('idea.com'), null);
  assert.strictEqual(core.serviceFor('player-auth.services.api.unity.com').id, 'ugs');
  assert.strictEqual(core.serviceFor('api.unity.com'), null);
  assert.strictEqual(core.serviceFor('unity.services.multiplay').id, 'multiplay');
  assert.strictEqual(core.serviceFor('ns.photonengine.io').id, 'photon');
  assert.strictEqual(core.serviceFor('api.epicgames.dev').id, 'eos');
  assert.strictEqual(core.serviceFor('store.epicgames.com'), null);
  assert.strictEqual(core.serviceFor('public-ubiservices.ubi.com').id, 'ubisoft');
  assert.strictEqual(core.serviceFor('dynamodb.us-west-2.amazonaws.com').id, 'aws');
  assert.strictEqual(core.serviceFor('1.proxy.hathora.dev').id, 'hathora');
});

test('the site of an address, and what counts as one', () => {
  assert.strictEqual(core.siteOf('api.skyracers-game.com'), 'skyracers-game.com');
  assert.strictEqual(core.siteOf('www.shop.example.co.uk'), 'example.co.uk');
  assert.strictEqual(core.siteOf('*.ws.example.net'), 'example.net');
  assert.ok(core.isHost('api.example-game.com'));
  assert.ok(!core.isHost('localhost'));
  assert.ok(!core.isHost('server.local'));
  assert.ok(!core.isHost('1.2.3'));
  assert.ok(!core.isHost('-bad.example.com'));
  assert.ok(core.isPublicIPv4('52.18.4.200'));
  ['10.0.0.1', '192.168.1.1', '127.0.0.1', '172.20.0.1', '0.0.0.0', '256.1.1.1', '01.2.3.4'].forEach((ip) => assert.ok(!core.isPublicIPv4(ip), ip));
  assert.ok(core.isQuiet('crl.verisign.com'));
  assert.ok(core.isQuiet('www.w3.org'));
  assert.ok(!core.isQuiet('api.skyracers-game.com'));
});

test('files that give a service away by their name', () => {
  const id = (p) => (core.serviceForFile(p) || {}).id || null;
  assert.strictEqual(id('Game_Data/Plugins/x86_64/steam_api64.dll'), 'steam');
  assert.strictEqual(id('Engine/Binaries/ThirdParty/EOSSDK/Win64/EOSSDK-Win64-Shipping.dll'), 'eos');
  assert.strictEqual(id('Game_Data/Managed/Photon3Unity3D.dll'), 'photon');
  assert.strictEqual(id('PartyWin.dll'), 'playfab');
  assert.strictEqual(id('uplay_r1_loader64.dll'), 'ubisoft');
  assert.strictEqual(id('Unity.Services.Multiplay.dll'), 'multiplay');
  assert.strictEqual(id('Unity.Services.Authentication.dll'), 'ugs');
  assert.strictEqual(id('Firebase.Database.dll'), 'firebase');
  assert.strictEqual(id('random.dll'), null);
  assert.strictEqual(id('steam_api64.dll.bak'), null);
});

test('which files are read', () => {
  const MB = 1048576;
  assert.strictEqual(core.roleOf('g/Game.exe', 5 * MB), 'code');
  assert.strictEqual(core.roleOf('g/Game_Data/Managed/Assembly-CSharp.dll', MB), 'code');
  assert.strictEqual(core.roleOf('g/Game_Data/Managed/Unity.Services.Authentication.dll', MB), 'code');
  assert.strictEqual(core.roleOf('g/Game_Data/Managed/UnityEngine.CoreModule.dll', MB), 'skip');
  assert.strictEqual(core.roleOf('g/Game_Data/Managed/System.Net.Http.dll', MB), 'skip');
  assert.strictEqual(core.roleOf('g/UnityPlayer.dll', 30 * MB), 'skip');
  assert.strictEqual(core.roleOf('g/libcef.dll', 100 * MB), 'skip');
  assert.strictEqual(core.roleOf('g/Game_Data/il2cpp_data/Metadata/global-metadata.dat', 9 * MB), 'data');
  assert.strictEqual(core.roleOf('g/Game_Data/level0', MB), 'data');
  assert.strictEqual(core.roleOf('g/Game_Data/StreamingAssets/settings.json', 1000), 'config');
  assert.strictEqual(core.roleOf('g/readme.txt', 1000), 'skip');
  assert.strictEqual(core.roleOf('g/Content/Paks/Game.pak', 900 * MB), 'skip');
  assert.strictEqual(core.roleOf('g/game', 2 * MB), 'maybe');
  assert.strictEqual(core.roleOf('g/LICENSE', 100), 'skip');
  assert.strictEqual(core.roleOf('g/Game.exe'), 'code');
  assert.ok(!core.fits('config', 0) && core.fits('config', 10) && !core.fits('maybe', 100));
  assert.strictEqual(core.roleOf('g/Huge.exe', 3000 * MB), 'skip');
  assert.ok(core.isExecutableStart([0x7f, 0x45, 0x4c, 0x46]));
  assert.ok(core.isExecutableStart([0xcf, 0xfa, 0xed, 0xfe]));
  assert.ok(!core.isExecutableStart([0x4d, 0x5a, 0x90, 0x00]));
});

// ------------------------------------------------------------------ scanning

test('finds services in plain text and in UTF-16, at either byte alignment', () => {
  const buf = Buffer.concat([fixtures.junk(500, 1), fixtures.ascii('%s.master.gamespy.com'), fixtures.junk(333, 2),
    Buffer.from([0]), fixtures.utf16('.playfabapi.com'), fixtures.junk(300, 3), fixtures.utf16('ns.exitgames.com')]);
  return scanBuffer(buf).then((found) => {
    assert.deepStrictEqual(services(found), ['gamespy', 'photon', 'playfab']);
    assert.strictEqual(found.services.playfab.seen[0].text, '*.playfabapi.com');
    assert.deepStrictEqual(hosts(found), []);
  });
});

test('other addresses only count when they are written as web addresses', () => {
  const buf = Buffer.concat([
    fixtures.ascii('https://api.mygame-backend.com/v1/'), fixtures.junk(100, 4),
    fixtures.ascii('System.Net.Http'), fixtures.junk(100, 5),
    fixtures.ascii('readme.md'), fixtures.junk(100, 6),
    fixtures.utf16('wss://live.mygame-backend.com:443/socket'), fixtures.junk(100, 7),
    fixtures.ascii('http://52.18.4.200:8080/'), fixtures.ascii('http://192.168.0.10/'),
    fixtures.ascii('http://www.w3.org/2001/XMLSchema'), fixtures.ascii('http://localhost:3000/'),
    fixtures.utf16('https://{0}.regions.mygame-backend.com/')
  ]);
  return scanBuffer(buf).then((found) => {
    assert.deepStrictEqual(hosts(found), ['*.regions.mygame-backend.com', '52.18.4.200', 'api.mygame-backend.com', 'live.mygame-backend.com']);
    assert.deepStrictEqual(Object.keys(found.quiet), ['w3.org']);
  });
});

test('an address cut in two between pieces is still found whole, and never as a fragment', () => {
  const piece = 4096;
  const jobs = [];
  for (let at = piece - 40; at <= piece + 5; at++) {
    const url = 'https://api.boundary-test.com/v1';
    const buf = Buffer.concat([fixtures.junk(at, at), Buffer.from(url, 'latin1'), fixtures.junk(5000, at + 1)]);
    jobs.push(scanBuffer(buf, 'cut.exe', piece).then((found) => {
      assert.deepStrictEqual(hosts(found), ['api.boundary-test.com'], 'at ' + at);
    }));
    const wide = Buffer.concat([fixtures.junk(at, at), Buffer.from(url, 'utf16le'), fixtures.junk(5000, at + 2)]);
    jobs.push(scanBuffer(wide, 'cut16.exe', piece).then((found) => {
      assert.deepStrictEqual(hosts(found), ['api.boundary-test.com'], 'utf16 at ' + at);
    }));
  }
  return Promise.all(jobs);
});

test('unknown addresses come only from the game’s own code and settings', () => {
  ['Game.exe', 'Game_Data/StreamingAssets/settings.json', 'Game_Data/Managed/Assembly-CSharp.dll', 'GameAssembly.dll',
    'Game_Data/il2cpp_data/Metadata/global-metadata.dat', 'gamecore.dll', 'game'].forEach((p) => assert.ok(core.othersFrom(p), p));
  ['Game_Data/Plugins/x86_64/somesdk.dll', 'Engine/Binaries/ThirdParty/Ogg/libogg.dll', 'Game_Data/Managed/Newtonsoft.Json.dll']
    .forEach((p) => assert.ok(!core.othersFrom(p), p));
  const buf = Buffer.concat([fixtures.ascii('https://www.some-library-site.com/docs'), fixtures.junk(100, 1), fixtures.ascii('t1.playfabapi.com')]);
  return scanBuffer(buf, 'Game_Data/Plugins/x86_64/somesdk.dll').then((found) => {
    assert.deepStrictEqual(hosts(found), [], 'no unknown addresses from a library');
    assert.deepStrictEqual(services(found), ['playfab'], 'but known services still count');
  });
});

test('installers and Steam’s shared files are never read', () => {
  assert.strictEqual(core.roleOf('Game/_CommonRedist/vcredist/2019/VC_redist.x64.exe', 20e6), 'skip');
  assert.strictEqual(core.roleOf('Steamworks Shared/_CommonRedist/DirectX/Jun2010/DXSETUP.exe', 5e5), 'skip');
  assert.strictEqual(core.roleOf('Game/Redist/dotNetFx40_Full_x86_x64.exe', 5e7), 'skip');
  assert.strictEqual(core.roleOf('Game/Game.exe', 5e7), 'code');
});

test('addresses that look like servers, and ones that look like websites', () => {
  assert.ok(core.looksLikeServer('api.mygame.com'));
  assert.ok(core.looksLikeServer('prod.api.mygame.com'));
  assert.ok(core.looksLikeServer('eu-api.mygame.com'));
  assert.ok(core.looksLikeServer('www.mygame.com', true), 'a live ws:// connection');
  assert.ok(core.looksLikeServer('52.18.4.200'));
  assert.ok(core.looksLikeServer('*.regions.mygame.com'), 'filled in as the game runs');
  assert.ok(!core.looksLikeServer('www.mygame.com'));
  assert.ok(!core.looksLikeServer('cdn.mygame.com'));
  assert.ok(!core.looksLikeServer('mygame.com'));
  assert.ok(!core.looksLikeServer('api.co.uk'), 'not just a country’s domain');
  const buf = Buffer.concat([fixtures.ascii('wss://www.mygame.com/live'), fixtures.junk(100, 2), fixtures.ascii('https://www.otherlink.com/help')]);
  return scanBuffer(buf).then((found) => {
    assert.strictEqual(found.hosts['www.mygame.com'].live, true);
    assert.strictEqual(found.hosts['www.otherlink.com'].live, false);
    const g = core.summarize('Test', found);
    assert.deepStrictEqual(g.servers.map((o) => o.site), ['mygame.com']);
    assert.deepStrictEqual(g.links.map((o) => o.site), ['otherlink.com']);
    assert.strictEqual(g.verdict, 'others');
    assert.strictEqual(g.line, 'Test has no switches we know of, but one address in it looks like servers.');
  });
});

test('links alone don’t make a game look online', () => {
  const buf = Buffer.concat([fixtures.ascii('https://www.studio-homepage.com/'), fixtures.junk(100, 3), fixtures.ascii('https://forum.studio-homepage.com/')]);
  return scanBuffer(buf).then((found) => {
    const g = core.summarize('Offline Game', found);
    assert.strictEqual(g.verdict, 'clear');
    assert.strictEqual(g.links.length, 1);
    assert.strictEqual(g.line, 'No switches found in Offline Game.');
  });
});

test('evidence keeps the file and the text, a few times at most', () => {
  const buf = Buffer.concat(Array.from({ length: 6 }, (_, i) => Buffer.concat([fixtures.ascii('t' + i + '.playfabapi.com'), fixtures.junk(50, i)])));
  return scanBuffer(buf, 'Game_Data/Managed/Assembly-CSharp.dll').then((found) => {
    assert.strictEqual(found.services.playfab.count, 6);
    assert.strictEqual(found.services.playfab.seen.length, 3);
    assert.deepStrictEqual(found.services.playfab.seen[0], { file: 'Game_Data/Managed/Assembly-CSharp.dll', text: 't0.playfabapi.com' });
  });
});

// ------------------------------------------------------------------ games and summaries

test('one game, or a library of games', () => {
  assert.deepStrictEqual(core.groupGames(['Sky Racers/SkyRacers.exe', 'Sky Racers/SkyRacers_Data/Managed/A.dll']),
    { library: false, games: [{ name: 'Sky Racers', prefix: 'Sky Racers/' }] });
  const ue = core.groupGames(['Star Haul/StarHaul.exe', 'Star Haul/StarHaul/Binaries/Win64/S.exe', 'Star Haul/Engine/Binaries/x.dll']);
  assert.strictEqual(ue.library, false);
  const bins = core.groupGames(['G/bin/x64/g.exe', 'G/bin32/g.exe', 'G/data/a.pak']);
  assert.strictEqual(bins.library, false);
  const one = core.groupGames(['common/Sky Racers/SkyRacers.exe', 'common/Steamworks Shared/_CommonRedist/DirectX/DXSETUP.exe']);
  assert.deepStrictEqual(one, { library: true, root: 'common', games: [{ name: 'Sky Racers', prefix: 'common/Sky Racers/' }] }, 'a Steam library with one game');
  const lib = core.groupGames(['common/Old Arena/OldArena.exe', 'common/Bee League/BeeLeague.exe', 'common/Bee League/x/y.dll', 'common/Steamworks Shared/_CommonRedist/vc.exe']);
  assert.strictEqual(lib.library, true);
  assert.deepStrictEqual(lib.games.map((g) => g.name), ['Bee League', 'Old Arena']);
  assert.strictEqual(lib.games[0].prefix, 'common/Bee League/');
});

function scanFolder(dir) {
  const files = [];
  (function walk(d, rel) {
    fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) walk(p, r); else files.push({ path: r, full: p, size: fs.statSync(p).size });
    });
  })(dir, path.basename(dir));
  const grouping = core.groupGames(files.map((f) => f.path));
  return Promise.all(grouping.games.map((g) => {
    const found = core.newFindings();
    const mine = files.filter((f) => f.path.startsWith(g.prefix));
    mine.forEach((f) => core.noteFile(found, f.path.slice(g.prefix.length)));
    return mine.reduce((p, f) => p.then(() => {
      const role = core.roleOf(f.path, f.size);
      if (role === 'skip' || role === 'maybe') return;
      const data = fs.readFileSync(f.full);
      return core.scanFile(found, f.path.slice(g.prefix.length), f.size, (a, b) => new Uint8Array(data.subarray(a, b)));
    }), Promise.resolve()).then(() => core.summarize(g.name, found));
  })).then((games) => ({ grouping, games }));
}

test('the pretend library: five games, each with the right switches', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-'));
  const lib = fixtures.make(tmp);
  return scanFolder(lib).then(({ grouping, games }) => {
    assert.strictEqual(grouping.library, true);
    const by = Object.fromEntries(games.map((g) => [g.name, g]));
    assert.deepStrictEqual(Object.keys(by).sort(), ['Bee League', 'Old Arena', 'Quiet Garden', 'Sky Racers', 'Star Haul']);

    const sky = by['Sky Racers'];
    assert.strictEqual(sky.verdict, 'held');
    assert.deepStrictEqual(sky.services.map((x) => x.service.id), ['playfab', 'steam']);
    assert.deepStrictEqual(sky.others.map((o) => o.site), ['skyracers-game.com']);
    assert.deepStrictEqual(sky.others[0].hosts, ['api.skyracers-game.com', 'cdn.skyracers-game.com']);
    assert.ok(!JSON.stringify(sky).includes('skipped-game'), 'Unity’s own libraries are not read');
    assert.ok(!JSON.stringify(sky).includes('readme'), 'text files are not read');
    assert.strictEqual(sky.line, 'Sky Racers has 1 switch someone else holds. It also has one address that looks like a server.');
    assert.deepStrictEqual(sky.next, ['keep-playing', 'save-your-game', 'stop-killing-games']);

    const old = by['Old Arena'];
    assert.strictEqual(old.verdict, 'ended');
    assert.strictEqual(old.line, 'Old Arena used GameSpy, which has already been switched off.');
    assert.strictEqual(old.quiet, 1);

    assert.strictEqual(by['Quiet Garden'].verdict, 'clear');
    assert.strictEqual(by['Quiet Garden'].line, 'No switches found in Quiet Garden.');

    const bee = by['Bee League'];
    assert.strictEqual(bee.verdict, 'ended');
    assert.deepStrictEqual(bee.services.map((x) => x.service.id), ['gamesparks', 'photon']);
    assert.strictEqual(bee.services[0].seen[0].text, '*.ws.gamesparks.net');

    const star = by['Star Haul'];
    assert.strictEqual(star.verdict, 'held');
    assert.deepStrictEqual(star.services.map((x) => x.service.id), ['eos', 'aws']);
    assert.strictEqual(star.line, 'Star Haul has 2 switches someone else holds.');

    const share = core.shareText(games);
    assert.ok(share.startsWith('I checked 5 games with Kill Switch: 2 used services that have already been switched off, and 2 depend on services someone else can switch off.'), share);
    assert.ok(share.includes('Found: Amazon Web Services, Epic Online Services, GameSparks, GameSpy, Photon, PlayFab.'), share);
    assert.ok(share.endsWith(core.HOME), share);
    assert.ok(!share.includes('/common/'), 'no paths in the shared text');

    const report = decodeURIComponent(core.reportUrl(sky));
    assert.ok(report.startsWith(core.REPO + '/issues/new?title=Game: Sky Racers'), report);
    assert.ok(report.includes('- PlayFab (Microsoft)') && report.includes('- skyracers-game.com'), report);
    assert.ok(!report.includes('Assembly-CSharp'), 'no file paths in the report');
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});

test('one game on its own', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-'));
  const lib = fixtures.make(tmp);
  return scanFolder(path.join(lib, 'Star Haul')).then(({ grouping, games }) => {
    assert.strictEqual(grouping.library, false);
    assert.strictEqual(games.length, 1);
    assert.strictEqual(core.shareText(games).split('\n')[0], 'I checked Star Haul with Kill Switch. Star Haul has 2 switches someone else holds.');
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});

test('small words', () => {
  assert.strictEqual(core.count(1, 'switch', 'switches'), '1 switch');
  assert.strictEqual(core.count(3, 'switch', 'switches'), '3 switches');
  assert.strictEqual(core.list(['A', 'B', 'C']), 'A, B and C');
  assert.strictEqual(core.formatBytes(500), '1 KB');
  assert.strictEqual(core.formatBytes(5 * 1048576), '5 MB');
  assert.strictEqual(core.formatBytes(3.2 * 1073741824), '3.2 GB');
});

// ------------------------------------------------------------------ the page

test('the page never talks to anything, and asset versions match core.VERSION', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.ok(/connect-src 'none'/.test(csp), csp);
  assert.ok(!/unsafe-inline|unsafe-eval/.test(csp), csp);
  const versions = [...html.matchAll(/\.(?:js|css|svg)\?v=(\d+)/g)].map((m) => m[1]);
  assert.ok(versions.length >= 4, 'versioned assets');
  versions.forEach((v) => assert.strictEqual(v, core.VERSION));
  assert.ok(!/<script>|<style>|style="/.test(html), 'no inline scripts or styles');
  assert.ok(html.includes('Checked on ' + new Date(core.CHECKED + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/ /g, '&nbsp;')), 'checked date in the page');
});

// ------------------------------------------------------------------ run

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('  ok   ' + name); }
    catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + (e && e.stack || e)); }
  }
  console.log('\n' + (tests.length - failed) + ' passed' + (failed ? ', ' + failed + ' failed' : ''));
  process.exit(failed ? 1 : 0);
})();
