/*
 * Kill Switch: the services, the scanner and the summaries, with no browser APIs, so the unit tests can load it in Node.
 * Every fact shown about a service comes from the page linked in its `sources`.
 * When you change anything here, bump core.VERSION and the ?v= in index.html together (a unit test checks).
 */
(function (root) {
  'use strict';
  var core = {};

  core.VERSION = '4';
  core.CHECKED = '2026-11-28';
  core.HOME = 'https://lifeboatlabs.github.io/kill-switch/';
  core.REPO = 'https://github.com/LifeboatLabs/kill-switch';

  // kind: 'ended' (the company has already stopped running it), 'held' (someone else can switch it off),
  // 'cloud' (servers the developer rents), 'store' (a store's own features).
  core.SERVICES = [
    {
      id: 'gamespy', name: 'GameSpy', by: 'Glu Mobile', kind: 'ended',
      status: 'Switched off on 31 May 2014',
      what: 'An online service that ran matchmaking and hosting for multiplayer games.',
      ended: 'It stopped all its hosted services on 31 May 2014. Games had to move to another service to keep playing online.',
      hosts: ['gamespy.com', 'gamespy.net'],
      sources: [
        ['Game Developer: GameSpy ceasing all hosted services this May', 'https://gamedeveloper.com/business/gamespy-ceasing-all-hosted-services-this-may'],
        ['Engadget: GameSpy online matchmaking service goes dark on May 31', 'https://www.engadget.com/2014-04-04-gamespy-online-matchmaking-service-goes-dark-on-may-31.html']
      ]
    },
    {
      id: 'gamesparks', name: 'GameSparks', by: 'Amazon', kind: 'ended',
      status: 'Switched off in 2022',
      what: 'An online back end for games, run by Amazon.',
      ended: 'Amazon gave games until 30 September 2022 to move off it.',
      hosts: ['gamesparks.net', 'gamesparks.com'],
      sources: [
        ['Amazon Web Services: what GameSparks customers need to know', 'https://pages.awscloud.com/GLOBAL-ln-DL-IMM-ISC-GMT-gamesparks-2021-learn.html']
      ]
    },
    {
      id: 'hathora', name: 'Hathora', by: 'Hathora', kind: 'ended',
      status: 'Stopped supporting games on 5 May 2026',
      what: 'A service that ran multiplayer game servers, for games such as Stormgate, Splitgate 2 and Predecessor.',
      ended: 'Hathora was bought by Fireworks AI, an AI company, and supported its gaming customers only until 5 May 2026. Stormgate lost its online multiplayer because of it.',
      hosts: ['hathora.dev'],
      sources: [
        ['Hathora: Hathora is joining Fireworks AI', 'https://blog.hathora.dev/hathora-is-joining-fireworks-ai/'],
        ['GamesBeat: Hathora acquired, will exit game infrastructure business', 'https://gamesbeat.com/hathora-acquired-will-exit-game-infrastructure-biz-and-hand-over-customers-to-nitrado/'],
        ['PC Gamer: Stormgate is losing online multiplayer support', 'https://www.pcgamer.com/games/rts/stormgate-the-starcraft-like-rts-that-launched-last-summer-is-losing-online-multiplayer-support-because-its-server-partner-was-bought-by-an-ai-company']
      ]
    },
    {
      id: 'multiplay', name: 'Unity Multiplay', by: 'Unity', kind: 'ended',
      status: 'Unity stopped running it on 31 March 2026',
      what: 'Unity’s service for hosting multiplayer game servers.',
      ended: 'Unity ran it until 31 March 2026 and licensed the software to Rocket Science Group. Games had to move there or to another provider.',
      markers: ['unity.services.multiplay'],
      files: [/^unity\.services\.multiplay\.dll$/i],
      sources: [
        ['Unity status: Multiplay deprecation', 'https://status.unity.com/info_notices/362941'],
        ['Unity Discussions: Unity’s email about the end of Multiplay', 'https://discussions.unity.com/t/end-of-services/1698428']
      ]
    },
    {
      id: 'playfab', name: 'PlayFab', by: 'Microsoft', kind: 'held',
      what: 'Microsoft’s online back end for games: sign-in, saves, items, friends and leaderboards. Each game has its own PlayFab title, set up by its developer.',
      holds: 'The game’s developer, and Microsoft.',
      hosts: ['playfabapi.com'],
      files: [/^party(win32|win7|win|xboxlivewin32|xboxlive)?\.dll$/i, /^xplatcppwindows\.dll$/i],
      next: ['keep-playing'],
      sources: [['Microsoft: PlayFab REST API, Login With Apple', 'https://learn.microsoft.com/en-us/rest/api/playfab/client/authentication/login-with-apple']]
    },
    {
      id: 'eos', name: 'Epic Online Services', by: 'Epic Games', kind: 'held',
      what: 'Epic’s online services for games: accounts, friends, lobbies, voice chat, achievements and player data.',
      holds: 'The game’s developer, and Epic Games.',
      hosts: ['epicgames.dev'],
      files: [/^(lib)?eossdk-(win32|win64|linux|mac)-shipping\.(dll|so|dylib)$/i],
      sources: [['Epic Games: Epic Online Services', 'https://onlineservices.epicgames.com/']]
    },
    {
      id: 'ugs', name: 'Unity Gaming Services', by: 'Unity', kind: 'held',
      what: 'Unity’s online services for games: sign-in, cloud saves, lobbies, matchmaking and more.',
      holds: 'The game’s developer, and Unity.',
      hosts: ['services.api.unity.com'],
      files: [/^unity\.services\.(authentication|cloudsave|lobbies|lobby|matchmaker|relay|cloudcode|economy|leaderboards|friends)\.dll$/i],
      sources: [['Unity: Player Authentication API', 'https://docs.unity.com/en-us/oas-player-auth-client/1.0.0']]
    },
    {
      id: 'photon', name: 'Photon', by: 'Exit Games', kind: 'held',
      what: 'A multiplayer service. Its servers match players and host game rooms, in regions around the world.',
      holds: 'The game’s developer, and Exit Games.',
      hosts: ['photonengine.io', 'photonengine.com', 'photonengine.cn', 'exitgames.com', 'photonindustries.io'],
      files: [/^photon3unity3d\.dll$/i, /^photon3dotnet\.dll$/i, /^photonrealtime\.dll$/i, /^photonunitynetworking\.dll$/i, /^fusion\.runtime\.dll$/i],
      sources: [
        ['Photon: regions', 'https://doc.photonengine.com/en-us/pun/current/reference/regions'],
        ['Photon: contact (Exit Games)', 'https://www.photonengine.com/contact']
      ]
    },
    {
      id: 'firebase', name: 'Firebase', by: 'Google', kind: 'held',
      what: 'Google’s app platform, including a cloud database that games can keep data in.',
      holds: 'The game’s developer, and Google.',
      hosts: ['firebaseio.com', 'firebasedatabase.app', 'firestore.googleapis.com', 'identitytoolkit.googleapis.com'],
      files: [/^firebase\.(app|auth|database|firestore|functions|storage)\.dll$/i, /^firebasecppapp-[^\/]*\.(dll|so|bundle)$/i],
      sources: [['Firebase: Realtime Database', 'https://firebase.google.com/docs/database/web/start']]
    },
    {
      id: 'ubisoft', name: 'Ubisoft Connect', by: 'Ubisoft', kind: 'held',
      what: 'Ubisoft’s accounts and online services.',
      holds: 'Ubisoft.',
      note: 'Ubisoft has switched off the online services of older games before, for example on 25 January 2024.',
      hosts: ['ubi.com'],
      files: [/^(uplay|upc)_r[12]_loader(64)?\.dll$/i],
      sources: [['Ubisoft: Decommissioning some online services in January', 'https://news.ubisoft.com/en-gb/article/64NYEKbdiuRMqFE0YXvWCN/decommissioning-some-online-services-in-january']]
    },
    {
      id: 'ea', name: 'EA online services', by: 'Electronic Arts', kind: 'held',
      what: 'EA’s accounts and online services.',
      holds: 'EA.',
      note: 'EA keeps a public list of the games whose online services it has shut down.',
      hosts: ['ea.com'],
      sources: [['EA: Online service updates', 'https://www.ea.com/service-updates']]
    },
    {
      id: 'aws', name: 'Amazon Web Services', by: 'Amazon', kind: 'cloud',
      what: 'Rented cloud servers. An address like this usually points at servers the developer runs on Amazon.',
      holds: 'The game’s developer, and Amazon.',
      hosts: ['amazonaws.com'],
      sources: [['AWS: service endpoints', 'https://docs.aws.amazon.com/general/latest/gr/rande.html']]
    },
    {
      id: 'azure', name: 'Microsoft Azure', by: 'Microsoft', kind: 'cloud',
      what: 'Rented cloud servers: an app the developer runs on Microsoft Azure.',
      holds: 'The game’s developer, and Microsoft.',
      hosts: ['azurewebsites.net'],
      sources: [['Microsoft: Azure App Service domains', 'https://learn.microsoft.com/en-us/azure/app-service/overview-custom-domains']]
    },
    {
      id: 'gcloud', name: 'Google Cloud', by: 'Google', kind: 'cloud',
      what: 'Rented cloud servers: an app the developer runs on Google App Engine.',
      holds: 'The game’s developer, and Google.',
      hosts: ['appspot.com'],
      sources: [['Google Cloud: how App Engine requests are routed', 'https://docs.cloud.google.com/appengine/docs/standard/how-requests-are-routed']]
    },
    {
      id: 'steam', name: 'Steam', by: 'Valve', kind: 'store',
      what: 'Steam’s own features inside the game, such as achievements, friends and multiplayer.',
      holds: 'Valve.',
      hosts: ['steampowered.com', 'steamcommunity.com'],
      files: [/^steam_api(64)?\.dll$/i, /^libsteam_api\.(so|dylib)$/i],
      sources: [['Valve: Steamworks API overview', 'https://partner.steamgames.com/doc/sdk/api']]
    }
  ];

  core.NEXT = {
    'keep-playing': {
      label: 'Keep Playing',
      url: 'https://github.com/LifeboatLabs/keep-playing',
      text: 'A free server you run on your own PC that answers PlayFab calls, for games whose servers have gone.'
    },
    'save-your-game': {
      label: 'Save Your Game',
      url: 'https://lifeboatlabs.github.io/save-your-game/',
      text: 'Ask the company for a copy of your account and character data before the servers go.'
    },
    'stop-killing-games': {
      label: 'Stop Killing Games',
      url: 'https://www.stopkillinggames.com/',
      text: 'The campaign for laws so games you’ve paid for keep working when the servers go.'
    }
  };

  // Addresses that are standard bits of software, not services a game needs: standards, certificates,
  // libraries, engine makers, crash reporters, connectivity checks and social links. Counted, not listed.
  core.QUIET = [
    'w3.org', 'xmlsoap.org', 'openxmlformats.org', 'purl.org', 'xml.org', 'json-schema.org', 'ietf.org', 'iana.org',
    'unicode.org', 'oasis-open.org', 'khronos.org', 'ecma-international.org', 'adobe.com', 'apple.com',
    'digicert.com', 'symantec.com', 'symcd.com', 'symcb.com', 'verisign.com', 'globalsign.com', 'globalsign.net',
    'sectigo.com', 'comodoca.com', 'comodo.com', 'usertrust.com', 'entrust.net', 'godaddy.com', 'starfieldtech.com',
    'thawte.com', 'geotrust.com', 'letsencrypt.org', 'lencr.org', 'identrust.com', 'amazontrust.com', 'pki.goog',
    'msocsp.com', 'windowsupdate.com', 'rapidssl.com', 'quovadisglobal.com', 'certum.pl', 'ssl.com', 'd-trust.net',
    'microsoft.com', 'msdn.com', 'visualstudio.com', 'dot.net', 'mono-project.com', 'xamarin.com', 'nuget.org',
    'openssl.org', 'curl.se', 'haxx.se', 'zlib.net', 'gzip.org', 'libpng.org', 'gnu.org', 'fsf.org', 'boost.org',
    'mozilla.org', 'python.org', 'sqlite.org', 'lua.org', 'freedesktop.org', 'kernel.org', 'llvm.org', 'opensource.org',
    'apache.org', 'creativecommons.org', 'chromium.org', 'webkit.org', 'ffmpeg.org', 'videolan.org', 'xiph.org',
    'sourceforge.net', 'newtonsoft.com', 'google.com', 'gstatic.com', 'msftconnecttest.com', 'msftncsi.com',
    'unity3d.com', 'unity.com', 'unrealengine.com', 'epicgames.com', 'godotengine.org', 'gamemaker.io', 'yoyogames.com',
    'cryengine.com', 'amd.com', 'nvidia.com', 'intel.com', 'havok.com', 'audiokinetic.com', 'fmod.com', 'radgametools.com',
    'sentry.io', 'backtrace.io', 'bugsplat.com', 'crashlytics.com', 'bugsnag.com', 'raygun.io', 'appcenter.ms',
    'google-analytics.com', 'gameanalytics.com', 'mixpanel.com', 'amplitude.com', 'segment.io', 'appsflyer.com', 'flurry.com',
    'aka.ms', 'color.org', 'ijg.org', 'freetype.org', 'harfbuzz.org', 'opengl.org', 'lunarg.com', 'gpuopen.com', 'libsdl.org',
    'glfw.org', 'openal.org', 'webmproject.org', 'theora.org', 'opus-codec.org', 'spdx.org', 'cmake.org', 'json.org', 'yaml.org',
    'stackoverflow.com', 'wikipedia.org', 'steinberg.net',
    'twitter.com', 'x.com', 'facebook.com', 'youtube.com', 'discord.gg', 'reddit.com', 'instagram.com', 'tiktok.com', 'twitch.tv'
  ];

  // ---------------------------------------------------------------------------------------- hosts

  var NOT_PUBLIC = /(^|\.)(localhost|local|lan|internal|intranet|home|corp|test|example|invalid|onion)$/;
  var SECOND_LEVEL = /^(co|com|net|org|gov|ac|edu|ne|or|go)$/;

  function endsWithDomain(host, domain) {
    return host === domain || (host.length > domain.length && host.charCodeAt(host.length - domain.length - 1) === 46 &&
      host.slice(-domain.length) === domain);
  }
  core.endsWithDomain = endsWithDomain;

  // The site an address belongs to: the last two labels, or three for names like example.co.uk.
  core.siteOf = function (host) {
    var labels = host.replace(/^\*\./, '').split('.');
    if (labels.length <= 2) return labels.join('.');
    var n = (labels[labels.length - 1].length === 2 && SECOND_LEVEL.test(labels[labels.length - 2])) ? 3 : 2;
    return labels.slice(-n).join('.');
  };

  core.isQuiet = function (host) {
    for (var i = 0; i < core.QUIET.length; i++) if (endsWithDomain(host, core.QUIET[i])) return true;
    return false;
  };

  core.isHost = function (s) {
    if (s.length < 4 || s.length > 253 || s.indexOf('.') < 0) return false;
    var labels = s.split('.');
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      if (!l || l.length > 63 || l.charCodeAt(0) === 45 || l.charCodeAt(l.length - 1) === 45) return false;
    }
    var tld = labels[labels.length - 1];
    if (!/^[a-z]{2,24}$/.test(tld)) return false;
    return !NOT_PUBLIC.test(s);
  };

  core.isPublicIPv4 = function (s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    if (!m) return false;
    var a = [+m[1], +m[2], +m[3], +m[4]];
    for (var i = 0; i < 4; i++) if (a[i] > 255 || (m[i + 1].length > 1 && m[i + 1][0] === '0')) return false;
    if (a[0] === 0 || a[0] === 10 || a[0] === 127 || a[0] >= 224) return false;
    if (a[0] === 169 && a[1] === 254) return false;
    if (a[0] === 172 && a[1] >= 16 && a[1] <= 31) return false;
    if (a[0] === 192 && a[1] === 168) return false;
    if (a[0] === 100 && a[1] >= 64 && a[1] <= 127) return false;
    return true;
  };

  // Index the services' domains by their last two labels, so each address is checked against a few, not all.
  var BY_TAIL = {};
  var MARKERS = [];
  core.SERVICES.forEach(function (s) {
    (s.hosts || []).forEach(function (h) {
      var tail = h.split('.').slice(-2).join('.');
      (BY_TAIL[tail] = BY_TAIL[tail] || []).push({ host: h, service: s });
    });
    (s.markers || []).forEach(function (m) { MARKERS.push({ marker: m, service: s }); });
  });

  core.serviceFor = function (s) {
    var labels = s.split('.');
    if (labels.length >= 2) {
      var list = BY_TAIL[labels.slice(-2).join('.')];
      if (list) for (var i = 0; i < list.length; i++) if (endsWithDomain(s, list[i].host)) return list[i].service;
    }
    for (var j = 0; j < MARKERS.length; j++) if (s.indexOf(MARKERS[j].marker) >= 0) return MARKERS[j].service;
    return null;
  };

  core.serviceById = function (id) {
    for (var i = 0; i < core.SERVICES.length; i++) if (core.SERVICES[i].id === id) return core.SERVICES[i];
    return null;
  };

  // ---------------------------------------------------------------------------------------- files

  function baseName(path) { var i = path.lastIndexOf('/'); return i < 0 ? path : path.slice(i + 1); }
  core.baseName = baseName;

  var CODE = /\.(exe|dll|so|dylib)$/i;
  var CONFIG = /\.(ini|cfg|conf|config|json|xml|yaml|yml|toml|properties|plist)$/i;
  var UNITY_DATA = /^(global-metadata\.dat|globalgamemanagers(\.assets)?|resources\.assets|level\d+|sharedassets\d+\.assets)$/i;
  // Libraries that never hold a game's own online services, and would only add noise and time.
  var SKIP = /^(libcef|chrome_elf|libegl|libglesv2|vk_swiftshader|d3dcompiler_\d+|d3d12core|d3d12sdklayers|dxcompiler|dxil|xinput[^.]*|x3daudio[^.]*|xaudio2[^.]*|physx[^.]*|nvngx[^.]*|nvtt[^.]*|sl\.[^.]+|amd_[^.]*|amdxc[^.]*|ffx_[^.]*|bink2?w?(32|64)|fmod[^.]*|aksoundengine[^.]*|vcruntime[^.]*|msvcp[^.]*|ucrtbase|concrt[^.]*|vccorlib[^.]*|api-ms-win-[^.]*|qt[56][^.]*|openvr_api|openxr_loader|sdl2|crashpad_handler|unitycrashhandler(32|64)|crashreportclient[^.]*|unrealcefsubprocess|cefsharp[^\/]*|qtwebengineprocess|easyanticheat[^.]*|beservice[^.]*|battleye[^.]*|oo2core[^.]*|oo2net[^.]*|embree[^.]*|tbb[^.]*|icu[^.]*|libfbxsdk|mono-2\.0-bdwgc|monoposixhelper|unityplayer|unityengine([^\/]*)|system([^\/]*)|mscorlib|netstandard|mono\.[^\/]*|unity\.(?!services\.)[^\/]*)\.(dll|exe|so|dylib)$/i;

  // Installers for DirectX, Visual C++ and the like, and Steam's shared copies of them: never part of the game itself.
  var SKIP_DIRS = /(^|\/)(_?commonredist|redist|redistributables?|directx|vcredist|dotnetfx|__installer|installers?|prereqs?|prerequisites|steamworks shared|steam controller configs)(\/|$)/i;

  core.LIMITS = { code: 2048 * 1048576, config: 64 * 1048576, data: 512 * 1048576, maybe: 2048 * 1048576 };

  // What to do with a file: 'code' and 'config' and 'data' are read; 'maybe' needs a look at its first bytes
  // (an executable without an extension, as on Linux and Mac); 'skip' is not read.
  // `size` may be left out: then only the name decides, and core.fits(role, size) checks the size later.
  core.roleOf = function (path, size) {
    var name = baseName(path), role = 'skip';
    if (/(^|\/)(__MACOSX|\.git)\//.test(path) || SKIP_DIRS.test(path.slice(0, path.lastIndexOf('/') + 1))) role = 'skip';
    else if (CODE.test(name)) role = SKIP.test(name) ? 'skip' : 'code';
    else if (UNITY_DATA.test(name)) role = 'data';
    else if (CONFIG.test(name)) role = 'config';
    else if (name.indexOf('.') < 0) role = 'maybe';
    if (role !== 'skip' && size != null && !core.fits(role, size)) role = 'skip';
    return role;
  };

  core.fits = function (role, size) {
    if (role === 'maybe') return size >= 1024 && size <= core.LIMITS.code;
    return size > 0 && size <= (core.LIMITS[role] || 0);
  };

  // Addresses we don't know by name are only taken from the game's own code and settings: its programs, its
  // settings files, Unity's game code and data, and libraries right beside the main program. Libraries in plugin and
  // engine folders are still searched for known services, but they're full of links to their makers' websites.
  core.othersFrom = function (path) {
    var name = baseName(path);
    if (CONFIG.test(name) || UNITY_DATA.test(name) || /\.exe$/i.test(name) || name.indexOf('.') < 0) return true;
    if (/^(assembly-csharp(-firstpass)?|gameassembly)\.(dll|so|dylib)$/i.test(name)) return true;
    return CODE.test(name) && path.indexOf('/') < 0;
  };

  // ELF, Mach-O and fat Mach-O files start with these bytes.
  core.isExecutableStart = function (b) {
    if (!b || b.length < 4) return false;
    if (b[0] === 0x7f && b[1] === 0x45 && b[2] === 0x4c && b[3] === 0x46) return true;
    var w = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
    return w === 0xfeedface || w === 0xfeedfacf || w === 0xcefaedfe || w === 0xcffaedfe || w === 0xcafebabe;
  };

  // Services that show themselves by a file's name, such as steam_api64.dll.
  core.serviceForFile = function (path) {
    var name = baseName(path);
    for (var i = 0; i < core.SERVICES.length; i++) {
      var files = core.SERVICES[i].files || [];
      for (var j = 0; j < files.length; j++) if (files[j].test(name)) return core.SERVICES[i];
    }
    return null;
  };

  // ---------------------------------------------------------------------------------------- games

  var NOT_A_GAME = /^(bin(aries)?(32|64)?|x64|x86|win(32|64)|engine|plugins?|redist|_commonredist|commonredist|directx|dotnet|vcredist|support|tools|data|content|game|mono|monobleedingedge|.*_data|__macosx|steamworks shared|steam controller configs)$/i;

  var LIBRARY = /^(common|steamapps|steamlibrary|steam library|epic games|xboxgames|gog games|games|ea games|ubisoft game launcher|program files( \(x86\))?)$/i;

  // Paths are relative to the chosen folder and start with its name ("common/Game/Game.exe").
  // One game, or a library of games (each folder one level down that holds programs)?
  core.groupGames = function (paths) {
    var root = null, hasCodeAtTop = false, folders = {};
    paths.forEach(function (p) {
      var parts = p.split('/');
      if (root === null) root = parts[0];
      var isCode = CODE.test(parts[parts.length - 1]);
      if (parts.length === 2 && CODE.test(parts[1])) hasCodeAtTop = true;
      if (parts.length >= 3 && isCode && !NOT_A_GAME.test(parts[1])) folders[parts[1]] = true;
    });
    var names = Object.keys(folders).sort(function (a, b) { return a.localeCompare(b); });
    var isLibrary = LIBRARY.test(root || '') ? names.length >= 1 : names.length >= 2;
    if (hasCodeAtTop || !isLibrary) return { library: false, games: [{ name: root || 'Your game', prefix: (root || '') + '/' }] };
    return { library: true, root: root, games: names.map(function (n) { return { name: n, prefix: root + '/' + n + '/' }; }) };
  };

  // ---------------------------------------------------------------------------------------- scanning

  // Characters that can be part of a web address's name.
  var HOSTCHAR = new Uint8Array(256);
  (function () {
    for (var c = 48; c <= 57; c++) HOSTCHAR[c] = 1;
    for (c = 65; c <= 90; c++) HOSTCHAR[c] = 1;
    for (c = 97; c <= 122; c++) HOSTCHAR[c] = 1;
    HOSTCHAR[45] = 1; HOSTCHAR[46] = 1;
  })();

  core.OVERLAP = 1024;
  var EVIDENCE = 3;

  function newFindings() { return { services: {}, hosts: {}, quiet: {}, files: 0, bytes: 0, skipped: [], errors: [] }; }
  core.newFindings = newFindings;

  function remember(map, key, file, text) {
    var e = map[key] || (map[key] = { count: 0, seen: [] });
    e.count++;
    if (e.seen.length < EVIDENCE && !e.seen.some(function (s) { return s.file === file && s.text === text; })) e.seen.push({ file: file, text: text });
  }

  core.noteFile = function (found, path) {
    var s = core.serviceForFile(path);
    if (s) remember(found.services, s.id, path, baseName(path));
  };

  function consider(found, file, s, scheme, others) {
    // Trim dots and dashes left over from templates such as "%s.playfabapi.com" or "{0}.example.com".
    var wild = s.charCodeAt(0) === 46;
    s = s.replace(/^[.-]+|[.-]+$/g, '');
    if (s.length < 4 || s.indexOf('.') < 0) return;
    var service = core.serviceFor(s);
    if (service) { remember(found.services, service.id, file, (wild ? '*.' : '') + s); return; }
    if (!scheme || !others) return;
    var live = scheme === 'ws' || scheme === 'wss';
    if (core.isPublicIPv4(s)) { remember(found.hosts, s, file, s); found.hosts[s].live = found.hosts[s].live || live; return; }
    if (!core.isHost(s)) return;
    var shown = (wild ? '*.' : '') + s;
    if (core.isQuiet(s)) { remember(found.quiet, core.siteOf(s), file, shown); return; }
    remember(found.hosts, shown, file, shown);
    found.hosts[shown].live = found.hosts[shown].live || live;
  }

  // Is "://" just before the address? For names that start with a dot, allow a short template in between,
  // such as "{0}" or "%s" in "https://{0}.example.com".
  function sepAt(b, p, step) {
    if (p - 3 * step < 0) return false;
    if (b[p - step] !== 47 || b[p - 2 * step] !== 47 || b[p - 3 * step] !== 58) return false;
    return step === 1 || (b[p - step + 1] === 0 && b[p - 2 * step + 1] === 0 && b[p - 3 * step + 1] === 0);
  }
  // Returns the scheme ("https", "wss"...) when the address is written as a web address, or '' when it isn't.
  function urlBefore(b, at, step, startsWithDot) {
    var reach = startsWithDot ? 24 : 0, p = at;
    for (var k = 0; ; k++) {
      if (sepAt(b, p, step)) return schemeBefore(b, p - 3 * step, step) || 'url';
      if (k >= reach) return '';
      p -= step;
      if (p < 0 || (step === 2 && b[p + 1] !== 0)) return '';
      var c = b[p];
      if (c === 32 || c === 34 || c === 39 || c === 0 || c === 9 || c === 10 || c === 13 || c === 47 || c === 58 || c === 60 || c === 62) return '';
    }
  }
  function schemeBefore(b, end, step) {
    var out = '';
    for (var p = end - step; p >= 0 && out.length < 10; p -= step) {
      if (step === 2 && b[p + 1] !== 0) break;
      var c = b[p] | 32;
      if (c < 97 || c > 122) break;
      out = String.fromCharCode(c) + out;
    }
    return out;
  }

  function lowerAscii(b, from, to, step) {
    var out = '';
    for (var i = from; i < to; i += step) { var c = b[i]; out += String.fromCharCode(c >= 65 && c <= 90 ? c + 32 : c); }
    return out;
  }

  // Look through one piece of a file for addresses, written as plain text (ASCII or UTF-8) and as UTF-16.
  // `head`: the piece starts at the start of the file. `tail`: it ends at the end of the file.
  // Addresses that touch a cut edge are left for the neighbouring piece, which overlaps this one by core.OVERLAP bytes.
  core.scanBytes = function (found, file, b, head, tail) {
    var n = b.length, H = HOSTCHAR, i, start, dots, c, len, others = core.othersFrom(file);
    // Plain text: skip to the next run of name characters, then read the run.
    i = 0;
    while (i < n) {
      while (i < n && H[b[i]] === 0) i++;
      if (i >= n) break;
      start = i; dots = 0;
      while (i < n && H[c = b[i]] === 1) { if (c === 46) dots++; i++; }
      len = i - start;
      if (dots > 0 && len >= 4 && len <= 260 && (start > 0 || head) && (i < n || tail)) {
        consider(found, file, lowerAscii(b, start, i, 1), urlBefore(b, start, 1, b[start] === 46), others);
      }
    }
    // UTF-16, little-endian, at both alignments: a name character, then a zero byte.
    for (var align = 0; align < 2; align++) {
      i = align;
      while (i + 1 < n) {
        while (i + 1 < n && (b[i + 1] !== 0 || H[b[i]] === 0)) i += 2;
        if (i + 1 >= n) break;
        start = i; dots = 0;
        while (i + 1 < n && b[i + 1] === 0 && H[c = b[i]] === 1) { if (c === 46) dots++; i += 2; }
        len = (i - start) / 2;
        if (dots > 0 && len >= 4 && len <= 260 && (start > 1 || head) && (i + 1 < n || tail)) {
          consider(found, file, lowerAscii(b, start, i, 2), urlBefore(b, start, 2, b[start] === 46), others);
        }
      }
    }
  };

  // Read a whole file in pieces. `read(from, to)` returns a promise of a Uint8Array. `onProgress(bytes)` is optional.
  core.scanFile = function (found, file, size, read, onProgress, pieceSize) {
    var piece = pieceSize || 4 * 1048576;
    var pos = 0;
    function next() {
      if (pos >= size) return Promise.resolve();
      var from = Math.max(0, pos - (pos > 0 ? core.OVERLAP : 0));
      var to = Math.min(size, pos + piece);
      return Promise.resolve(read(from, to)).then(function (bytes) {
        core.scanBytes(found, file, bytes, from === 0, to >= size);
        if (onProgress) onProgress(to - pos);
        found.bytes += to - pos;
        pos = to;
        return next();
      });
    }
    found.files++;
    return next();
  };

  var SERVERISH = /^(api|apis|api-.+|.+-api|gateway|gw|backend|auth|login|account|accounts|identity|game|games|gameserver|gameservers|server|servers|svc|services?|rt|realtime|match|matchmaking|mm|lobby|lobbies|live|online|sync|save|saves|cloud|player|players|profile|profiles|social|chat|ws|wss|socket|sockets|gs|master|masterserver|session|sessions|prod|production|(api|gs|ws)\d+)$/;

  // Does an address we don't know look like a server rather than a website? Live connections (ws://), raw IP
  // addresses, names the game fills in as it runs ("{0}.example.com"), and names like api.example.com do.
  core.looksLikeServer = function (host, live) {
    if (live || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.indexOf('*.') === 0) return true;
    var labels = host.split('.');
    var sub = labels.slice(0, labels.length - core.siteOf(host).split('.').length);
    for (var i = 0; i < sub.length; i++) if (SERVERISH.test(sub[i])) return true;
    return false;
  };

  // ---------------------------------------------------------------------------------------- results

  var ORDER = { ended: 0, held: 1, cloud: 2, store: 3 };

  // Everything one game turned up, sorted for showing: what's switched off first, store features last.
  core.summarize = function (name, found) {
    var services = Object.keys(found.services).map(function (id) {
      var s = core.serviceById(id);
      return { service: s, count: found.services[id].count, seen: found.services[id].seen };
    }).sort(function (a, b) { return ORDER[a.service.kind] - ORDER[b.service.kind] || a.service.name.localeCompare(b.service.name); });

    var sites = {};
    Object.keys(found.hosts).forEach(function (h) {
      var site = /^\d+\.\d+\.\d+\.\d+$/.test(h) ? h : core.siteOf(h);
      var e = sites[site] || (sites[site] = { site: site, hosts: [], seen: [], server: false });
      e.hosts.push(h);
      if (core.looksLikeServer(h, found.hosts[h].live)) e.server = true;
      found.hosts[h].seen.forEach(function (s) { if (e.seen.length < EVIDENCE) e.seen.push(s); });
    });
    var others = Object.keys(sites).sort().map(function (k) { sites[k].hosts.sort(); return sites[k]; });
    var servers = others.filter(function (o) { return o.server; });
    var links = others.filter(function (o) { return !o.server; });

    var ended = services.filter(function (x) { return x.service.kind === 'ended'; });
    var held = services.filter(function (x) { return x.service.kind === 'held' || x.service.kind === 'cloud'; });
    var store = services.filter(function (x) { return x.service.kind === 'store'; });
    var quiet = Object.keys(found.quiet).length;

    var verdict, line;
    if (ended.length) {
      verdict = 'ended';
      line = name + ' used ' + list(ended.map(function (x) { return x.service.name; })) + ', which ' +
        (ended.length > 1 ? 'have' : 'has') + ' already been switched off.';
    } else if (held.length) {
      verdict = 'held';
      line = name + ' has ' + count(held.length, 'switch', 'switches') + ' someone else holds.';
    } else if (servers.length) {
      verdict = 'others';
      line = name + ' has no switches we know of, but ' + (servers.length === 1 ? 'one address in it looks' : servers.length + ' addresses in it look') + ' like servers.';
    } else if (store.length) {
      verdict = 'store';
      line = name + ' only uses ' + list(store.map(function (x) { return x.service.name; })) + '’s own features.';
    } else {
      verdict = 'clear';
      line = 'No switches found in ' + name + '.';
    }
    if ((verdict === 'ended' || verdict === 'held') && servers.length) {
      line += ' It also has ' + (servers.length === 1 ? 'one address that looks like a server.' : servers.length + ' addresses that look like servers.');
    }
    var nexts = [];
    services.forEach(function (x) { (x.service.next || []).forEach(function (n) { if (nexts.indexOf(n) < 0) nexts.push(n); }); });
    if (verdict === 'ended' || verdict === 'held' || verdict === 'others') {
      ['save-your-game', 'stop-killing-games'].forEach(function (n) { if (nexts.indexOf(n) < 0) nexts.push(n); });
    }
    return {
      name: name, verdict: verdict, line: line, services: services, ended: ended, held: held, store: store,
      others: others, servers: servers, links: links, quiet: quiet, next: nexts, files: found.files, bytes: found.bytes,
      skipped: found.skipped.slice(), errors: found.errors.slice()
    };
  };

  function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  core.count = count;
  function list(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }
  core.list = list;

  // A few lines to paste anywhere. No file paths, nothing about the person.
  core.shareText = function (games) {
    var ended = games.filter(function (g) { return g.verdict === 'ended'; }).length;
    var held = games.filter(function (g) { return g.verdict === 'held'; }).length;
    var tally = {};
    games.forEach(function (g) { g.ended.concat(g.held).forEach(function (x) { tally[x.service.name] = (tally[x.service.name] || 0) + 1; }); });
    var parts = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a] || a.localeCompare(b); })
      .map(function (k) { return k + (tally[k] > 1 ? ' ×' + tally[k] : ''); });
    var head;
    if (games.length === 1) head = 'I checked ' + games[0].name + ' with Kill Switch. ' + games[0].line;
    else {
      var bits = [];
      if (ended) bits.push(ended + (ended === 1 ? ' used a service that has already been switched off' : ' used services that have already been switched off'));
      if (held) bits.push(held + (held === 1 ? ' depends on services someone else can switch off' : ' depend on services someone else can switch off'));
      head = 'I checked ' + games.length + ' games with Kill Switch: ' + (bits.length ? bits.join(', and ') : 'none of them have switches we know of') + '.';
    }
    var lines = [head];
    if (parts.length && games.length > 1) lines.push('Found: ' + parts.join(', ') + '.');
    lines.push('Check yours (nothing leaves your PC): ' + core.HOME);
    return lines.join('\n');
  };

  // A prefilled report for the public list of what games depend on. Only what the person can see on screen.
  core.reportUrl = function (g) {
    var found = g.services.map(function (x) { return '- ' + x.service.name + ' (' + x.service.by + ')'; });
    var others = g.servers.concat(g.links).slice(0, 10).map(function (o) { return '- ' + o.site + (o.server ? ' (looks like a server)' : ''); });
    var body = [
      'Game: ' + g.name,
      'Store (Steam, Epic, GOG, Xbox...):',
      '',
      'Kill Switch found:',
      found.length ? found.join('\n') : '- nothing',
      others.length ? '\nOther web addresses:\n' + others.join('\n') : '',
      '',
      'Anything else? (Does the game still work offline? Has anything already stopped working?)',
      ''
    ].join('\n');
    return core.REPO + '/issues/new?title=' + encodeURIComponent('Game: ' + g.name) + '&labels=game&body=' + encodeURIComponent(body);
  };

  core.formatBytes = function (n) {
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
    if (n < 1024 * 1024 * 1024) return Math.round(n / 1048576) + ' MB';
    return (n / 1073741824).toFixed(1) + ' GB';
  };

  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.KillSwitch = core;
})(this);
